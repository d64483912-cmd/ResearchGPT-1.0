import { ResponsiveContainer, Cell, Pie, PieChart as RechartsPieChart, Tooltip } from 'recharts';
import { cn } from '@/lib/utils';
import { PieChartProps } from './types';

export const PieChart: React.FC<PieChartProps> = ({ argumentsProps }) => {
  const { dataPoints: data = [], title, description } = argumentsProps;

  if (!data.length) {
    return null;
  }

  const renderCustomizedLabel = ({
    percent,
    cx,
    cy,
    midAngle,
    innerRadius,
    outerRadius,
  }: {
    percent: number;
    index: number;
    cx: number;
    cy: number;
    midAngle: number;
    innerRadius: number;
    outerRadius: number;
  }) => {
    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);
    return (
      <text
        x={x}
        y={y}
        fill="black"
        fontFamily='"DM Sans", ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"'
        textAnchor={x > cx ? 'start' : 'end'}
        dominantBaseline="central"
      >
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    );
  };

  return (
    <section
      className={cn(
        'w-full max-w-container-xl flex justify-center items-center rounded-lg bg-card overflow-hidden',
        'p-[20px] md:p-[50px_80px_90px]',
      )}
    >
      <main className="flex flex-col items-center w-full max-w-container-lg md:max-w-full">
        <header className="flex flex-col justify-start items-center w-full max-w-container-content">
          {title && (
            <h1 className="text-primary mb-6 text-heading-xl font-bold tracking-tight text-center font-source-sans-pro max-w-container-content">
              {title}
            </h1>
          )}
        </header>
        {description && (
          <p
            className={cn(
              'max-w-container-content',
              'text-center text-lg font-medium font-source-sans-pro text-muted-foreground leading-[1.22] tracking-[-0.36px]',
              'mb-10',
            )}
          >
            {description}
          </p>
        )}
        <div className="w-full max-w-container-lg max-h-[450px] min-h-[200px] aspect-square">
          <ResponsiveContainer width="100%" height="100%">
            <RechartsPieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={renderCustomizedLabel}
                dataKey="value"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={data[index].fillColor} name={entry.title} />
                ))}
              </Pie>

              <Tooltip
                formatter={(value, name, ...other) => {
                  console.log('Value', value);
                  console.log('Name', name);
                  console.log('Other', JSON.stringify(other, null, 2));
                  return value;
                }}
              />
            </RechartsPieChart>
          </ResponsiveContainer>
        </div>
      </main>
    </section>
  );
};

export default PieChart;
