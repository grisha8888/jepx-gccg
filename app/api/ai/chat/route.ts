import { Message } from 'ai';
import { db } from '@/lib/db';
import { aiChats, aiMessages } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { requireAuth } from '@/lib/auth-utils';

// Use Node.js runtime to avoid postgres module issues with Edge runtime
export const runtime = 'nodejs';

// Context types
type ChatContext = 'general' | 'simulation' | 'analysis';

interface ContextData {
  simulationName?: string;
  batteryAssetName?: string;
  strategyName?: string;
  netPnl?: string;
  status?: string;
}

// Helper function to get or create chat ID
async function getOrCreateChat(userId: string, context: ChatContext, contextId?: number): Promise<number | null> {
  try {
    // Try to find existing chat for this context
    let whereClause: any = eq(aiChats.userId, userId);

    // For context-specific chats, look for matching contextId
    if (context !== 'general' && contextId) {
      // For simplicity in this fix, we'll create a new chat each time
      // In a full implementation, you'd query by context and contextId
    }

    // Create new chat
    const [newChat] = await db.insert(aiChats)
      .values({
        userId,
        title: `${context.charAt(0).toUpperCase() + context.slice(1)} Chat`,
        context,
        contextId: contextId ?? null,
      })
      .returning();

    return newChat.id;
  } catch (error) {
    console.error('Error creating chat:', error);
    return null;
  }
}

// Helper function to save messages to database
async function saveMessagesToDatabase(
  userId: string,
  messages: Message[],
  context: ChatContext,
  contextId?: number
): Promise<number | null> {
  try {
    // Get or create chat
    const chatId = await getOrCreateChat(userId, context, contextId);
    if (!chatId) return null;

    // Save all messages
    for (const message of messages) {
      await db.insert(aiMessages).values({
        chatId,
        role: message.role,
        content: message.content,
        toolCalls: (message as any).tool_calls ? JSON.stringify((message as any).tool_calls) : null,
      });
    }

    return chatId;
  } catch (error) {
    console.error('Error saving messages:', error);
    return null;
  }
}

// Context-specific system prompt additions
function getContextSystemPrompt(context: ChatContext, contextData?: ContextData): string {
  switch (context) {
    case 'simulation':
      const simInfo = contextData ? `
**Current Simulation Context:**
- Simulation: ${contextData.simulationName || 'Unknown'}
- Battery Asset: ${contextData.batteryAssetName || 'Unknown'}
- Strategy: ${contextData.strategyName || 'Unknown'}
- Status: ${contextData.status || 'Unknown'}
- Net P&L: ${contextData.netPnl ? `¥${Number(contextData.netPnl).toLocaleString()}` : 'Not calculated'}

Focus your responses on explaining this simulation's performance, suggesting improvements, and comparing against typical market conditions.` : '';
      return `

**Context: Simulation Analysis Mode**
You are helping the user understand a specific simulation's results.
${simInfo}
`;
    case 'analysis':
      return `

**Context: Market Analysis Mode**
You are helping the user analyze market data, price patterns, and trading opportunities.
Focus on data-driven insights, pattern recognition, and actionable recommendations.
`;
    default:
      return '';
  }
}

