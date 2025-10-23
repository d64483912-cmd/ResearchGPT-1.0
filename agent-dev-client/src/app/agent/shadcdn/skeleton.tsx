import { HTMLMotionProps, motion } from 'framer-motion';
import { cn } from '@/lib/utils';

function Skeleton({ className, ...props }: HTMLMotionProps<'div'>) {
  return (
    <motion.div
      className={cn('rounded-md bg-card', className)}
      animate={{
        backgroundColor: ['rgb(255, 255, 255)', 'rgb(200, 200, 200, .6)', 'rgb(255, 255, 255)'],
      }}
      transition={{
        duration: 2,
        ease: [0.4, 0, 0.6, 1],
        repeat: Infinity,
        repeatDelay: 0.5,
      }}
      {...props}
    />
  );
}

export { Skeleton };
