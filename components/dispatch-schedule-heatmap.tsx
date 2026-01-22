'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

type PeriodAction = 'idle' | 'charge' | 'discharge';

interface DispatchScheduleHeatmapProps {
  date: string;
  dispatchSchedule: PeriodAction[];
}

/**
 * DispatchScheduleHeatmap displays a 48-period visualization of battery dispatch actions.
 *
 * The heatmap shows:
 * - Blue cells for charging periods
 * - Green cells for discharging periods
 * - Gray cells for idle periods
 *
 * Each cell represents a 30-minute period, with 48 periods total (24 hours).
 */
export function DispatchScheduleHeatmap({ date, dispatchSchedule }: DispatchScheduleHeatmapProps) {
  // Ensure we have 48 periods
  const schedule = dispatchSchedule || [];
  while (schedule.length < 48) {
    schedule.push('idle');
  }

  // Format the date for display
  const formattedDate = new Date(date).toLocaleDateString('ja-JP', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  // Calculate statistics
  const chargePeriods = schedule.filter((a) => a === 'charge').length;
  const dischargePeriods = schedule.filter((a) => a === 'discharge').length;
  const idlePeriods = schedule.filter((a) => a === 'idle').length;

  // Get cell color based on action
  const getCellColor = (action: PeriodAction): string => {
    switch (action) {
      case 'charge':
        return 'bg-blue-500 dark:bg-blue-600 hover:bg-blue-600 dark:hover:bg-blue-500';
      case 'discharge':
        return 'bg-green-500 dark:bg-green-600 hover:bg-green-600 dark:hover:bg-green-500';
      case 'idle':
      default:
        return 'bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600';
    }
  };

  // Get action label
  const getActionLabel = (action: PeriodAction): string => {
    switch (action) {
      case 'charge':
        return 'Charging';
      case 'discharge':
        return 'Discharging';
      case 'idle':
      default:
        return 'Idle';
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Dispatch Schedule</CardTitle>
            <CardDescription>{formattedDate}</CardDescription>
          </div>
          <div className="flex gap-2">
            <Badge variant="outline" className="gap-1">
              <div className="w-3 h-3 rounded bg-blue-500 dark:bg-blue-600" />
              Charge ({chargePeriods})
            </Badge>
            <Badge variant="outline" className="gap-1">
              <div className="w-3 h-3 rounded bg-green-500 dark:bg-green-600" />
              Discharge ({dischargePeriods})
            </Badge>
            <Badge variant="outline" className="gap-1">
              <div className="w-3 h-3 rounded bg-gray-200 dark:bg-gray-700" />
              Idle ({idlePeriods})
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Time labels */}
          <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
            <span>00:00</span>
            <span>06:00</span>
            <span>12:00</span>
            <span>18:00</span>
            <span>24:00</span>
          </div>

          {/* Heatmap grid - 48 periods */}
          <div className="grid grid-cols-48 gap-px">
            {schedule.map((action, index) => {
              const periodStart = index * 0.5; // 30-minute periods
              const hour = Math.floor(periodStart);
              const minute = (periodStart % 1) * 60;
              const timeLabel = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;

              return (
                <div
                  key={index}
                  className={`
                    aspect-square rounded-sm transition-colors duration-150 cursor-pointer
                    ${getCellColor(action)}
                  `}
                  title={`Period ${index + 1} (${timeLabel}): ${getActionLabel(action)}`}
                  role="gridcell"
                  aria-label={`Period ${index + 1} from ${timeLabel}: ${getActionLabel(action)}`}
                />
              );
            })}
          </div>

          {/* Period range labels */}
          <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
            <span className="text-xs">Period 1</span>
            <span className="text-xs text-center">Period 24 (12:00)</span>
            <span className="text-xs">Period 48</span>
          </div>

          {/* Additional info */}
          <div className="flex items-center justify-between text-sm pt-2 border-t">
            <div className="text-muted-foreground">
              Total: {schedule.length} periods (24 hours)
            </div>
            <div className="text-muted-foreground">
              Each cell = 30 minutes
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
