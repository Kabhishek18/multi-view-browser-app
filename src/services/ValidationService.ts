import { APP_CONSTANTS } from '../utils/constants';

export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

export class ValidationService {
  /**
   * Validate URL format with comprehensive checking
   */
  static validateURL(url: string): ValidationResult {
    // Check if URL is empty
    if (!url || url.trim().length === 0) {
      return {
        isValid: false,
        error: 'URL is required'
      };
    }

    const trimmedUrl = url.trim();

    // Check URL length
    if (trimmedUrl.length > APP_CONSTANTS.VALIDATION.MAX_URL_LENGTH) {
      return {
        isValid: false,
        error: `URL is too long (maximum ${APP_CONSTANTS.VALIDATION.MAX_URL_LENGTH} characters)`
      };
    }

    // Normalize URL by adding protocol if missing
    const normalizedUrl = this.normalizeUrl(trimmedUrl);

    // Check URL format using regex (now with normalized URL)
    if (!APP_CONSTANTS.VALIDATION.URL_REGEX.test(normalizedUrl)) {
      // More flexible validation - check if it looks like a domain
      const domainPattern = /^[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?)*$/;
      
      if (domainPattern.test(trimmedUrl)) {
        // It's a valid domain, just missing protocol
        return { isValid: true };
      }
      
      return {
        isValid: false,
        error: 'Please enter a valid URL or domain name (e.g., google.com or https://google.com)'
      };
    }

    // Additional security checks
    if (this.containsMaliciousPatterns(normalizedUrl)) {
      return {
        isValid: false,
        error: 'URL contains invalid characters or patterns'
      };
    }

    return { isValid: true };
  }

  /**
   * Normalize URL by adding protocol if missing
   */
  static normalizeUrl(url: string): string {
    if (!url) return '';
    
    const trimmedUrl = url.trim();
    
    // If URL doesn't start with http:// or https://, add https://
    if (!trimmedUrl.match(/^https?:\/\//)) {
      return `https://${trimmedUrl}`;
    }
    
    return trimmedUrl;
  }

  /**
   * Validate proxy server address format
   */
  static validateProxy(proxy: string): ValidationResult {
    // Empty proxy is valid (no proxy configuration)
    if (!proxy || proxy.trim().length === 0) {
      return { isValid: true };
    }

    const trimmedProxy = proxy.trim();

    // Check proxy length
    if (trimmedProxy.length > APP_CONSTANTS.VALIDATION.MAX_PROXY_LENGTH) {
      return {
        isValid: false,
        error: `Proxy address is too long (maximum ${APP_CONSTANTS.VALIDATION.MAX_PROXY_LENGTH} characters)`
      };
    }

    // Check proxy format using regex
    if (!APP_CONSTANTS.VALIDATION.PROXY_REGEX.test(trimmedProxy)) {
      return {
        isValid: false,
        error: 'Please enter a valid proxy address (e.g., http://proxy.example.com:8080)'
      };
    }

    // Additional proxy-specific validations
    if (this.isLocalhost(trimmedProxy)) {
      return {
        isValid: false,
        error: 'Localhost proxies are not supported in mobile environments'
      };
    }

    return { isValid: true };
  }

  /**
   * Validate view count is within acceptable range
   */
  static validateViewCount(count: number): ValidationResult {
    if (!Number.isInteger(count)) {
      return {
        isValid: false,
        error: 'View count must be a whole number'
      };
    }

    if (count < APP_CONSTANTS.MIN_VIEW_COUNT) {
      return {
        isValid: false,
        error: `View count must be at least ${APP_CONSTANTS.MIN_VIEW_COUNT}`
      };
    }

    if (count > APP_CONSTANTS.MAX_VIEW_COUNT) {
      return {
        isValid: false,
        error: `View count cannot exceed ${APP_CONSTANTS.MAX_VIEW_COUNT}`
      };
    }

    return { isValid: true };
  }

  /**
   * Validate multiple proxy configurations at once
   */
  static validateProxyConfigs(proxyConfigs: string[]): ValidationResult[] {
    return proxyConfigs.map(proxy => this.validateProxy(proxy));
  }

  /**
   * Get user-friendly error message for validation type
   */
  static getValidationErrorMessage(type: 'url' | 'proxy' | 'viewCount', value: any): string {
    switch (type) {
      case 'url':
        const urlResult = this.validateURL(value);
        return urlResult.error || '';
      
      case 'proxy':
        const proxyResult = this.validateProxy(value);
        return proxyResult.error || '';
      
      case 'viewCount':
        const viewCountResult = this.validateViewCount(value);
        return viewCountResult.error || '';
      
      default:
        return 'Invalid validation type';
    }
  }

  /**
   * Check if URL contains potentially malicious patterns
   */
  private static containsMaliciousPatterns(url: string): boolean {
    const maliciousPatterns = [
      /javascript:/i,
      /data:/i,
      /vbscript:/i,
      /file:/i,
      /<script/i,
      /onload=/i,
      /onerror=/i
    ];

    return maliciousPatterns.some(pattern => pattern.test(url));
  }

  /**
   * Check if proxy address is localhost
   */
  private static isLocalhost(proxy: string): boolean {
    const localhostPatterns = [
      /localhost/i,
      /127\.0\.0\.1/,
      /0\.0\.0\.0/,
      /::1/
    ];

    return localhostPatterns.some(pattern => pattern.test(proxy));
  }
}

// Utility functions for grid layout calculations
export class GridLayoutService {
  /**
   * Calculate optimal grid dimensions based on view count (supports up to 20 views)
   */
  static calculateGridDimensions(viewCount: number): { rows: number; cols: number } {
    // Validate view count first
    const validation = ValidationService.validateViewCount(viewCount);
    if (!validation.isValid) {
      throw new Error(validation.error);
    }

    // Extended grid layout logic based on design specifications for up to 20 views
    if (viewCount === 1) return { rows: 1, cols: 1 };
    if (viewCount === 2) return { rows: 1, cols: 2 };
    if (viewCount <= 4) return { rows: 2, cols: 2 };
    if (viewCount <= 6) return { rows: 2, cols: 3 };
    if (viewCount <= 9) return { rows: 3, cols: 3 };
    if (viewCount <= 12) return { rows: 3, cols: 4 };
    if (viewCount <= 16) return { rows: 4, cols: 4 };
    return { rows: 4, cols: 5 }; // For 17-20 views (4x5 layout)
  }

