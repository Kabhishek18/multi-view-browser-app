import { ValidationService, GridLayoutService } from '../services/ValidationService';

/**
 * Calculate grid dimensions based on view count
 * @deprecated Use GridLayoutService.calculateGridDimensions instead
 */
export const calculateGridDimensions = (viewCount: number): {rows: number; cols: number} => {
  return GridLayoutService.calculateGridDimensions(viewCount);
};

/**
 * Validate URL format
 * @deprecated Use ValidationService.validateURL instead
 */
export const isValidURL = (url: string): boolean => {
  const result = ValidationService.validateURL(url);
  return result.isValid;
};

/**
 * Validate proxy server address format
 * @deprecated Use ValidationService.validateProxy instead
 */
export const isValidProxy = (proxy: string): boolean => {
  const result = ValidationService.validateProxy(proxy);
  return result.isValid;
};

/**
 * Generate error message for validation failures
 * @deprecated Use ValidationService.getValidationErrorMessage instead
 */
export const getValidationError = (type: 'url' | 'proxy', value: string): string => {
  return ValidationService.getValidationErrorMessage(type, value);
};

/**
 * Debounce function for input handling
 */
export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
};

/**
 * Generate unique ID for WebView instances
 */
export const generateWebViewId = (index: number): string => {
  return `webview_${index}_${Date.now()}`;
};