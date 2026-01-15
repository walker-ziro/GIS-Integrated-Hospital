/**
 * Performance Monitoring Service
 * Tracks Web Vitals and custom metrics for Real User Monitoring (RUM)
 */

import type { PerformanceMetric, WebVitals } from '../types';

class PerformanceMonitor {
  private metrics: Map<string, PerformanceMetric> = new Map();
  private webVitals: WebVitals = {};
  private observers: PerformanceObserver[] = [];

  constructor() {
    if (typeof window !== 'undefined') {
      this.initializeWebVitals();
      this.setupNavigationTiming();
      this.setupResourceTiming();
    }
  }

  /**
   * Initialize Web Vitals tracking
   */
  private initializeWebVitals(): void {
    // Initialize default values for all metrics
    this.initializeDefaultMetrics();
    
    // Measure initial paint metrics from performance entries
    this.measureInitialPaintMetrics();
    
    // Track Largest Contentful Paint (LCP)
    this.observeLCP();
    
    // Track First Input Delay (FID)
    this.observeFID();
    
    // Track Cumulative Layout Shift (CLS)
    this.observeCLS();
    
    // Track Time to First Byte (TTFB)
    this.measureTTFB();
    
    // Track First Contentful Paint (FCP)
    this.observeFCP();
    
    // Track Interaction to Next Paint (INP)
    this.observeINP();
  }

  /**
   * Initialize default values for metrics to ensure they always show
   */
  private initializeDefaultMetrics(): void {
    // Just initialize the structure, let observers populate actual values
    // This ensures the metrics object keys exist for the dashboard
  }

  /**
   * Measure initial paint metrics from existing performance entries
   */
  private measureInitialPaintMetrics(): void {
    if (typeof window === 'undefined' || !window.performance) return;
    
    try {
      // Get FCP from paint timing
      const paintEntries = performance.getEntriesByType('paint');
      const fcpEntry = paintEntries.find(entry => entry.name === 'first-contentful-paint');
      
      if (fcpEntry && fcpEntry.startTime < 10000) {
        this.webVitals.FCP = {
          name: 'FCP',
          value: fcpEntry.startTime,
          rating: fcpEntry.startTime < 1800 ? 'good' : fcpEntry.startTime < 3000 ? 'needs-improvement' : 'poor',
          timestamp: Date.now()
        };
        this.logMetric('FCP', fcpEntry.startTime);
      }
      
      // Get LCP from largest-contentful-paint entries
      const lcpEntries = performance.getEntriesByType('largest-contentful-paint');
      if (lcpEntries.length > 0) {
        const lastLCP = lcpEntries[lcpEntries.length - 1] as PerformanceEntry & { renderTime?: number; loadTime?: number };
        const value = lastLCP.renderTime || lastLCP.loadTime || 0;
        
        if (value < 10000) {
          this.webVitals.LCP = {
            name: 'LCP',
            value,
            rating: value < 2500 ? 'good' : value < 4000 ? 'needs-improvement' : 'poor',
            timestamp: Date.now()
          };
          this.logMetric('LCP', value);
        }
      }
    } catch (e) {
      console.warn('Initial paint metrics measurement failed:', e);
    }
  }

  /**
   * Observe Largest Contentful Paint
   */
  private observeLCP(): void {
    if (typeof window === 'undefined' || typeof PerformanceObserver === 'undefined') return;
    
    try {
      const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const lastEntry = entries[entries.length - 1] as PerformanceEntry & { renderTime?: number; loadTime?: number };
        let value = lastEntry.renderTime || lastEntry.loadTime || 0;
        
        // Only track if within reasonable time from page load (under 10s)
        if (value < 10000) {
          this.webVitals.LCP = {
            name: 'LCP',
            value,
            rating: value < 2500 ? 'good' : value < 4000 ? 'needs-improvement' : 'poor',
            timestamp: Date.now()
          };
          
          this.logMetric('LCP', value);
        }
      });
      