// Fallback responses for when API key is not configured
const FALLBACK_RESPONSES: { [key: string]: string } = {
  jepx: `**JEPX (Japan Electric Power Exchange)** is Japan's wholesale electricity market where power producers and retailers trade electricity.

Key facts:
- **Trading Periods**: 48 periods per day (30-minute intervals)
- **9 EPCO Regions**: Hokkaido, Tohoku, Tokyo, Chuubu, Hokuriku, Kansai, Chuugoku, Shikoku, Kyushu
- **Price Unit**: JPY/kWh (Japanese Yen per kilowatt-hour)
- **Market Type**: Day-ahead spot market with hourly price fluctuations

For battery arbitrage, the goal is to **charge during low-price periods** (typically overnight or midday solar surplus) and **discharge during high-price periods** (usually evening peak demand).`,

  spread: `**Price Spread** in JEPX refers to the difference between high and low prices within a day.

A larger spread = more arbitrage opportunity for battery storage.

Typical patterns:
- **Morning valley**: Low prices around 4-6 AM
- **Midday dip**: Low prices during peak solar generation (11 AM - 2 PM)
- **Evening peak**: High prices around 5-8 PM when demand peaks

The Kyushu region often has the largest spreads due to significant solar capacity.`,

  charging: `**Best charging hours** for battery arbitrage typically vary by season and region:

**General patterns:**
- **Night (12 AM - 6 AM)**: Consistently low demand = low prices
- **Midday solar surplus (11 AM - 2 PM)**: In regions with high solar penetration like Kyushu
- **Weekends**: Generally lower prices than weekdays

**Discharge timing:**
- **Morning peak (7-9 AM)**: First demand spike
- **Evening peak (5-8 PM)**: Highest prices of the day

Monitor the spread between these periods to maximize arbitrage profit.`,

  similar: `**Finding Similar Days**

Based on historical price data analysis, I can identify days with similar price patterns. The system looks for days where:
- Price levels are within a similar range
- Spread patterns match
- Regional price relationships are consistent

*Note: AI API key is not configured. This is a simulated response. Configure OPENROUTER_API_KEY in .env for full pattern matching capabilities with the find_similar_days tool.*`,

  arbitrage: `**Arbitrage Opportunity Analysis**

To calculate arbitrage opportunities for battery storage, I analyze:

1. **Price Spread**: Difference between lowest and highest prices in a day
2. **Optimal Charging Period**: When to buy electricity at low prices
3. **Optimal Discharging Period**: When to sell electricity at high prices
4. **Theoretical Profit**: Expected return based on battery specs and efficiency

**Example calculation for a 1 MWh / 1 MW battery:**
- Charge at ¥10/kWh during low-price period (e.g., 3:00 AM)
- Discharge at ¥25/kWh during high-price period (e.g., 6:00 PM)
- Spread: ¥15/kWh
- Accounting for 90% efficiency: ~¥13,500 profit per cycle

*Note: AI API key is not configured. This is a simulated response. Configure OPENROUTER_API_KEY in .env for real-time arbitrage calculations with the calculate_arbitrage tool.*`,

  simulation: `**Simulation Results**

I can help you analyze your simulation results and backtest performance.

To retrieve simulation results, I can:
- List your recent simulations with P&L metrics
- Show detailed performance data for specific simulations
- Analyze daily results and identify trends
- Compare performance across different strategies

*Note: AI API key is not configured. This is a simulated response. Configure OPENROUTER_API_KEY in .env for full simulation analysis with the get_simulation_results tool.*`,

  default: `I'm the JEPX Shadow Trading AI Assistant. I can help you understand:

- **Market Data**: JEPX spot prices, regional demand patterns
- **Battery Assets**: BESS configurations and specifications
- **Trading Strategies**: Arbitrage opportunities
- **Simulations**: Backtest results and P&L analysis

*Note: AI API key is not configured. This is a simulated response for demonstration purposes. Configure OPENROUTER_API_KEY in .env for full AI capabilities.*

What would you like to know about JEPX trading?`
};

// Context-specific fallback responses
const CONTEXT_FALLBACK_RESPONSES: Record<ChatContext, { [key: string]: string }> = {
  general: FALLBACK_RESPONSES,
  simulation: {
    performance: `**Analyzing Simulation Performance**

This simulation's P&L is influenced by several factors:
- **Spread Capture**: How well the strategy captured the daily price spread
- **Cycle Efficiency**: Number of charge/discharge cycles and their timing
- **Market Conditions**: Volatility and predictability of price patterns

*Note: AI API key is not configured. Configure OPENROUTER_API_KEY for detailed analysis.*`,
    improve: `**Strategy Improvement Suggestions**

To potentially improve returns:
- **Adjust timing windows**: Fine-tune charge/discharge periods based on historical patterns
- **Modify spread thresholds**: Lower thresholds capture more opportunities, higher thresholds ensure quality trades
- **Consider seasonality**: Adjust strategy for summer/winter demand patterns

*Note: AI API key is not configured. Configure OPENROUTER_API_KEY for personalized recommendations.*`,
    default: `**Simulation Analysis Mode**

I can help you understand this simulation's performance:
- Why certain days were profitable or not
- How the strategy decisions were made
- Comparison to market conditions
- Suggestions for improvement

*Note: AI API key is not configured. Configure OPENROUTER_API_KEY for full AI capabilities.*`,
  },
  analysis: {
    patterns: `**Market Pattern Analysis**

Common JEPX price patterns include:
- **Daily cycle**: Prices typically peak in morning (7-9 AM) and evening (5-8 PM)
- **Weekly pattern**: Weekends generally have lower prices
- **Seasonal trends**: Summer/winter have higher peaks due to cooling/heating demand
- **Solar impact**: Midday dips common in Kyushu due to solar generation

*Note: AI API key is not configured. Configure OPENROUTER_API_KEY for real-time analysis.*`,
    regions: `**Regional Price Comparison**

Each EPCO region has unique characteristics:
- **Kyushu**: Highest spreads due to solar curtailment
- **Tokyo**: Most liquid market, moderate spreads
- **Hokkaido**: Isolated grid, can have extreme prices
- **Others**: Generally follow system price closely

*Note: AI API key is not configured. Configure OPENROUTER_API_KEY for current regional analysis.*`,
    default: `**Market Analysis Mode**

I can help you analyze:
- Price patterns and trends
- Regional price differences
- Demand vs price correlations
- Weather impacts on prices
- Optimal trading opportunities

*Note: AI API key is not configured. Configure OPENROUTER_API_KEY for full AI capabilities.*`,
  },
};

