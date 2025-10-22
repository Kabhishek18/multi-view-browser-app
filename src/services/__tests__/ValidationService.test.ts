import { ValidationService, GridLayoutService } from '../ValidationService';
import { APP_CONSTANTS } from '../../utils/constants';

describe('ValidationService', () => {
  describe('validateURL', () => {
    it('should validate correct HTTP URLs', () => {
      const validUrls = [
        'http://example.com',
        'https://www.example.com',
        'https://subdomain.example.com',
        'https://example.com/path',
        'https://example.com/path?query=value',
        'https://example.com:8080',
        'https://example.com/path#fragment'
      ];

      validUrls.forEach(url => {
        const result = ValidationService.validateURL(url);
        expect(result.isValid).toBe(true);
        expect(result.error).toBeUndefined();
      });
    });

    it('should reject invalid URLs', () => {
      const invalidUrls = [
        'ftp://example.com',
        'example.com',
        'www.example.com',
        'http://',
        'https://',
        'not-a-url',
        'javascript:alert("xss")',
        'data:text/html,<script>alert("xss")</script>'
      ];

      invalidUrls.forEach(url => {
        const result = ValidationService.validateURL(url);
        expect(result.isValid).toBe(false);
        expect(result.error).toBeDefined();
      });
    });

    it('should reject empty URLs', () => {
      const emptyUrls = ['', '   ', null, undefined];

      emptyUrls.forEach(url => {
        const result = ValidationService.validateURL(url as string);
        expect(result.isValid).toBe(false);
        expect(result.error).toBe('URL is required');
      });
    });

    it('should reject URLs that are too long', () => {
      const longUrl = 'https://example.com/' + 'a'.repeat(APP_CONSTANTS.VALIDATION.MAX_URL_LENGTH);
      const result = ValidationService.validateURL(longUrl);
      
      expect(result.isValid).toBe(false);
      expect(result.error).toContain('too long');
    });

    it('should detect malicious patterns', () => {
      const maliciousUrls = [
        'https://example.com/<script>alert("xss")</script>',
        'https://example.com/?onload=alert("xss")',
        'https://example.com/?onerror=alert("xss")'
      ];

      maliciousUrls.forEach(url => {
        const result = ValidationService.validateURL(url);
        expect(result.isValid).toBe(false);
        expect(result.error).toContain('invalid characters');
      });
    });
  });

  describe('validateProxy', () => {
    it('should validate correct proxy addresses', () => {
      const validProxies = [
        'http://proxy.example.com:8080',
        'https://secure-proxy.example.com:3128',
        'http://proxy.example.com',
        'https://proxy-server.domain.com:8888'
      ];

      validProxies.forEach(proxy => {
        const result = ValidationService.validateProxy(proxy);
        expect(result.isValid).toBe(true);
        expect(result.error).toBeUndefined();
      });
    });

    it('should accept empty proxy (no proxy configuration)', () => {
      const emptyProxies = ['', '   ', null, undefined];

      emptyProxies.forEach(proxy => {
        const result = ValidationService.validateProxy(proxy as string);
        expect(result.isValid).toBe(true);
        expect(result.error).toBeUndefined();
      });
    });

    it('should reject invalid proxy formats', () => {
      const invalidProxies = [
        'ftp://proxy.example.com:8080',
        'proxy.example.com:8080',
        'http://proxy',
        'https://:8080',
        'not-a-proxy',
        'http://proxy.example.com:99999'
      ];

      invalidProxies.forEach(proxy => {
        const result = ValidationService.validateProxy(proxy);
        expect(result.isValid).toBe(false);
        expect(result.error).toBeDefined();
      });
    });

    it('should reject localhost proxies', () => {
      const localhostProxies = [
        'http://localhost:8080',
        'https://127.0.0.1:3128',
        'http://0.0.0.0:8080'
      ];

      localhostProxies.forEach(proxy => {
        const result = ValidationService.validateProxy(proxy);
        expect(result.isValid).toBe(false);
        expect(result.error).toContain('Localhost proxies are not supported');
      });
    });

    it('should reject proxies that are too long', () => {
      const longProxy = 'http://' + 'a'.repeat(APP_CONSTANTS.VALIDATION.MAX_PROXY_LENGTH) + '.com:8080';
      const result = ValidationService.validateProxy(longProxy);
      
      expect(result.isValid).toBe(false);
      expect(result.error).toContain('too long');
    });
  });

  describe('validateViewCount', () => {
    it('should validate view counts within range', () => {
      for (let i = APP_CONSTANTS.MIN_VIEW_COUNT; i <= APP_CONSTANTS.MAX_VIEW_COUNT; i++) {
        const result = ValidationService.validateViewCount(i);
        expect(result.isValid).toBe(true);
        expect(result.error).toBeUndefined();
      }
    });

    it('should reject view counts below minimum', () => {
      const result = ValidationService.validateViewCount(0);
      expect(result.isValid).toBe(false);
      expect(result.error).toContain('at least');
    });

    it('should reject view counts above maximum', () => {
      const result = ValidationService.validateViewCount(21);
      expect(result.isValid).toBe(false);
      expect(result.error).toContain('cannot exceed');
    });

    it('should reject non-integer view counts', () => {
      const nonIntegers = [1.5, 2.7, NaN, Infinity, -Infinity];

      nonIntegers.forEach(count => {
        const result = ValidationService.validateViewCount(count);
        expect(result.isValid).toBe(false);
        expect(result.error).toContain('whole number');
      });
    });
  });

  describe('validateProxyConfigs', () => {
    it('should validate multiple proxy configurations', () => {
      const proxyConfigs = [
        'http://proxy1.example.com:8080',
        '',
        'https://proxy2.example.com:3128',
        'http://proxy3.example.com'
      ];

      const results = ValidationService.validateProxyConfigs(proxyConfigs);
      
      expect(results).toHaveLength(4);
      expect(results[0].isValid).toBe(true);
      expect(results[1].isValid).toBe(true); // Empty is valid
      expect(results[2].isValid).toBe(true);
      expect(results[3].isValid).toBe(true);
    });

    it('should identify invalid proxies in array', () => {
      const proxyConfigs = [
        'http://proxy1.example.com:8080',
        'invalid-proxy',
        'https://proxy2.example.com:3128'
      ];

      const results = ValidationService.validateProxyConfigs(proxyConfigs);
      
      expect(results).toHaveLength(3);
      expect(results[0].isValid).toBe(true);
      expect(results[1].isValid).toBe(false);
      expect(results[2].isValid).toBe(true);
    });
  });

  describe('getValidationErrorMessage', () => {
    it('should return appropriate error messages for different validation types', () => {
      const urlError = ValidationService.getValidationErrorMessage('url', '');
      expect(urlError).toBe('URL is required');

      const proxyError = ValidationService.getValidationErrorMessage('proxy', 'invalid-proxy');
      expect(proxyError).toContain('valid proxy address');

      const viewCountError = ValidationService.getValidationErrorMessage('viewCount', 0);
      expect(viewCountError).toContain('at least');
    });

    it('should return empty string for valid inputs', () => {
      const urlError = ValidationService.getValidationErrorMessage('url', 'https://example.com');
      expect(urlError).toBe('');

      const proxyError = ValidationService.getValidationErrorMessage('proxy', '');
      expect(proxyError).toBe('');

      const viewCountError = ValidationService.getValidationErrorMessage('viewCount', 5);
      expect(viewCountError).toBe('');
    });
  });
});

