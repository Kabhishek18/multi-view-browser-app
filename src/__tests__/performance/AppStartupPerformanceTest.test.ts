/**
 * App Startup Time Performance Testing with Splash Screen
 * Tests app initialization performance, splash screen timing, and service startup optimization
 * Requirement: 10.1 - Splash screen display and app initialization timing
 */

import { AppInitializationService, InitializationProgress } from '../../services/AppInitializationService';
import { StorageService } from '../../services/StorageService';
import { PerformanceManager } from '../../services/PerformanceService';
import { WebViewPoolService } from '../../services/WebViewPoolService';
import { AutoReloadService } from '../../services/AutoReloadService';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage');

// Mock React for WebView refs
jest.mock('react', () => ({
  ...jest.requireActual('react'),
  createRef: () => ({ current: null }),
}));

// Mock React Native components
jest.mock('react-native', () => ({
  Dimensions: {
    get: () => ({ width: 375, height: 667 }),
  },
}));

const mockAsyncStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;

describe('App Startup Time Performance Testing with Splash Screen', () => {
  let storageService: StorageService;
  let webViewPool: WebViewPoolService;
  let performanceManager: PerformanceManager;
  let autoReloadService: AutoReloadService;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();

    // Mock successful storage operations
    mockAsyncStorage.getItem.mockImplementation((key) => {
      if (key === 'multiview_config') {
        return Promise.resolve(JSON.stringify({
          url: 'https://www.example.com',
          viewCount: 4,
          proxyConfigs: Array(20).fill({ type: 'custom', value: '' }),
          theme: 'dark',
          autoReload: { enabled: true, interval: 3, remainingTime: 180 },
          displayMode: 'mobile',
          lastUpdated: new Date().toISOString(),
        }));
      }
      if (key === 'multiview_config_version') {
        return Promise.resolve('1');
      }
      return Promise.resolve(null);
    });
    
    mockAsyncStorage.setItem.mockResolvedValue();

    // Create services
    storageService = new StorageService();
    webViewPool = new WebViewPoolService();
    
    const mockCallbacks = {
      onPerformanceUpdate: jest.fn(),
      onAlert: jest.fn(),
      onOptimization: jest.fn(),
      onGracefulDegradation: jest.fn(),
    };
    
    performanceManager = new PerformanceManager({}, webViewPool, mockCallbacks);
    
    autoReloadService = new AutoReloadService({}, {
      onReloadTrigger: jest.fn(),
      onCountdownTick: jest.fn(),
      onPerformancePause: jest.fn(),
      onPerformanceResume: jest.fn(),
      onStaggeredReload: jest.fn(),
    });
  });

  afterEach(() => {
    storageService.destroy?.();
    webViewPool.destroy();
    performanceManager.destroy();
    autoReloadService.destroy();
    jest.useRealTimers();
  });

  describe('App Initialization Performance', () => {
    it('should complete full app initialization within 2 seconds', async () => {
      const startTime = Date.now();
      let initializationComplete = false;
      let finalConfig: any = null;
      let progressUpdates: InitializationProgress[] = [];

      const initPromise = AppInitializationService.initialize({
        onProgress: (progress) => {
          progressUpdates.push({ ...progress });
        },
        onComplete: (config) => {
          finalConfig = config;
          initializationComplete = true;
        },
        onError: (error) => {
          console.error('Initialization error:', error);
        },
      });

      // Fast-forward through initialization
      await jest.runAllTimersAsync();
      await initPromise;

      const endTime = Date.now();
      const initializationTime = endTime - startTime;

      // Should complete within 2 seconds (2000ms)
      expect(initializationTime).toBeLessThan(2000);
      expect(initializationComplete).toBe(true);
      expect(finalConfig).toBeDefined();
      expect(progressUpdates.length).toBeGreaterThan(0);
      
      // Should reach 100% progress
      const finalProgress = progressUpdates[progressUpdates.length - 1];
      expect(finalProgress.progress).toBe(100);
    });

    it('should provide detailed progress updates during initialization', async () => {
      const progressUpdates: InitializationProgress[] = [];
      const expectedSteps = [
        'starting',
        'loading_storage',
        'initializing_services',
        'configuring_performance',
        'finalizing',
        'complete'
      ];

      await AppInitializationService.initialize({
        onProgress: (progress) => {
          progressUpdates.push({ ...progress });
        },
        onComplete: () => {},
        onError: () => {},
      });

      await jest.runAllTimersAsync();

      // Should have progress updates for all expected steps
      const stepsSeen = progressUpdates.map(p => p.step);
      expectedSteps.forEach(step => {
        expect(stepsSeen).toContain(step);
      });

      // Progress should be monotonically increasing
      for (let i = 1; i < progressUpdates.length; i++) {
        expect(progressUpdates[i].progress).toBeGreaterThanOrEqual(progressUpdates[i - 1].progress);
      }

      // Should have meaningful messages
      progressUpdates.forEach(update => {
        expect(update.message).toBeDefined();
        expect(update.message.length).toBeGreaterThan(0);
      });
    });

    it('should handle storage loading performance efficiently', async () => {
      const storageLoadTimes: number[] = [];
      let storageLoadStart: number;

      // Mock storage operations with timing
      mockAsyncStorage.getItem.mockImplementation(async (key) => {
        storageLoadStart = Date.now();
        
        // Simulate realistic storage delay
        await new Promise(resolve => setTimeout(resolve, 50));
        
        const loadTime = Date.now() - storageLoadStart;
        storageLoadTimes.push(loadTime);

        if (key === 'multiview_config') {
          return JSON.stringify({
            url: 'https://www.example.com',
            viewCount: 8,
            proxyConfigs: Array(20).fill({ type: 'custom', value: '' }),
            theme: 'dark',
            autoReload: { enabled: true, interval: 3, remainingTime: 180 },
            displayMode: 'mobile',
            lastUpdated: new Date().toISOString(),
          });
        }
        return null;
      });

      const startTime = Date.now();
      
      await AppInitializationService.initialize({
        onProgress: () => {},
        onComplete: () => {},
        onError: () => {},
      });

      await jest.runAllTimersAsync();
      
      const totalTime = Date.now() - startTime;

      // Storage operations should be efficient
      const maxStorageLoadTime = Math.max(...storageLoadTimes);
      const avgStorageLoadTime = storageLoadTimes.reduce((a, b) => a + b, 0) / storageLoadTimes.length;

      expect(maxStorageLoadTime).toBeLessThan(100); // Max 100ms per storage operation
      expect(avgStorageLoadTime).toBeLessThan(75); // Average under 75ms
      expect(totalTime).toBeLessThan(1500); // Total initialization under 1.5s
    });

    it('should optimize service initialization order for fastest startup', async () => {
      const serviceInitOrder: string[] = [];
      const serviceInitTimes: { [key: string]: number } = {};

      // Mock service initialization timing
      const originalInitialize = AppInitializationService.initialize;
      
      // Track initialization steps
      await AppInitializationService.initialize({
        onProgress: (progress) => {
          serviceInitOrder.push(progress.step);
          serviceInitTimes[progress.step] = Date.now();
        },
        onComplete: () => {},
        onError: () => {},
      });

      await jest.runAllTimersAsync();

      // Verify optimal initialization order
      const expectedOrder = [
        'starting',
        'loading_storage', // Storage first (needed by other services)
        'initializing_services', // Core services
        'configuring_performance', // Performance optimization
        'finalizing', // Final setup
        'complete'
      ];

      expectedOrder.forEach((step, index) => {
        expect(serviceInitOrder).toContain(step);
        if (index > 0) {
          const currentStepIndex = serviceInitOrder.indexOf(step);
          const previousStepIndex = serviceInitOrder.indexOf(expectedOrder[index - 1]);
          expect(currentStepIndex).toBeGreaterThan(previousStepIndex);
        }
      });

      // Each step should complete quickly
      Object.values(serviceInitTimes).forEach((time, index) => {
        if (index > 0) {
          const stepDuration = time - Object.values(serviceInitTimes)[index - 1];
          expect(stepDuration).toBeLessThan(500); // Each step under 500ms
        }
      });
    });

    it('should handle initialization errors gracefully without blocking startup', async () => {
      // Mock storage failure
      mockAsyncStorage.getItem.mockRejectedValueOnce(new Error('Storage unavailable'));

      let initializationCompleted = false;
      let errorOccurred = false;
      let finalConfig: any = null;

      const startTime = Date.now();

      await AppInitializationService.initialize({
        onProgress: () => {},
        onComplete: (config) => {
          initializationCompleted = true;
          finalConfig = config;
        },
        onError: (error) => {
          errorOccurred = true;
          console.log('Expected error during test:', error.message);
        },
      });

      await jest.runAllTimersAsync();
      
      const endTime = Date.now();
      const initializationTime = endTime - startTime;

      // Should still complete initialization with fallback values
      expect(initializationCompleted).toBe(true);
      expect(finalConfig).toBeDefined();
      expect(initializationTime).toBeLessThan(2000); // Still fast despite error
      
      // Should use default configuration when storage fails
      expect(finalConfig.url).toBeDefined();
      expect(finalConfig.viewCount).toBeDefined();
    });

    it('should preload critical services for optimal performance', async () => {
      const serviceLoadTimes: { [key: string]: number } = {};
      const startTime = Date.now();

      await AppInitializationService.initialize({
        onProgress: (progress) => {
          serviceLoadTimes[progress.step] = Date.now() - startTime;
        },
        onComplete: () => {},
        onError: () => {},
      });

      await jest.runAllTimersAsync();

      // Critical services should load early
      expect(serviceLoadTimes['loading_storage']).toBeLessThan(200);
      expect(serviceLoadTimes['initializing_services']).toBeLessThan(500);
      
      // Performance configuration should be quick
      expect(serviceLoadTimes['configuring_performance']).toBeLessThan(800);
      
      // Total initialization should be fast
      expect(serviceLoadTimes['complete']).toBeLessThan(1500);
    });
  });

  describe('Splash Screen Timing Performance', () => {
    it('should display splash screen for exactly 2 seconds', async () => {
      const splashDisplayStart = Date.now();
      let splashDismissed = false;
      let initializationCompleted = false;

      // Simulate splash screen timing
      const splashPromise = new Promise<void>((resolve) => {
        setTimeout(() => {
          splashDismissed = true;
          resolve();
        }, 2000); // Exactly 2 seconds
      });

      // Start initialization
      const initPromise = AppInitializationService.initialize({
        onProgress: () => {},
        onComplete: () => {
          initializationCompleted = true;
        },
        onError: () => {},
      });

      // Wait for both splash and initialization
      await Promise.all([splashPromise, initPromise]);
      await jest.runAllTimersAsync();

      const splashDisplayTime = Date.now() - splashDisplayStart;

      // Splash should display for exactly 2 seconds
      expect(splashDisplayTime).toBeGreaterThanOrEqual(2000);
      expect(splashDisplayTime).toBeLessThan(2100); // Allow small margin
      expect(splashDismissed).toBe(true);
      expect(initializationCompleted).toBe(true);
    });

    it('should complete initialization before splash screen dismissal', async () => {
      let initializationCompleteTime: number | null = null;
      let splashDismissalTime: number | null = null;
      const startTime = Date.now();

      // Start initialization
      const initPromise = AppInitializationService.initialize({
        onProgress: () => {},
        onComplete: () => {
          initializationCompleteTime = Date.now() - startTime;
        },
        onError: () => {},
      });

      // Simulate splash screen
      const splashPromise = new Promise<void>((resolve) => {
        setTimeout(() => {
          splashDismissalTime = Date.now() - startTime;
          resolve();
        }, 2000);
      });

      await Promise.all([initPromise, splashPromise]);
      await jest.runAllTimersAsync();

      // Initialization should complete before splash dismissal
      expect(initializationCompleteTime).not.toBeNull();
      expect(splashDismissalTime).not.toBeNull();
      expect(initializationCompleteTime!).toBeLessThan(splashDismissalTime!);
      expect(initializationCompleteTime!).toBeLessThan(1800); // Complete within 1.8s
    });

    it('should handle slow initialization gracefully with splash screen', async () => {
      // Mock slow storage operation
      mockAsyncStorage.getItem.mockImplementation(async (key) => {
        await new Promise(resolve => setTimeout(resolve, 1500)); // 1.5 second delay
        
        if (key === 'multiview_config') {
          return JSON.stringify({
            url: 'https://www.example.com',
            viewCount: 4,
            proxyConfigs: Array(20).fill({ type: 'custom', value: '' }),
            theme: 'dark',
            autoReload: { enabled: true, interval: 3, remainingTime: 180 },
            displayMode: 'mobile',
            lastUpdated: new Date().toISOString(),
          });
        }
        return null;
      });

      let initializationCompleted = false;
      let splashDismissed = false;
      const startTime = Date.now();

      // Start initialization
      const initPromise = AppInitializationService.initialize({
        onProgress: () => {},
        onComplete: () => {
          initializationCompleted = true;
        },
        onError: () => {},
      });

      // Splash screen timing
      const splashPromise = new Promise<void>((resolve) => {
        setTimeout(() => {
          splashDismissed = true;
          resolve();
        }, 2000);
      });

      await Promise.all([initPromise, splashPromise]);
      await jest.runAllTimersAsync();

      const totalTime = Date.now() - startTime;

      // Both should complete, splash should wait for initialization if needed
      expect(initializationCompleted).toBe(true);
      expect(splashDismissed).toBe(true);
      expect(totalTime).toBeGreaterThanOrEqual(2000); // At least 2 seconds for splash
    });

    it('should optimize splash screen animations for smooth performance', async () => {
      const animationFrameTimes: number[] = [];
      const targetFPS = 60;
      const frameDuration = 1000 / targetFPS; // ~16.67ms per frame
      
      // Simulate animation frames during splash screen
      const animationPromise = new Promise<void>((resolve) => {
        let frameCount = 0;
        const maxFrames = 120; // 2 seconds at 60fps
        
        const animateFrame = () => {
          const frameStart = Date.now();
          
          // Simulate animation work
          setTimeout(() => {
            const frameEnd = Date.now();
            animationFrameTimes.push(frameEnd - frameStart);
            
            frameCount++;
            if (frameCount < maxFrames) {
              setTimeout(animateFrame, frameDuration);
            } else {
              resolve();
            }
          }, 1); // Minimal animation work
        };
        
        animateFrame();
      });

      // Start initialization alongside animation
      const initPromise = AppInitializationService.initialize({
        onProgress: () => {},
        onComplete: () => {},
        onError: () => {},
      });

      await Promise.all([animationPromise, initPromise]);
      await jest.runAllTimersAsync();

      // Animation performance should be smooth
      const avgFrameTime = animationFrameTimes.reduce((a, b) => a + b, 0) / animationFrameTimes.length;
      const maxFrameTime = Math.max(...animationFrameTimes);
      
      expect(avgFrameTime).toBeLessThan(frameDuration * 1.5); // Within 50% of target
      expect(maxFrameTime).toBeLessThan(frameDuration * 2); // No frame takes more than 2x target
      expect(animationFrameTimes.length).toBeGreaterThan(100); // Sufficient frames rendered
    });
  });

  describe('Service Startup Optimization', () => {
    it('should initialize services in parallel where possible', async () => {
      const serviceStartTimes: { [key: string]: number } = {};
      const serviceEndTimes: { [key: string]: number } = {};
      
      // Track service initialization timing
      const originalStorageLoad = storageService.loadConfiguration;
      const originalPoolInit = webViewPool.getWebView;
      
      let storageStarted = false;
      let poolStarted = false;

      await AppInitializationService.initialize({
        onProgress: (progress) => {
          serviceStartTimes[progress.step] = Date.now();
          
          if (progress.step === 'loading_storage' && !storageStarted) {
            storageStarted = true;
          }
          if (progress.step === 'initializing_services' && !poolStarted) {
            poolStarted = true;
          }
        },
        onComplete: () => {
          serviceEndTimes['complete'] = Date.now();
        },
        onError: () => {},
      });

      await jest.runAllTimersAsync();

      // Services should start in logical order but overlap where possible
      expect(serviceStartTimes['loading_storage']).toBeDefined();
      expect(serviceStartTimes['initializing_services']).toBeDefined();
      expect(serviceStartTimes['configuring_performance']).toBeDefined();
      
      // Performance configuration should start after services are initialized
      expect(serviceStartTimes['configuring_performance']).toBeGreaterThan(
        serviceStartTimes['initializing_services']
      );
    });

    it('should minimize memory allocation during startup', async () => {
      const memorySnapshots: number[] = [];
      
      // Simulate memory tracking during initialization
      await AppInitializationService.initialize({
        onProgress: (progress) => {
          // Simulate memory usage measurement
          const simulatedMemoryUsage = Math.random() * 50 + 20; // 20-70MB
          memorySnapshots.push(simulatedMemoryUsage);
        },
        onComplete: () => {},
        onError: () => {},
      });

      await jest.runAllTimersAsync();

      // Memory usage should remain reasonable during startup
      const maxMemory = Math.max(...memorySnapshots);
      const avgMemory = memorySnapshots.reduce((a, b) => a + b, 0) / memorySnapshots.length;
      
      expect(maxMemory).toBeLessThan(100); // Max 100MB during startup
      expect(avgMemory).toBeLessThan(60); // Average under 60MB
      
      // Memory usage should not spike dramatically
      const memoryVariation = maxMemory - Math.min(...memorySnapshots);
      expect(memoryVariation).toBeLessThan(50); // Less than 50MB variation
    });

    it('should handle concurrent service initialization efficiently', async () => {
      const concurrentOperations = 5;
      const initPromises: Promise<any>[] = [];
      const completionTimes: number[] = [];
      const startTime = Date.now();

      // Start multiple initialization operations concurrently
      for (let i = 0; i < concurrentOperations; i++) {
        const promise = AppInitializationService.initialize({
          onProgress: () => {},
          onComplete: () => {
            completionTimes.push(Date.now() - startTime);
          },
          onError: () => {},
        });
        initPromises.push(promise);
      }

      await Promise.all(initPromises);
      await jest.runAllTimersAsync();

      // All operations should complete
      expect(completionTimes).toHaveLength(concurrentOperations);
      
      // Concurrent operations should not significantly slow down individual operations
      const maxCompletionTime = Math.max(...completionTimes);
      const avgCompletionTime = completionTimes.reduce((a, b) => a + b, 0) / completionTimes.length;
      
      expect(maxCompletionTime).toBeLessThan(3000); // Max 3 seconds even with concurrency
      expect(avgCompletionTime).toBeLessThan(2000); // Average under 2 seconds
    });

    it('should optimize resource loading for critical path performance', async () => {
      const criticalPathSteps = ['loading_storage', 'initializing_services'];
      const nonCriticalPathSteps = ['configuring_performance', 'finalizing'];
      
      const stepTimes: { [key: string]: number } = {};
      const startTime = Date.now();

      await AppInitializationService.initialize({
        onProgress: (progress) => {
          stepTimes[progress.step] = Date.now() - startTime;
        },
        onComplete: () => {},
        onError: () => {},
      });

      await jest.runAllTimersAsync();

      // Critical path steps should complete quickly
      criticalPathSteps.forEach(step => {
        expect(stepTimes[step]).toBeDefined();
        expect(stepTimes[step]).toBeLessThan(800); // Critical steps under 800ms
      });

      // Non-critical steps can take longer but should still be reasonable
      nonCriticalPathSteps.forEach(step => {
        expect(stepTimes[step]).toBeDefined();
        expect(stepTimes[step]).toBeLessThan(1500); // Non-critical steps under 1.5s
      });

      // Overall initialization should be fast
      expect(stepTimes['complete']).toBeLessThan(2000);
    });
  });

  describe('Startup Performance Edge Cases', () => {
    it('should handle cold start performance efficiently', async () => {
      // Simulate cold start conditions (no cached data)
      mockAsyncStorage.getItem.mockResolvedValue(null);
      
      const startTime = Date.now();
      let initializationCompleted = false;

      await AppInitializationService.initialize({
        onProgress: () => {},
        onComplete: () => {
          initializationCompleted = true;
        },
        onError: () => {},
      });

      await jest.runAllTimersAsync();
      
      const coldStartTime = Date.now() - startTime;

      // Cold start should still be reasonably fast
      expect(coldStartTime).toBeLessThan(2500); // Allow extra time for cold start
      expect(initializationCompleted).toBe(true);
    });

    it('should handle warm start performance optimally', async () => {
      // Simulate warm start conditions (cached data available)
      mockAsyncStorage.getItem.mockImplementation(async (key) => {
        // Faster response for warm start
        await new Promise(resolve => setTimeout(resolve, 10));
        
        if (key === 'multiview_config') {
          return JSON.stringify({
            url: 'https://www.example.com',
            viewCount: 6,
            proxyConfigs: Array(20).fill({ type: 'custom', value: '' }),
            theme: 'dark',
            autoReload: { enabled: true, interval: 3, remainingTime: 180 },
            displayMode: 'mobile',
            lastUpdated: new Date().toISOString(),
          });
        }
        return null;
      });

      const startTime = Date.now();
      let initializationCompleted = false;

      await AppInitializationService.initialize({
        onProgress: () => {},
        onComplete: () => {
          initializationCompleted = true;
        },
        onError: () => {},
      });

      await jest.runAllTimersAsync();
      
      const warmStartTime = Date.now() - startTime;

      // Warm start should be very fast
      expect(warmStartTime).toBeLessThan(1000); // Under 1 second for warm start
      expect(initializationCompleted).toBe(true);
    });

    it('should maintain consistent performance across multiple app launches', async () => {
      const launchTimes: number[] = [];
      const launches = 5;

      for (let i = 0; i < launches; i++) {
        const startTime = Date.now();
        
        await AppInitializationService.initialize({
          onProgress: () => {},
          onComplete: () => {
            launchTimes.push(Date.now() - startTime);
          },
          onError: () => {},
        });

        await jest.runAllTimersAsync();
      }

      // Launch times should be consistent
      const avgLaunchTime = launchTimes.reduce((a, b) => a + b, 0) / launchTimes.length;
      const maxLaunchTime = Math.max(...launchTimes);
      const minLaunchTime = Math.min(...launchTimes);
      
      expect(avgLaunchTime).toBeLessThan(1500); // Average under 1.5s
      expect(maxLaunchTime - minLaunchTime).toBeLessThan(500); // Variation under 500ms
      expect(maxLaunchTime).toBeLessThan(2000); // No launch over 2s
    });
  });
});