function getFallbackResponse(userMessage: string, context: ChatContext = 'general'): string {
  const lowerMessage = userMessage.toLowerCase();
  const responses = CONTEXT_FALLBACK_RESPONSES[context] || FALLBACK_RESPONSES;

  // General context fallbacks
  if (context === 'general') {
    if (lowerMessage.includes('jepx') || lowerMessage.includes('japan') || lowerMessage.includes('explain')) {
      return FALLBACK_RESPONSES.jepx;
    }
    if (lowerMessage.includes('spread')) {
      return FALLBACK_RESPONSES.spread;
    }
    if (lowerMessage.includes('charg') || lowerMessage.includes('hour') || lowerMessage.includes('best time')) {
      return FALLBACK_RESPONSES.charging;
    }
    if (lowerMessage.includes('similar') || lowerMessage.includes('pattern match') || lowerMessage.includes('comparable')) {
      return FALLBACK_RESPONSES.similar;
    }
    if (lowerMessage.includes('arbitrage') || lowerMessage.includes('opportun') || lowerMessage.includes('profit') || lowerMessage.includes('calculate')) {
      return FALLBACK_RESPONSES.arbitrage;
    }
    if (lowerMessage.includes('simulation') || lowerMessage.includes('backtest') || lowerMessage.includes('result')) {
      return FALLBACK_RESPONSES.simulation;
    }
    return FALLBACK_RESPONSES.default;
  }

  // Simulation context fallbacks
  if (context === 'simulation') {
    if (lowerMessage.includes('perform') || lowerMessage.includes('why') || lowerMessage.includes('explain')) {
      return CONTEXT_FALLBACK_RESPONSES.simulation.performance;
    }
    if (lowerMessage.includes('improve') || lowerMessage.includes('better') || lowerMessage.includes('optimize')) {
      return CONTEXT_FALLBACK_RESPONSES.simulation.improve;
    }
    if (lowerMessage.includes('similar') || lowerMessage.includes('pattern match')) {
      return FALLBACK_RESPONSES.similar;
    }
    return CONTEXT_FALLBACK_RESPONSES.simulation.default;
  }

  // Analysis context fallbacks
  if (context === 'analysis') {
    if (lowerMessage.includes('pattern') || lowerMessage.includes('trend') || lowerMessage.includes('typical')) {
      return CONTEXT_FALLBACK_RESPONSES.analysis.patterns;
    }
    if (lowerMessage.includes('region') || lowerMessage.includes('best') || lowerMessage.includes('compare')) {
      return CONTEXT_FALLBACK_RESPONSES.analysis.regions;
    }
    if (lowerMessage.includes('similar') || lowerMessage.includes('pattern match')) {
      return FALLBACK_RESPONSES.similar;
    }
    if (lowerMessage.includes('arbitrage') || lowerMessage.includes('opportun') || lowerMessage.includes('profit') || lowerMessage.includes('calculate')) {
      return FALLBACK_RESPONSES.arbitrage;
    }
    return CONTEXT_FALLBACK_RESPONSES.analysis.default;
  }

  return FALLBACK_RESPONSES.default;
}

