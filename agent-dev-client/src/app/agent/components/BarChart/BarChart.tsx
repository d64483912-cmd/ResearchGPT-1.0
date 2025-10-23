import { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart as RechartsBarChart,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  Bar,
  Rectangle,
  type TooltipProps,
} from 'recharts';
import { cn } from '@/lib/utils';
import { BarChartProps } from './types';

const CustomTooltip = ({ active, payload, label }: TooltipProps<any, any>) => {
  if (!active || !payload || !payload.length) {
    return null;
  }

  return (
    <div className="bg-card border border-border rounded-lg shadow-lg p-3">
      <p className="font-semibold text-foreground mb-2 text-sm">{label}</p>
      <div className="space-y-1">
        {payload.map((entry: any, index: number) => (
          <div key={`item-${index}`} className="flex items-center gap-2">
            <div
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
            <span className="text-xs font-medium text-foreground/80">
              {entry.name}:
            </span>
            <span className="text-xs font-bold text-foreground">
              {typeof entry.value === 'number'
                ? entry.value.toLocaleString()
                : entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

const BarChart = ({ argumentsProps }: BarChartProps) => {
  const { dataPoints = [], title, description } = argumentsProps;
  const { data, uniqueBars } = useMemo(() => {
    const tempData: any[] = [];
    const tempUniqueBars: { name: string; color: string }[] = [];

    for (const dataPoint of dataPoints) {
      const item: any = {};
      item['name'] = dataPoint.title;

      if (dataPoint.metrics) {
        for (const metric of dataPoint.metrics) {
          item[metric.name] = metric.value;

          if (!tempUniqueBars.some((bar) => bar.name === metric.name)) {
            tempUniqueBars.push({
              name: metric.name,
              color: metric.fillColor,
            });
          }
        }
      }
      tempData.push(item);
    }

    return { data: tempData, uniqueBars: tempUniqueBars };
  }, [dataPoints]);

  if (!data.length) {
    return null;
  }

  return (
    <section
      className={cn(
        'w-full flex justify-center items-center overflow-hidden',
        'font-plus-jakarta-sans',
      )}
    >
      <main className="flex flex-col items-start w-full">
        <header className="flex flex-col justify-start w-full">
          {title && (
            <div className="text-primary mb-[8px] font-semibold text-[20px] leading-[28px]">
              {title}
            </div>
          )}
        </header>
        {description && (
          <p
            className={cn(
              'w-full',
              'font-norman leading-[28px] text-[16px]',
              'mb-[8px] text-secondary',
            )}
          >
            {description}
          </p>
        )}
        <div className="w-full h-full mt-8">
          <ResponsiveContainer width="100%" height={400}>
            <RechartsBarChart
              data={data}
              margin={{
                top: 20,
                right: 0,
                left: 0,
                bottom: 20,
              }}
            >
              <XAxis 
                dataKey="name" 
                className="text-[13px] font-medium"
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'hsl(var(--foreground) / 0.7)' }}
                padding={{ left: 20, right: 20 }}
              />
              <YAxis 
                className="text-[13px] font-medium"
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'hsl(var(--foreground) / 0.7)' }}
                width={40}
              />
              <Tooltip 
                content={<CustomTooltip />}
                // cursor={{ fill: 'hsl(var(--accent) / 0.1)', radius: 8 }}
              />
              <Legend 
                className="text-[14px] font-medium"
                iconType="circle"
                wrapperStyle={{ paddingTop: '24px' }}
              />
              {uniqueBars.map((bar) => (
                <Bar
                  key={bar.name}
                  dataKey={bar.name}
                  fill={bar.color}
                  maxBarSize={80}
                  activeBar={
                    <Rectangle 
                      fill={bar.color}
                      stroke="hsl(var(--foreground) / 0.15)" 
                      strokeWidth={2}
                    />
                  }
                />
              ))}
            </RechartsBarChart>
          </ResponsiveContainer>
        </div>
      </main>
    </section>
  );
};

export default BarChart;