describe('GridLayoutService', () => {
  describe('calculateGridDimensions', () => {
    it('should calculate correct grid dimensions for different view counts up to 20', () => {
      const testCases = [
        { viewCount: 1, expected: { rows: 1, cols: 1 } },
        { viewCount: 2, expected: { rows: 1, cols: 2 } },
        { viewCount: 3, expected: { rows: 2, cols: 2 } },
        { viewCount: 4, expected: { rows: 2, cols: 2 } },
        { viewCount: 5, expected: { rows: 2, cols: 3 } },
        { viewCount: 6, expected: { rows: 2, cols: 3 } },
        { viewCount: 7, expected: { rows: 3, cols: 3 } },
        { viewCount: 8, expected: { rows: 3, cols: 3 } },
        { viewCount: 9, expected: { rows: 3, cols: 3 } },
        { viewCount: 10, expected: { rows: 3, cols: 4 } },
        { viewCount: 11, expected: { rows: 3, cols: 4 } },
        { viewCount: 12, expected: { rows: 3, cols: 4 } },
        { viewCount: 13, expected: { rows: 4, cols: 4 } },
        { viewCount: 14, expected: { rows: 4, cols: 4 } },
        { viewCount: 15, expected: { rows: 4, cols: 4 } },
        { viewCount: 16, expected: { rows: 4, cols: 4 } },
        { viewCount: 17, expected: { rows: 4, cols: 5 } },
        { viewCount: 18, expected: { rows: 4, cols: 5 } },
        { viewCount: 19, expected: { rows: 4, cols: 5 } },
        { viewCount: 20, expected: { rows: 4, cols: 5 } }
      ];

      testCases.forEach(({ viewCount, expected }) => {
        const result = GridLayoutService.calculateGridDimensions(viewCount);
        expect(result).toEqual(expected);
      });
    });

    it('should throw error for invalid view counts', () => {
      expect(() => GridLayoutService.calculateGridDimensions(0)).toThrow();
      expect(() => GridLayoutService.calculateGridDimensions(21)).toThrow();
      expect(() => GridLayoutService.calculateGridDimensions(-1)).toThrow();
    });
  });

  describe('calculateWebViewDimensions', () => {
    it('should calculate WebView dimensions correctly', () => {
      const containerWidth = 400;
      const containerHeight = 600;
      const padding = 8;

      // Test for 4 views (2x2 grid)
      const result = GridLayoutService.calculateWebViewDimensions(4, containerWidth, containerHeight, padding);
      
      // Expected: (400 - 8*3) / 2 = 188, (600 - 8*3) / 2 = 288
      expect(result.width).toBe(188);
      expect(result.height).toBe(288);
    });

    it('should handle single view correctly', () => {
      const containerWidth = 400;
      const containerHeight = 600;
      const padding = 8;

      const result = GridLayoutService.calculateWebViewDimensions(1, containerWidth, containerHeight, padding);
      
      // Expected: (400 - 8*2) / 1 = 384, (600 - 8*2) / 1 = 584
      expect(result.width).toBe(384);
      expect(result.height).toBe(584);
    });
  });

  describe('getGridLayoutInfo', () => {
    it('should return complete grid layout information', () => {
      const result = GridLayoutService.getGridLayoutInfo(4);
      
      expect(result.dimensions).toEqual({ rows: 2, cols: 2 });
      expect(result.totalCells).toBe(4);
      expect(result.aspectRatio).toBe(1); // 2/2 = 1
    });

    it('should calculate aspect ratio correctly for different grids', () => {
      const result6Views = GridLayoutService.getGridLayoutInfo(6);
      expect(result6Views.aspectRatio).toBe(1.5); // 3/2 = 1.5

      const result10Views = GridLayoutService.getGridLayoutInfo(10);
      expect(result10Views.aspectRatio).toBeCloseTo(1.33); // 4/3 ≈ 1.33

      const result20Views = GridLayoutService.getGridLayoutInfo(20);
      expect(result20Views.aspectRatio).toBe(1.25); // 5/4 = 1.25
    });

    it('should include performance recommendations in grid layout info', () => {
      const result = GridLayoutService.getGridLayoutInfo(16);
      
      expect(result.performanceRecommendations).toBeDefined();
      expect(result.performanceRecommendations.enableLazyLoading).toBe(true);
      expect(result.performanceRecommendations.maxActiveViews).toBeLessThanOrEqual(16);
      expect(result.performanceRecommendations.memoryWarningThreshold).toBeLessThanOrEqual(80);
      expect(result.performanceRecommendations.recommendedSpacing).toBeGreaterThan(0);
    });
  });

  describe('calculateResponsiveSpacing', () => {
    it('should return appropriate spacing for different view counts', () => {
      expect(GridLayoutService.calculateResponsiveSpacing(1, 400)).toBe(8);
      expect(GridLayoutService.calculateResponsiveSpacing(4, 400)).toBe(8);
      expect(GridLayoutService.calculateResponsiveSpacing(9, 400)).toBe(6);
      expect(GridLayoutService.calculateResponsiveSpacing(16, 400)).toBe(4);
      expect(GridLayoutService.calculateResponsiveSpacing(20, 400)).toBe(2);
    });
  });

  describe('shouldEnableLazyLoading', () => {
    it('should recommend lazy loading for higher view counts', () => {
      expect(GridLayoutService.shouldEnableLazyLoading(4)).toBe(false);
      expect(GridLayoutService.shouldEnableLazyLoading(6)).toBe(false);
      expect(GridLayoutService.shouldEnableLazyLoading(7)).toBe(true);
      expect(GridLayoutService.shouldEnableLazyLoading(20)).toBe(true);
    });
  });

  describe('calculateViewportBuffer', () => {
    it('should return appropriate buffer sizes for different view counts', () => {
      expect(GridLayoutService.calculateViewportBuffer(4)).toBe(1);
      expect(GridLayoutService.calculateViewportBuffer(9)).toBe(1);
      expect(GridLayoutService.calculateViewportBuffer(16)).toBe(1.5);
      expect(GridLayoutService.calculateViewportBuffer(20)).toBe(2);
    });
  });

  describe('getPerformanceRecommendations', () => {
    it('should provide appropriate performance settings for different view counts', () => {
      const lowCountRecs = GridLayoutService.getPerformanceRecommendations(4);
      expect(lowCountRecs.enableLazyLoading).toBe(false);
      expect(lowCountRecs.maxActiveViews).toBe(4);
      expect(lowCountRecs.memoryWarningThreshold).toBe(80);
      expect(lowCountRecs.recommendedSpacing).toBe(8);

      const highCountRecs = GridLayoutService.getPerformanceRecommendations(20);
      expect(highCountRecs.enableLazyLoading).toBe(true);
      expect(highCountRecs.maxActiveViews).toBeLessThan(20);
      expect(highCountRecs.memoryWarningThreshold).toBe(70);
      expect(highCountRecs.recommendedSpacing).toBe(2);
    });
  });
});