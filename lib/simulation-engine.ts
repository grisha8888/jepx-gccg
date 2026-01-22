import { db } from '@/lib/db';
import { spotPrices, simulations, simulationDailyResults, batteryAssets, strategies } from '@/lib/db/schema';
import { eq, and, between, asc } from 'drizzle-orm';
import type { BatteryAsset, Strategy, Simulation } from '@/lib/db/schema';
import { generateSimulationExplanation } from '@/lib/ai-tools';

// Map EPCO region names to column names in spot_prices table
const regionToPriceColumn: Record<string, keyof typeof spotPrices.$inferSelect> = {
  'Hokkaido': 'hokkaidoPrice',
  'Tohoku': 'tohokuPrice',
  'Tokyo': 'tokyoPrice',
  'Chuubu': 'chuubuPrice',
  'Hokuriku': 'hokurikuPrice',
  'Kansai': 'kansaiPrice',
  'Chuugoku': 'chuugokuPrice',
  'Shikoku': 'shikokuPrice',
  'Kyushu': 'kyushuPrice',
};

// Period action for dispatch schedule
type PeriodAction = 'idle' | 'charge' | 'discharge';

interface DailyResult {
  date: string;
  chargeRevenue: number;
  dischargeRevenue: number;
  degradationCost: number;
  netPnl: number;
  cyclesUsed: number;
  avgChargePrice: number;
  avgDischargePrice: number;
  peakSpread: number;
  dispatchSchedule: PeriodAction[];
}

interface SimulationResult {
  totalRevenue: number;
  totalCost: number;
  netPnl: number;
  totalCycles: number;
  avgDailyPnl: number;
  dailyResults: DailyResult[];
}

/**
 * Run a BESS arbitrage simulation for a given asset, strategy, and date range.
 *
 * The simulation uses a simple arbitrage strategy:
 * - Charge during low-price periods (within strategy charge window)
 * - Discharge during high-price periods (within strategy discharge window)
 * - Respect battery constraints (SOC limits, efficiency, max cycles)
 */
