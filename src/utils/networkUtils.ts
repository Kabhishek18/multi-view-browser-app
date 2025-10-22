import { APP_CONSTANTS } from './constants';

export interface NetworkStatus {
  isConnected: boolean;
  connectionType?: string;
  error?: string;
}

export class NetworkUtils {
  /**
   * Check if a URL is reachable (basic validation)
   */
  static async isUrlReachable(url: string): Promise<boolean> {
    try {
      // Basic URL validation first
      if (!url || url.trim().length === 0) {
        return false;
      }

      // Ensure URL has protocol
      const normalizedUrl = this.normalizeUrl(url);
      
      // For React Native, we can't easily ping URLs without making actual requests
      // This is a basic validation that checks URL format
      const urlPattern = /^https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)$/;
      return urlPattern.test(normalizedUrl);
    } catch (error) {
      console.warn('URL reachability check failed:', error);
      return false;
    }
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
   * Get user-friendly error message for common network errors
   */
  static getNetworkErrorMessage(error: string): string {
    const errorLower = error.toLowerCase();
    
    if (errorLower.includes('err_name_not_resolved')) {
      return 'Cannot find the website. Check the URL and your internet connection.';
    }
    
    if (errorLower.includes('err_internet_disconnected')) {
      return 'No internet connection. Please check your network settings.';
    }
    
    if (errorLower.includes('err_connection_timed_out')) {
      return 'Connection timed out. The website may be slow or unreachable.';
    }
    
    if (errorLower.includes('err_connection_refused')) {
      return 'Connection refused. The website may be down or blocking connections.';
    }
    
    if (errorLower.includes('err_ssl_protocol_error')) {
      return 'Security certificate error. The website may have SSL/TLS issues.';
    }
    
    if (errorLower.includes('err_network_changed')) {
      return 'Network connection changed. Please try again.';
    }
    
    if (errorLower.includes('err_address_unreachable')) {
      return 'Website address is unreachable. Check the URL or try again later.';
    }
    
    // Default message for unknown errors
    return 'Failed to load website. Please check your connection and try again.';
  }

  /**
   * Suggest fixes for common network issues
   */
  static getNetworkErrorSuggestions(error: string): string[] {
    const errorLower = error.toLowerCase();
    const suggestions: string[] = [];
    
    if (errorLower.includes('err_name_not_resolved')) {
      suggestions.push('Check if the website URL is correct');
      suggestions.push('Try using a different DNS server');
      suggestions.push('Check your internet connection');
    } else if (errorLower.includes('err_internet_disconnected')) {
      suggestions.push('Check your WiFi or mobile data connection');
      suggestions.push('Try switching between WiFi and mobile data');
      suggestions.push('Restart your network connection');
    } else if (errorLower.includes('err_connection_timed_out')) {
      suggestions.push('Try again in a few moments');
      suggestions.push('Check if the website is down');
      suggestions.push('Use a different network if available');
    } else {
      suggestions.push('Check your internet connection');
      suggestions.push('Try a different website to test connectivity');
      suggestions.push('Restart the app if the problem persists');
    }
    
    return suggestions;
  }

  /**
   * Check if URL needs protocol prefix
   */
  static needsProtocol(url: string): boolean {
    return !url.match(/^https?:\/\//);
  }

  /**
   * Validate if URL is safe to load
   */
  static isSafeUrl(url: string): boolean {
    const unsafeProtocols = ['javascript:', 'data:', 'file:', 'vbscript:'];
    const urlLower = url.toLowerCase();
    
    return !unsafeProtocols.some(protocol => urlLower.startsWith(protocol));
  }

  /**
   * Get popular website suggestions based on partial input
   */
  static getWebsiteSuggestions(input: string): Array<{name: string, url: string}> {
    const suggestions = [
      { name: 'Google', url: 'https://www.google.com' },
      { name: 'YouTube', url: 'https://www.youtube.com' },
      { name: 'GitHub', url: 'https://github.com' },
      { name: 'Stack Overflow', url: 'https://stackoverflow.com' },
      { name: 'Wikipedia', url: 'https://www.wikipedia.org' },
      { name: 'Reddit', url: 'https://www.reddit.com' },
      { name: 'Twitter', url: 'https://twitter.com' },
      { name: 'Facebook', url: 'https://www.facebook.com' },
    ];

    if (!input || input.trim().length === 0) {
      return suggestions.slice(0, 6); // Return top 6 suggestions
    }

    const inputLower = input.toLowerCase();
    return suggestions.filter(site => 
      site.name.toLowerCase().includes(inputLower) ||
      site.url.toLowerCase().includes(inputLower)
    );
  }
}