  /**
   * Calculate responsive spacing based on view count for performance optimization
   */
  static calculateResponsiveSpacing(viewCount: number, containerWidth: number): number {
    // Reduce spacing for higher view counts to maximize WebView size
    if (viewCount <= 4) return 8; // Standard spacing
    if (viewCount <= 9) return 6; // Slightly reduced spacing
    if (viewCount <= 16) return 4; // More compact spacing
    return 2; // Minimal spacing for 17-20 views
  }

  /**
   * Calculate individual WebView dimensions for responsive layout with performance optimizations
   */
  static calculateWebViewDimensions(
    viewCount: number,
    containerWidth: number,
    containerHeight: number,
    padding?: number
  ): { width: number; height: number } {
    const { rows, cols } = this.calculateGridDimensions(viewCount);
    
    // Use responsive spacing if padding not explicitly provided
    const responsivePadding = padding ?? this.calculateResponsiveSpacing(viewCount, containerWidth);
    
    const availableWidth = containerWidth - (responsivePadding * (cols + 1));
    const availableHeight = containerHeight - (responsivePadding * (rows + 1));
    
    const width = availableWidth / cols;
    const height = availableHeight / rows;
    
    return { 
      width: Math.floor(Math.max(width, 50)), // Minimum width of 50px
      height: Math.floor(Math.max(height, 50)) // Minimum height of 50px
    };
  }

  /**
   * Determine if lazy loading should be enabled based on view count and performance
   */
  static shouldEnableLazyLoading(viewCount: number): boolean {
    // Enable lazy loading for more than 6 views to optimize performance
    return viewCount > 6;
  }

  /**
   * Calculate viewport buffer for lazy loading optimization
   */
  static calculateViewportBuffer(viewCount: number): number {
    // Larger buffer for higher view counts to ensure smooth scrolling
    if (viewCount <= 9) return 1; // 1 row buffer
    if (viewCount <= 16) return 1.5; // 1.5 row buffer
    return 2; // 2 row buffer for 17-20 views
  }

  /**
   * Get performance recommendations based on view count
   */
  static getPerformanceRecommendations(viewCount: number): {
    enableLazyLoading: boolean;
    maxActiveViews: number;
    memoryWarningThreshold: number;
    recommendedSpacing: number;
  } {
    return {
      enableLazyLoading: this.shouldEnableLazyLoading(viewCount),
      maxActiveViews: Math.min(viewCount, viewCount <= 10 ? viewCount : Math.ceil(viewCount * 0.6)),
      memoryWarningThreshold: viewCount <= 10 ? 80 : 70, // Lower threshold for higher view counts
      recommendedSpacing: viewCount <= 4 ? 8 : viewCount <= 9 ? 6 : viewCount <= 16 ? 4 : 2,
    };
  }

  /**
   * Get grid layout information for UI rendering with performance optimizations
   */
  static getGridLayoutInfo(viewCount: number): {
    dimensions: { rows: number; cols: number };
    totalCells: number;
    aspectRatio: number;
    performanceRecommendations: {
      enableLazyLoading: boolean;
      maxActiveViews: number;
      memoryWarningThreshold: number;
      recommendedSpacing: number;
    };
  } {
    const dimensions = this.calculateGridDimensions(viewCount);
    const totalCells = dimensions.rows * dimensions.cols;
    const aspectRatio = dimensions.cols / dimensions.rows;
    const performanceRecommendations = this.getPerformanceRecommendations(viewCount);

    return {
      dimensions,
      totalCells,
      aspectRatio,
      performanceRecommendations
    };
  }
}