export async function runSimulation(
  asset: BatteryAsset,
  strategy: Strategy,
  startDate: string,
  endDate: string
): Promise<SimulationResult> {
  // Get the price column for this asset's region
  const priceColumn = regionToPriceColumn[asset.epcoRegion] || 'kyushuPrice';

  // Fetch all price data for the date range
  const prices = await db
    .select({
      date: spotPrices.date,
      periodId: spotPrices.periodId,
      price: spotPrices[priceColumn],
    })
    .from(spotPrices)
    .where(between(spotPrices.date, startDate, endDate))
    .orderBy(asc(spotPrices.date), asc(spotPrices.periodId));

  // Group prices by date
  const pricesByDate = new Map<string, { periodId: number; price: number }[]>();
  for (const row of prices) {
    // Ensure date is a string
    const dateStr = typeof row.date === 'string' ? row.date : String(row.date);
    if (!pricesByDate.has(dateStr)) {
      pricesByDate.set(dateStr, []);
    }
    pricesByDate.get(dateStr)!.push({
      periodId: row.periodId,
      price: parseFloat(String(row.price) || '0'),
    });
  }

  // Parse asset parameters
  const powerCapacityMw = parseFloat(asset.powerCapacityMw);
  const energyCapacityMwh = parseFloat(asset.energyCapacityMwh);
  const efficiency = parseFloat(asset.roundTripEfficiency);
  const minSoc = parseFloat(asset.minSoc);
  const maxSoc = parseFloat(asset.maxSoc);
  const degradationCost = parseFloat(asset.degradationCost || '0');

  // Parse strategy parameters
  const minSpreadThreshold = parseFloat(strategy.minSpreadThreshold || '0');
  const chargeStartPeriod = strategy.chargeStartPeriod || 1;
  const chargeEndPeriod = strategy.chargeEndPeriod || 12;
  const dischargeStartPeriod = strategy.dischargeStartPeriod || 25;
  const dischargeEndPeriod = strategy.dischargeEndPeriod || 36;
  const maxCyclesPerDay = strategy.maxCyclesPerDay || 2;

  // Energy delivered per 30-min period at full power (MWh)
  // Each period is 0.5 hours
  const energyPerPeriod = powerCapacityMw * 0.5;

  const dailyResults: DailyResult[] = [];
  let totalRevenue = 0;
  let totalCost = 0;
  let totalCycles = 0;

  // Process each day
  for (const [dateStr, dayPrices] of pricesByDate) {
    // Skip days with incomplete data
    if (dayPrices.length < 48) continue;

    // Sort by period ID to ensure correct order
    dayPrices.sort((a, b) => a.periodId - b.periodId);

    // Initialize dispatch schedule (48 periods)
    const dispatchSchedule: PeriodAction[] = new Array(48).fill('idle');

    // Track battery state
    let currentSoc = (minSoc + maxSoc) / 2; // Start at middle SOC
    let dayChargeRevenue = 0; // Revenue from buying (negative)
    let dayDischargeRevenue = 0; // Revenue from selling (positive)
    let dayCycles = 0;
    let chargeEnergyTotal = 0;
    let dischargeEnergyTotal = 0;
    let chargePriceSum = 0;
    let chargePeriodCount = 0;
    let dischargePriceSum = 0;
    let dischargePeriodCount = 0;

    // Find min/max prices within charge/discharge windows
    const chargePrices = dayPrices
      .filter(p => p.periodId >= chargeStartPeriod && p.periodId <= chargeEndPeriod)
      .sort((a, b) => a.price - b.price);

    const dischargePrices = dayPrices
      .filter(p => p.periodId >= dischargeStartPeriod && p.periodId <= dischargeEndPeriod)
      .sort((a, b) => b.price - a.price); // Highest first

    // Calculate potential spread
    const minChargePrice = chargePrices.length > 0 ? chargePrices[0].price : 0;
    const maxDischargePrice = dischargePrices.length > 0 ? dischargePrices[0].price : 0;
    const peakSpread = maxDischargePrice - minChargePrice;

    // Only trade if spread exceeds threshold
    if (peakSpread >= minSpreadThreshold) {
      // Determine how many charge/discharge periods we need
      const usableCapacity = (maxSoc - minSoc) * energyCapacityMwh;
      const periodsNeeded = Math.ceil(usableCapacity / energyPerPeriod);
      const maxPeriodsPerCycle = Math.min(
        periodsNeeded,
        chargeEndPeriod - chargeStartPeriod + 1,
        dischargeEndPeriod - dischargeStartPeriod + 1
      );

      // Execute cycles up to max allowed
      let cyclesExecuted = 0;
      let chargeIdx = 0;
      let dischargeIdx = 0;

      while (cyclesExecuted < maxCyclesPerDay) {
        // CHARGE PHASE: Select lowest price periods within charge window
        let periodsCharged = 0;
        const chargeStartSoc = currentSoc;

        while (
          periodsCharged < maxPeriodsPerCycle &&
          chargeIdx < chargePrices.length &&
          currentSoc < maxSoc
        ) {
          const period = chargePrices[chargeIdx];
          chargeIdx++;

          // Energy charged (accounting for round trip loss on input)
          const energyToCharge = Math.min(
            energyPerPeriod,
            (maxSoc - currentSoc) * energyCapacityMwh
          );

          if (energyToCharge <= 0) break;

          // Cost of charging (we BUY energy at this price)
          const chargeCost = energyToCharge * period.price / efficiency; // Account for efficiency loss
          dayChargeRevenue -= chargeCost; // Negative (cost)

          // Update SOC
          currentSoc += energyToCharge / energyCapacityMwh;
          chargeEnergyTotal += energyToCharge;
          chargePriceSum += period.price;
          chargePeriodCount++;

          dispatchSchedule[period.periodId - 1] = 'charge';
          periodsCharged++;
        }

        // DISCHARGE PHASE: Select highest price periods within discharge window
        let periodsDischarged = 0;

        while (
          periodsDischarged < maxPeriodsPerCycle &&
          dischargeIdx < dischargePrices.length &&
          currentSoc > minSoc
        ) {
          const period = dischargePrices[dischargeIdx];
          dischargeIdx++;

          // Energy discharged
          const energyToDischarge = Math.min(
            energyPerPeriod,
            (currentSoc - minSoc) * energyCapacityMwh
          );

          if (energyToDischarge <= 0) break;

          // Revenue from selling (we SELL energy at this price)
          // Account for round-trip efficiency on output
          const dischargeRevenue = energyToDischarge * efficiency * period.price;
          dayDischargeRevenue += dischargeRevenue;

          // Update SOC
          currentSoc -= energyToDischarge / energyCapacityMwh;
          dischargeEnergyTotal += energyToDischarge;
          dischargePriceSum += period.price;
          dischargePeriodCount++;

          dispatchSchedule[period.periodId - 1] = 'discharge';
          periodsDischarged++;
        }

        // Count cycle (approximate as min of charge/discharge energy ratio)
        if (chargeEnergyTotal > 0 && dischargeEnergyTotal > 0) {
          const cycleEquivalent = Math.min(chargeEnergyTotal, dischargeEnergyTotal) / usableCapacity;
          dayCycles = cycleEquivalent;
        }

        cyclesExecuted++;

        // If we can't charge or discharge more, stop
        if (chargeIdx >= chargePrices.length || dischargeIdx >= dischargePrices.length) {
          break;
        }
      }
    }

    // Calculate daily degradation cost
    const usableCapacityForDegradation = (maxSoc - minSoc) * energyCapacityMwh;
    const dayDegradationCost = dayCycles * usableCapacityForDegradation * degradationCost;

    // Calculate daily P&L
    const dayNetPnl = dayDischargeRevenue + dayChargeRevenue - dayDegradationCost;

    // Average prices
    const avgChargePrice = chargePeriodCount > 0 ? chargePriceSum / chargePeriodCount : 0;
    const avgDischargePrice = dischargePeriodCount > 0 ? dischargePriceSum / dischargePeriodCount : 0;

    dailyResults.push({
      date: dateStr,
      chargeRevenue: Math.round(dayChargeRevenue * 100) / 100,
      dischargeRevenue: Math.round(dayDischargeRevenue * 100) / 100,
      degradationCost: Math.round(dayDegradationCost * 100) / 100,
      netPnl: Math.round(dayNetPnl * 100) / 100,
      cyclesUsed: Math.round(dayCycles * 100) / 100,
      avgChargePrice: Math.round(avgChargePrice * 100) / 100,
      avgDischargePrice: Math.round(avgDischargePrice * 100) / 100,
      peakSpread: Math.round(peakSpread * 100) / 100,
      dispatchSchedule,
    });

    totalRevenue += dayDischargeRevenue;
    totalCost += Math.abs(dayChargeRevenue) + dayDegradationCost;
    totalCycles += dayCycles;
  }

  const netPnl = totalRevenue - totalCost;
  const avgDailyPnl = dailyResults.length > 0 ? netPnl / dailyResults.length : 0;

  return {
    totalRevenue: Math.round(totalRevenue * 100) / 100,
    totalCost: Math.round(totalCost * 100) / 100,
    netPnl: Math.round(netPnl * 100) / 100,
    totalCycles: Math.round(totalCycles * 100) / 100,
    avgDailyPnl: Math.round(avgDailyPnl * 100) / 100,
    dailyResults,
  };
}

