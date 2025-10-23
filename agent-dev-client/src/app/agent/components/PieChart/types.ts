import { AsArgumentsProps } from '@/lib/types';

export type PieChartProps = AsArgumentsProps<{
  dataPoints: DataPointProps[];
  title: string;
  description: string;
}>;

export type DataPointProps = {
  title: string;
  value: number;
  fillColor: string;
};
