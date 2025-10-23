'use client';
import React, { useEffect, useRef, useState } from 'react';
import {
  motion,
  useTransform,
  useSpring,
  useMotionValue, // Added
  animate, // Added
} from 'framer-motion';
import { cn } from '@/lib/utils';

export const TracingBeam = ({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) => {
  // Motion value to drive the time-based animation from 0 to 1
  const animationDriver = useMotionValue(0);

  // State for displaying animation progress in the debug panel
  const [currentAnimationProgress, setCurrentAnimationProgress] = useState(0);

  const contentRef = useRef<HTMLDivElement>(null);
  const [svgHeight, setSvgHeight] = useState(0);

  // Effect to setup and control the looping animation
  useEffect(() => {
    const controls = animate(animationDriver, 1, {
      // Animate from current value (initially 0) to 1
      duration: 10, // 10 seconds
      ease: 'linear',
      repeat: Infinity,
      repeatType: 'restart', // Loop by restarting from 0 after reaching 1
    });

    // Subscribe to changes in animationDriver for the debug panel
    const unsubscribeProgressDisplay = animationDriver.on('change', (latest) => {
      setCurrentAnimationProgress(latest);
      // console.log("TracingBeam animation progress:", latest); // Optional: for console logging
    });

    return () => {
      controls.stop(); // Stop the animation on component unmount
      unsubscribeProgressDisplay(); // Clean up subscription
    };
  }, [animationDriver]); // animationDriver is stable, so this effect runs once

  // Effect to update svgHeight based on content height
  useEffect(() => {
    const updateSvgHeight = () => {
      if (contentRef.current) {
        setSvgHeight(contentRef.current.offsetHeight);
      }
    };

    updateSvgHeight(); // Initial measurement
    window.addEventListener('resize', updateSvgHeight); // Update on resize

    // Observe content changes (e.g., images loading) that might affect height
    let resizeObserver: ResizeObserver | null = null;
    if (contentRef.current) {
      resizeObserver = new ResizeObserver(updateSvgHeight);
      resizeObserver.observe(contentRef.current);
    }

    return () => {
      window.removeEventListener('resize', updateSvgHeight);
      resizeObserver?.disconnect();
    };
  }, []); // Runs once on mount and when contentRef might change (though it shouldn't)

  // Transform the 0-1 animation progress to y-coordinates for the SVG gradient
  const y1 = useSpring(useTransform(animationDriver, [0, 0.8], [50, svgHeight]), {
    stiffness: 500,
    damping: 90,
  });
  const y2 = useSpring(useTransform(animationDriver, [0, 1], [50, Math.max(svgHeight - 200, 50)]), {
    stiffness: 500,
    damping: 90,
  });

  return (
    <motion.div className={cn('relative mx-auto w-full max-w-4xl', className)}>
      {/* Beam and SVG Dot */}
      <div className="absolute top-3 -left-4 md:-left-20 select-none">
        <motion.div
          transition={{ duration: 0.2, delay: 0.5 }} // Keep initial appearance transition
          style={{
            // Animate boxShadow based on currentAnimationProgress (React state)
            boxShadow:
              currentAnimationProgress > 0.01 && currentAnimationProgress < 0.99
                ? 'none'
                : 'rgba(0, 0, 0, 0.24) 0px 3px 8px',
          }}
          className="border-neutral-200 ml-[27px] flex h-4 w-4 items-center justify-center rounded-full border shadow-sm bg-white"
        >
          <motion.div
            transition={{ duration: 0.2, delay: 0.5 }} // Keep initial appearance transition
            style={{
              // Animate dot color based on currentAnimationProgress (React state)
              backgroundColor:
                currentAnimationProgress > 0.01 && currentAnimationProgress < 0.99
                  ? 'white'
                  : '#10b981',
              borderColor:
                currentAnimationProgress > 0.01 && currentAnimationProgress < 0.99
                  ? 'white'
                  : '#059669',
            }}
            className="h-2 w-2 rounded-full border border-neutral-300"
          />
        </motion.div>

        {/* SVG Path */}
        {svgHeight > 0 && (
          <svg
            viewBox={`0 0 20 ${svgHeight}`}
            width="20"
            height={svgHeight}
            className="ml-4 block"
            aria-hidden="true"
          >
            <motion.path
              d={`M 1 0V -36 l 18 24 V ${svgHeight * 0.8} l -18 24V ${svgHeight}`}
              fill="none"
              stroke="#9091A0"
              strokeOpacity="0.16"
            />
            <motion.path
              d={`M 1 0V -36 l 18 24 V ${svgHeight * 0.8} l -18 24V ${svgHeight}`}
              fill="none"
              stroke="url(#gradient)"
              strokeWidth="1.25"
              className="motion-reduce:hidden"
            />
            <defs>
              <motion.linearGradient
                id="gradient"
                gradientUnits="userSpaceOnUse"
                x1="0"
                x2="0"
                y1={y1}
                y2={y2}
              >
                <stop stopColor="#18CCFC" stopOpacity="0" />
                <stop stopColor="#18CCFC" />
                <stop offset="0.325" stopColor="#6344F5" />
                <stop offset="1" stopColor="#AE48FF" stopOpacity="0" />
              </motion.linearGradient>
            </defs>
          </svg>
        )}
      </div>

      {/* Content that defines the height for the beam */}
      <div ref={contentRef}>{children}</div>
    </motion.div>
  );
};