/**
 * Execute a simulation and save results to database
 */
export async function executeAndSaveSimulation(simulationId: number): Promise<Simulation> {
  // Get simulation record
  const [simulation] = await db
    .select()
    .from(simulations)
    .where(eq(simulations.id, simulationId))
    .limit(1);

  if (!simulation) {
    throw new Error('Simulation not found');
  }

  // Get asset and strategy
  const [asset] = await db
    .select()
    .from(batteryAssets)
    .where(eq(batteryAssets.id, simulation.batteryAssetId))
    .limit(1);

  const [strategy] = await db
    .select()
    .from(strategies)
    .where(eq(strategies.id, simulation.strategyId))
    .limit(1);

  if (!asset || !strategy) {
    throw new Error('Asset or strategy not found');
  }

  try {
    // Update status to running
    await db
      .update(simulations)
      .set({ status: 'running' })
      .where(eq(simulations.id, simulationId));

    // Run the simulation
    const result = await runSimulation(
      asset,
      strategy,
      simulation.startDate,
      simulation.endDate
    );

    // Save daily results
    if (result.dailyResults.length > 0) {
      await db.insert(simulationDailyResults).values(
        result.dailyResults.map(day => ({
          simulationId,
          date: day.date,
          chargeRevenue: day.chargeRevenue.toString(),
          dischargeRevenue: day.dischargeRevenue.toString(),
          degradationCost: day.degradationCost.toString(),
          netPnl: day.netPnl.toString(),
          cyclesUsed: day.cyclesUsed.toString(),
          avgChargePrice: day.avgChargePrice.toString(),
          avgDischargePrice: day.avgDischargePrice.toString(),
          peakSpread: day.peakSpread.toString(),
          dispatchSchedule: day.dispatchSchedule,
        }))
      );
    }

    // Update simulation with results
    const [updatedSimulation] = await db
      .update(simulations)
      .set({
        status: 'completed',
        totalRevenue: result.totalRevenue.toString(),
        totalCost: result.totalCost.toString(),
        netPnl: result.netPnl.toString(),
        totalCycles: result.totalCycles.toString(),
        avgDailyPnl: result.avgDailyPnl.toString(),
        resultSummary: {
          daysSimulated: result.dailyResults.length,
          profitableDays: result.dailyResults.filter(d => d.netPnl > 0).length,
          avgSpread: result.dailyResults.length > 0
            ? result.dailyResults.reduce((sum, d) => sum + d.peakSpread, 0) / result.dailyResults.length
            : 0,
        },
        completedAt: new Date(),
      })
      .where(eq(simulations.id, simulationId))
      .returning();

    // Generate AI explanation (fire and forget - don't block completion)
    generateSimulationExplanation(simulationId, simulation.userId)
      .then(({ success, explanation }) => {
        if (success && explanation) {
          // Update simulation with AI explanation
          db.update(simulations)
            .set({ aiExplanation: explanation })
            .where(eq(simulations.id, simulationId))
            .catch((err) => console.error('Failed to save AI explanation:', err));
        } else {
          console.warn('Failed to generate AI explanation for simulation', simulationId);
        }
      })
      .catch((err) => console.error('Error generating AI explanation:', err));

    return updatedSimulation;
  } catch (error) {
    // Update status to failed
    await db
      .update(simulations)
      .set({ status: 'failed' })
      .where(eq(simulations.id, simulationId));

    throw error;
  }
}