      observer.observe({ type: 'largest-contentful-paint', buffered: true });
      this.observers.push(observer);
    } catch (e) {
      console.warn('LCP observation not supported');
    }
  }

  /**
   * Observe First Input Delay
   */
  private observeFID(): void {
    if (typeof window === 'undefined' || typeof PerformanceObserver === 'undefined') return;
    
    try {
      const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        entries.forEach((entry: any) => {
          const value = entry.processingStart - entry.startTime;
          
          this.webVitals.FID = {
            name: 'FID',
            value,
            rating: value < 100 ? 'good' : value < 300 ? 'needs-improvement' : 'poor',
            timestamp: Date.now()
          };
          
          this.logMetric('FID', value);
        });
      });
      
      observer.observe({ type: 'first-input', buffered: true });
      this.observers.push(observer);
    } catch (e) {
      console.warn('FID observation not supported');
    }
  }

  /**
   * Observe Cumulative Layout Shift
   */
  private observeCLS(): void {
    if (typeof window === 'undefined' || typeof PerformanceObserver === 'undefined') return;
    
    try {
      let clsValue = 0;
      let sessionValue = 0;
      let sessionEntries: any[] = [];
      const MAX_SESSION_GAP = 1000; // 1 second
      const MAX_SESSION_DURATION = 5000; // 5 seconds
      let prevTimestamp = 0;
      let sessionStartTime = 0;
      
      const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        entries.forEach((entry: any) => {
          // Only count layout shifts without recent input
          if (entry.hadRecentInput) return;
          
          const entryTime = entry.startTime;
          
          // Start new session if gap is too large or session too long
          if (sessionEntries.length === 0 || 
              entryTime - prevTimestamp > MAX_SESSION_GAP ||
              entryTime - sessionStartTime > MAX_SESSION_DURATION) {
            sessionValue = 0;
            sessionEntries = [];
            sessionStartTime = entryTime;
          }
          
          prevTimestamp = entryTime;
          sessionValue += entry.value;
          sessionEntries.push(entry);
          
          // Update CLS with max session value
          if (sessionValue > clsValue) {
            clsValue = sessionValue;
            
            this.webVitals.CLS = {
              name: 'CLS',
              value: clsValue,
              rating: clsValue < 0.1 ? 'good' : clsValue < 0.25 ? 'needs-improvement' : 'poor',
              timestamp: Date.now()
            };
            
            this.logMetric('CLS', clsValue);
          }
        });
      });
      
      observer.observe({ type: 'layout-shift', buffered: true });
      this.observers.push(observer);
    } catch (e) {
      console.warn('CLS observation not supported');
    }
  }

  /**
   * Measure Time to First Byte
   */
  private measureTTFB(): void {
    if (typeof window === 'undefined' || !window.performance) return;
    
    try {
      const navigationEntry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      if (navigationEntry) {
        const value = navigationEntry.responseStart - navigationEntry.requestStart;
        
        this.webVitals.TTFB = {
          name: 'TTFB',
          value,
          rating: value < 800 ? 'good' : value < 1800 ? 'needs-improvement' : 'poor',
          timestamp: Date.now()
        };
        
        this.logMetric('TTFB', value);
      }
    } catch (e) {
      console.warn('TTFB measurement failed');
    }
  }

  /**
   * Observe First Contentful Paint
   */
  private observeFCP(): void {
    if (typeof window === 'undefined' || typeof PerformanceObserver === 'undefined') return;
    
    try {
      const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        entries.forEach((entry) => {
          // Only track 'first-contentful-paint' entries
          if (entry.name === 'first-contentful-paint') {
            let value = entry.startTime;
            
            // Only track if within reasonable time (under 10s)
            if (value < 10000 && value > 0) {
              this.webVitals.FCP = {
                name: 'FCP',
                value,
                rating: value < 1800 ? 'good' : value < 3000 ? 'needs-improvement' : 'poor',
                timestamp: Date.now()
              };
              
              this.logMetric('FCP', value);
            }
          }
        });
      });
      
      observer.observe({ type: 'paint', buffered: true });
      this.observers.push(observer);
    } catch (e) {
      console.warn('FCP observation not supported');
    }
  }

  /**
   * Observe Interaction to Next Paint (INP)
   */
  private observeINP(): void {
    if (typeof window === 'undefined' || typeof PerformanceObserver === 'undefined') return;
    
    try {
      const interactions: number[] = [];
      const MAX_INTERACTIONS = 50; // Keep only last 50 interactions
      
      const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        entries.forEach((entry: any) => {
          // INP measures the duration of user interactions
          const duration = entry.duration || 0;
          
          // Only track meaningful interactions (> 16ms, one frame)
          if (duration > 16 && duration < 2000) { // Filter out anomalies > 2s
            interactions.push(duration);
            
            // Keep only recent interactions
            if (interactions.length > MAX_INTERACTIONS) {
              interactions.shift();
            }
            
            // Calculate 98th percentile (more representative than worst case)
            const sortedInteractions = [...interactions].sort((a, b) => a - b);
            const p98Index = Math.floor(sortedInteractions.length * 0.98);
            const inpValue = sortedInteractions[p98Index] || sortedInteractions[sortedInteractions.length - 1];
            
            this.webVitals.INP = {
              name: 'INP',
              value: inpValue,
              rating: inpValue < 200 ? 'good' : inpValue < 500 ? 'needs-improvement' : 'poor',
              timestamp: Date.now()
            };
            
            if (import.meta.env.DEV && duration > 500) {
              console.warn(`[Performance] Slow interaction detected: ${duration.toFixed(2)}ms`);
            }
          }
        });
      });
      
      observer.observe({ type: 'first-input', buffered: true });
      this.observers.push(observer);
    } catch (e) {
      // INP is relatively new, may not be supported
      console.warn('INP observation not supported');
    }
  }

  /**
   * Setup Navigation Timing tracking
   */
  private setupNavigationTiming(): void {
    if (typeof window === 'undefined' || !window.performance) return;
    
    window.addEventListener('load', () => {
      setTimeout(() => {
        const navigationEntries = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
        if (navigationEntries.length > 0) {
          const timing = navigationEntries[0];
          const pageLoadTime = timing.loadEventEnd - timing.fetchStart;
          const domContentLoaded = timing.domContentLoadedEventEnd - timing.fetchStart;
          const domInteractive = timing.domInteractive - timing.fetchStart;
          
          this.recordMetric('Page Load Time', pageLoadTime);
          this.recordMetric('DOM Content Loaded', domContentLoaded);
          this.recordMetric('DOM Interactive', domInteractive);
        }
      }, 0);
    });
  }

  /**
   * Setup Resource Timing tracking
   */
  private setupResourceTiming(): void {
    if (typeof window === 'undefined' || !window.performance) return;
    
    // Track slow resources
    setInterval(() => {
      const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
      resources.forEach((resource) => {
        const duration = resource.duration;
        if (duration > 1000) { // Resources taking more than 1 second
          if (import.meta.env.DEV) {
            console.warn(`Slow resource: ${resource.name} took ${duration.toFixed(2)}ms`);
          }
        }
      });
    }, 30000); // Check every 30 seconds
  }

  /**
   * Record a custom metric
   */
  public recordMetric(name: string, value: number, rating?: 'good' | 'needs-improvement' | 'poor'): void {
    const metric: PerformanceMetric = {
      name,
      value,
      rating: rating || this.calculateRating(name, value),
      timestamp: Date.now()
    };
    
    this.metrics.set(name, metric);
    this.logMetric(name, value);
  }

  /**
   * Calculate rating based on metric name and value
   */
  private calculateRating(_name: string, value: number): 'good' | 'needs-improvement' | 'poor' {
    // Metric-specific thresholds for accurate ratings
    const name = _name.toLowerCase();
    
    // Page load metrics (in ms)
    if (name.includes('page load')) {
      if (value < 2000) return 'good';           // < 2s
      if (value < 4000) return 'needs-improvement'; // < 4s
      return 'poor';
    }
    
    if (name.includes('dom content') || name.includes('dom interactive')) {
      if (value < 1500) return 'good';           // < 1.5s
      if (value < 3000) return 'needs-improvement'; // < 3s
      return 'poor';
    }
    
    if (name.includes('api') || name.includes('request')) {
      if (value < 300) return 'good';            // < 300ms
      if (value < 1000) return 'needs-improvement'; // < 1s
      return 'poor';
    }
    
    if (name.includes('render') || name.includes('paint')) {
      if (value < 100) return 'good';            // < 100ms
      if (value < 300) return 'needs-improvement'; // < 300ms
      return 'poor';
    }
    
    // Default thresholds for other metrics
    if (value < 200) return 'good';
    if (value < 500) return 'needs-improvement';
    return 'poor';
  }

  /**
   * Log metric to console (in development) or send to analytics service
   */
  private logMetric(name: string, value: number): void {
    if (import.meta.env.DEV) {
      console.log(`[Performance] ${name}: ${value.toFixed(2)}ms`);
    }
    
    // In production, send to analytics service:
    // this.sendToAnalytics(name, value);
  }

  /**
   * Get all Web Vitals
   */
  public getWebVitals(): WebVitals {
    return { ...this.webVitals };
  }

  /**
   * Get all custom metrics
   */
  public getMetrics(): PerformanceMetric[] {
    return Array.from(this.metrics.values());
  }

  /**
   * Get a specific metric
   */
  public getMetric(name: string): PerformanceMetric | undefined {
    return this.metrics.get(name);
  }

  /**
   * Mark the start of an operation
   */
  public mark(name: string): void {
    performance.mark(name);
  }

  /**
   * Measure the duration between two marks
   */
  public measure(name: string, startMark: string, endMark: string): number {
    try {
      performance.measure(name, startMark, endMark);
      const measure = performance.getEntriesByName(name, 'measure')[0];
      const duration = measure.duration;
      this.recordMetric(name, duration);
      return duration;
    } catch (e) {
      console.warn(`Failed to measure ${name}`);
      return 0;
    }
  }

  /**
   * Track API call performance
   */
  public trackAPICall(endpoint: string, duration: number, success: boolean): void {
    this.recordMetric(`API: ${endpoint}`, duration, 
      duration < 200 ? 'good' : duration < 500 ? 'needs-improvement' : 'poor'
    );
    
    if (import.meta.env.DEV) {
      console.log(`[API] ${endpoint}: ${duration.toFixed(2)}ms (${success ? 'success' : 'failed'})`);
    }
  }

  /**
   * Track component render time
   */
  public trackRender(componentName: string, duration: number): void {
    this.recordMetric(`Render: ${componentName}`, duration,
      duration < 16 ? 'good' : duration < 50 ? 'needs-improvement' : 'poor'
    );
  }

  /**
   * Generate performance report
   */
  public generateReport(): string {
    const vitals = this.getWebVitals();
    const customMetrics = this.getMetrics();
    
    let report = '=== Performance Report ===\n\n';
    
    report += 'Web Vitals:\n';
    Object.entries(vitals).forEach(([key, value]) => {
      if (value) {
        report += `  ${key}: ${value.value.toFixed(2)}ms (${value.rating})\n`;
      }
    });
    
    report += '\nCustom Metrics:\n';
    customMetrics.forEach((metric) => {
      report += `  ${metric.name}: ${metric.value.toFixed(2)}ms (${metric.rating})\n`;
    });
    
    return report;
  }

  /**
   * Cleanup observers
   */
  public cleanup(): void {
    this.observers.forEach(observer => observer.disconnect());
    this.observers = [];
  }
}

// Create singleton instance
const performanceMonitor = new PerformanceMonitor();

// Export for use in components
export default performanceMonitor;
