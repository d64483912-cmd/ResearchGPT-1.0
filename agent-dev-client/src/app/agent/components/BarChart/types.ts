import { AsArgumentsProps } from '@/lib/types';

export type MetricProps = {
  name: string;
  value: number;
  fillColor: string;
};

export type DataPointProps = {
  title: string;
  metrics: MetricProps[];
};

export type BarChartProps = AsArgumentsProps<{
  dataPoints: DataPointProps[];
  title: string;
  description: string;
}>;
