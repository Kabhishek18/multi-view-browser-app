import {
  calculateGridDimensions,
  isValidURL,
  isValidProxy,
  getValidationError,
  debounce,
  generateWebViewId,
} from '../helpers';

// Mock the ValidationService and GridLayoutService
jest.mock('../../services/ValidationService', () => ({
  ValidationService: {
    validateURL: jest.fn(),
    validateProxy: jest.fn(),
    getValidationErrorMessage: jest.fn(),
  },
  GridLayoutService: {
    calculateGridDimensions: jest.fn(),
  },
}));

import { ValidationService, GridLayoutService } from '../../services/ValidationService';

const mockValidationService = ValidationService as jest.Mocked<typeof ValidationService>;
const mockGridLayoutService = GridLayoutService as jest.Mocked<typeof GridLayoutService>;

describe('helpers', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('calculateGridDimensions (deprecated)', () => {
    it('should delegate to GridLayoutService', () => {
      const expectedResult = { rows: 2, cols: 2 };
      mockGridLayoutService.calculateGridDimensions.mockReturnValue(expectedResult);

      const result = calculateGridDimensions(4);

      expect(mockGridLayoutService.calculateGridDimensions).toHaveBeenCalledWith(4);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('isValidURL (deprecated)', () => {
    it('should return true for valid URLs', () => {
      mockValidationService.validateURL.mockReturnValue({ isValid: true });

      const result = isValidURL('https://example.com');

      expect(mockValidationService.validateURL).toHaveBeenCalledWith('https://example.com');
      expect(result).toBe(true);
    });

    it('should return false for invalid URLs', () => {
      mockValidationService.validateURL.mockReturnValue({ 
        isValid: false, 
        error: 'Invalid URL' 
      });

      const result = isValidURL('invalid-url');

      expect(mockValidationService.validateURL).toHaveBeenCalledWith('invalid-url');
      expect(result).toBe(false);
    });
  });

  describe('isValidProxy (deprecated)', () => {
    it('should return true for valid proxy addresses', () => {
      mockValidationService.validateProxy.mockReturnValue({ isValid: true });

      const result = isValidProxy('http://proxy.example.com:8080');

      expect(mockValidationService.validateProxy).toHaveBeenCalledWith('http://proxy.example.com:8080');
      expect(result).toBe(true);
    });

    it('should return false for invalid proxy addresses', () => {
      mockValidationService.validateProxy.mockReturnValue({ 
        isValid: false, 
        error: 'Invalid proxy' 
      });

      const result = isValidProxy('invalid-proxy');

      expect(mockValidationService.validateProxy).toHaveBeenCalledWith('invalid-proxy');
      expect(result).toBe(false);
    });
  });

  describe('getValidationError (deprecated)', () => {
    it('should return error message for URL validation', () => {
      const errorMessage = 'URL is required';
      mockValidationService.getValidationErrorMessage.mockReturnValue(errorMessage);

      const result = getValidationError('url', '');

      expect(mockValidationService.getValidationErrorMessage).toHaveBeenCalledWith('url', '');
      expect(result).toBe(errorMessage);
    });

    it('should return error message for proxy validation', () => {
      const errorMessage = 'Invalid proxy format';
      mockValidationService.getValidationErrorMessage.mockReturnValue(errorMessage);

      const result = getValidationError('proxy', 'invalid-proxy');

      expect(mockValidationService.getValidationErrorMessage).toHaveBeenCalledWith('proxy', 'invalid-proxy');
      expect(result).toBe(errorMessage);
    });
  });

  describe('debounce', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should delay function execution', () => {
      const mockFn = jest.fn();
      const debouncedFn = debounce(mockFn, 100);

      debouncedFn('test');
      expect(mockFn).not.toHaveBeenCalled();

      jest.advanceTimersByTime(100);
      expect(mockFn).toHaveBeenCalledWith('test');
    });

    it('should cancel previous calls when called multiple times', () => {
      const mockFn = jest.fn();
      const debouncedFn = debounce(mockFn, 100);

      debouncedFn('first');
      debouncedFn('second');
      debouncedFn('third');

      jest.advanceTimersByTime(100);
      
      expect(mockFn).toHaveBeenCalledTimes(1);
      expect(mockFn).toHaveBeenCalledWith('third');
    });

    it('should handle multiple arguments', () => {
      const mockFn = jest.fn();
      const debouncedFn = debounce(mockFn, 50);

      debouncedFn('arg1', 'arg2', 123);
      jest.advanceTimersByTime(50);

      expect(mockFn).toHaveBeenCalledWith('arg1', 'arg2', 123);
    });

    it('should work with different wait times', () => {
      const mockFn = jest.fn();
      const debouncedFn = debounce(mockFn, 200);

      debouncedFn('test');
      jest.advanceTimersByTime(100);
      expect(mockFn).not.toHaveBeenCalled();

      jest.advanceTimersByTime(100);
      expect(mockFn).toHaveBeenCalledWith('test');
    });
  });

  describe('generateWebViewId', () => {
    it('should generate unique IDs for different indices', () => {
      const id1 = generateWebViewId(0);
      const id2 = generateWebViewId(1);

      expect(id1).toMatch(/^webview_0_\d+$/);
      expect(id2).toMatch(/^webview_1_\d+$/);
      expect(id1).not.toBe(id2);
    });

    it('should include timestamp for uniqueness', () => {
      const originalNow = Date.now;
      Date.now = jest.fn(() => 1234567890);

      const id = generateWebViewId(5);

      expect(id).toBe('webview_5_1234567890');

      Date.now = originalNow;
    });

    it('should handle large indices', () => {
      const id = generateWebViewId(999);

      expect(id).toMatch(/^webview_999_\d+$/);
    });

    it('should generate different IDs when called multiple times', () => {
      const id1 = generateWebViewId(0);
      // Small delay to ensure different timestamps
      const id2 = generateWebViewId(0);

      expect(id1).not.toBe(id2);
    });
  });
});