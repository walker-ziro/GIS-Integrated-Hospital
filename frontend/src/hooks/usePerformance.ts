/**
 * React hook for performance monitoring
 */

import { useEffect, useRef, useState } from 'react';
import performanceMonitor from '../utils/performanceMonitor';
import type { WebVitals, PerformanceMetric } from '../types';

/**
 * Hook to track component render performance
 */
export function useRenderTracking(componentName: string) {
  const renderStartTime = useRef<number>(performance.now());

  useEffect(() => {
    const renderDuration = performance.now() - renderStartTime.current;
    performanceMonitor.trackRender(componentName, renderDuration);
  });

  return null;
}

/**
 * Hook to track API call performance
 */
export function useAPITracking() {
  return {
    trackCall: (endpoint: string, startTime: number, success: boolean) => {
      const duration = performance.now() - startTime;
      performanceMonitor.trackAPICall(endpoint, duration, success);
    }
  };
}

/**
 * Hook to get Web Vitals
 */
export function useWebVitals(): WebVitals {
  const [vitals, setVitals] = useState<WebVitals>({});

  useEffect(() => {
    const interval = setInterval(() => {
      setVitals(performanceMonitor.getWebVitals());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  return vitals;
}

/**
 * Hook to get all performance metrics
 */
export function usePerformanceMetrics(): PerformanceMetric[] {
  const [metrics, setMetrics] = useState<PerformanceMetric[]>([]);

  useEffect(() => {
    const interval = setInterval(() => {
      setMetrics(performanceMonitor.getMetrics());
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  return metrics;
}

/**
 * Hook to measure performance between operations
 */
export function usePerformanceMeasure(name: string) {
  const startMark = `${name}-start`;
  const endMark = `${name}-end`;

  const start = () => {
    performanceMonitor.mark(startMark);
  };

  const end = () => {
    performanceMonitor.mark(endMark);
    return performanceMonitor.measure(name, startMark, endMark);
  };

  return { start, end };
}