export async function POST(req: Request) {
  try {
    console.log('AI Chat route called');

    // Check authentication
    const { error, user } = await requireAuth();
    if (error) return error;

    const body = await req.json();
    console.log('Request body:', JSON.stringify(body));
    const {
      messages,
      context = 'general',
      contextId,
      contextData
    }: {
      messages: Message[];
      context?: ChatContext;
      contextId?: number;
      contextData?: ContextData;
    } = body;

    console.log('Chat context:', context, 'contextId:', contextId);

    // Save messages to database for persistence
    let chatId: number | null = null;
    if (user && messages.length > 0) {
      chatId = await saveMessagesToDatabase(user.id, messages, context, contextId);
      console.log('Saved messages to chat:', chatId);
    }

    // Check if OpenRouter API key is configured
    const apiKey = process.env.OPENROUTER_API_KEY;
    console.log('API Key present:', !!apiKey);

    if (!apiKey) {
      // Return fallback response in development mode
      const lastUserMessage = messages.filter(m => m.role === 'user').pop();
      const fallbackContent = getFallbackResponse(lastUserMessage?.content || '', context);
      console.log('Using fallback response for context:', context);

      // Create a streaming-like response for the fallback
      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        start(controller) {
          // Send the fallback content as data stream format
          const dataLine = `0:"${fallbackContent.replace(/"/g, '\\"').replace(/\n/g, '\\n')}"\n`;
          controller.enqueue(encoder.encode(dataLine));
          controller.close();
        }
      });

      return new Response(stream, {
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'X-Vercel-AI-Data-Stream': 'v1',
        },
      });
    }

    // If API key is configured, use OpenRouter
    const { streamText } = await import('ai');
    const { openrouter, DEFAULT_MODEL, SYSTEM_PROMPT } = await import('@/lib/ai');
    const { getSpotPrices, formatPriceDataForAI, findSimilarDays, formatSimilarDaysForAI, calculateArbitrage, formatArbitrageForAI, getSimulationResults, formatSimulationResultsForAI } = await import('@/lib/ai-tools');
    const { z } = await import('zod');

    // Build context-aware system prompt
    const contextPrompt = getContextSystemPrompt(context, contextData);
    const fullSystemPrompt = SYSTEM_PROMPT + contextPrompt;
    console.log('Using context-aware system prompt for context:', context);

    // Stream the AI response using OpenRouter with function calling
    const result = await streamText({
      model: openrouter(DEFAULT_MODEL),
      system: fullSystemPrompt,
      messages,
      maxTokens: 1024,
      maxSteps: 3, // Allow AI to continue after tool use
      tools: {
        get_spot_prices: {
          description: 'Get historical JEPX spot prices for analysis. Use this when users ask about prices, price trends, or specific date ranges.',
          parameters: z.object({
            region: z.enum(['system', 'hokkaido', 'tohoku', 'tokyo', 'chuubu', 'hokuriku', 'kansai', 'chuugoku', 'shikoku', 'kyushu']).optional().default('kyushu'),
            startDate: z.string().optional().describe('Start date in ISO format (YYYY-MM-DD)'),
            endDate: z.string().optional().describe('End date in ISO format (YYYY-MM-DD)'),
            limit: z.number().optional().default(100),
          }),
          execute: async (params: any) => {
            console.log('Executing get_spot_prices with params:', params);
            const result = await getSpotPrices(params);
            if (result.success && result.data && result.summary) {
              return formatPriceDataForAI(result.data, result.summary, params.region || 'kyushu');
            }
            return result.error || 'Failed to fetch price data';
          },
        },
        find_similar_days: {
          description: 'Find days with similar price patterns to a target date. Use this when users ask about similar days, pattern matching, or finding comparable trading days.',
          parameters: z.object({
            targetDate: z.string().optional().describe('Target date in ISO format (YYYY-MM-DD). If not provided, uses the most recent day.'),
            region: z.enum(['system', 'hokkaido', 'tohoku', 'tokyo', 'chuubu', 'hokuriku', 'kansai', 'chuugoku', 'shikoku', 'kyushu']).optional().default('kyushu'),
            limit: z.number().optional().default(5).describe('Maximum number of similar days to return'),
            tolerance: z.number().optional().default(5).describe('Price difference tolerance in JPY for similarity'),
          }),
          execute: async (params: any) => {
            console.log('Executing find_similar_days with params:', params);
            const result = await findSimilarDays(params);
            if (result.success && result.similarDays && result.targetDate && result.targetDayStats) {
              return formatSimilarDaysForAI(result.similarDays, result.targetDate, result.targetDayStats);
            }
            return result.error || 'Failed to find similar days';
          },
        },
        calculate_arbitrage: {
          description: 'Calculate arbitrage opportunities for battery storage. Use this when users ask about arbitrage, profit opportunities, best charge/discharge times, or potential returns.',
          parameters: z.object({
            date: z.string().optional().describe('Target date in ISO format (YYYY-MM-DD). If not provided, uses the most recent day.'),
            region: z.enum(['system', 'hokkaido', 'tohoku', 'tokyo', 'chuubu', 'hokuriku', 'kansai', 'chuugoku', 'shikoku', 'kyushu']).optional().default('kyushu'),
            batteryCapacityMwh: z.number().optional().default(1).describe('Battery energy capacity in MWh'),
            powerCapacityMw: z.number().optional().default(1).describe('Battery power capacity in MW'),
            efficiency: z.number().optional().default(0.9).describe('Round-trip efficiency (0-1)'),
            chargePeriodStart: z.number().optional().default(1).describe('Charge window start period (1-48)'),
            chargePeriodEnd: z.number().optional().default(24).describe('Charge window end period (1-48)'),
            dischargePeriodStart: z.number().optional().default(25).describe('Discharge window start period (1-48)'),
            dischargePeriodEnd: z.number().optional().default(48).describe('Discharge window end period (1-48)'),
          }),
          execute: async (params: any) => {
            console.log('Executing calculate_arbitrage with params:', params);
            const result = await calculateArbitrage(params);
            if (result.success && result.opportunity) {
              return formatArbitrageForAI(result.opportunity);
            }
            return result.error || 'Failed to calculate arbitrage opportunity';
          },
        },
        get_simulation_results: {
          description: 'Get simulation results and backtest performance data. Use this when users ask about their simulations, backtest results, P&L performance, or want to analyze specific simulation outcomes.',
          parameters: z.object({
            simulationId: z.number().optional().describe('Specific simulation ID to retrieve. If not provided, returns recent simulations.'),
            limit: z.number().optional().default(5).describe('Maximum number of simulations to return (default: 5).'),
          }),
          execute: async (params: any) => {
            try {
              console.log('Executing get_simulation_results with params:', params);
              console.log('User ID for simulation query:', user?.id);
              // Always use the authenticated user's ID
              const result = await getSimulationResults({ ...params, userId: user!.id });
              console.log('Simulation results:', JSON.stringify(result, null, 2));
              if (result.success && result.simulations) {
                // Handle empty results
                if (result.simulations.length === 0) {
                  return 'No simulations found. You can create a new simulation from the Simulations page.';
                }
                // Format results with summary (generate one if missing)
                const summary = result.summary || {
                  count: result.simulations.length,
                  totalNetPnl: result.simulations.reduce((sum, s) => sum + (s.netPnl || 0), 0),
                  avgNetPnl: result.simulations.length > 0
                    ? result.simulations.reduce((sum, s) => sum + (s.netPnl || 0), 0) / result.simulations.length
                    : 0,
                };
                return formatSimulationResultsForAI(result.simulations, result.dailyResults || {}, summary);
              }
              return result.error || 'Failed to retrieve simulation results';
            } catch (toolError) {
              console.error('Error in get_simulation_results tool:', toolError);
              return `Error: ${toolError instanceof Error ? toolError.message : 'Unknown error'}`;
            }
          },
        },
      },
      toolChoice: 'auto',
    });

    return result.toDataStreamResponse();
  } catch (error) {
    console.error('AI Chat Error:', error);

    // Provide helpful error messages
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error message:', errorMessage);

    if (errorMessage.includes('API key')) {
      return new Response(JSON.stringify({
        error: 'API Configuration Error',
        message: 'There is an issue with the AI API configuration. Please check your OPENROUTER_API_KEY.'
      }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({
      error: 'AI Error',
      message: 'Failed to process your request. Please try again.'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
