import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationState, TabName, TabBadgeConfig } from '../utils/types';

const NAVIGATION_STATE_KEY = 'navigationState';

export class NavigationStateService {
  private state: NavigationState;
  private listeners: Set<(state: NavigationState) => void> = new Set();
  private historyService: any = null; // Will be injected
  private performanceService: any = null; // Will be injected

  constructor() {
    this.state = {
      activeTab: 'Home',
      tabHistory: ['Home'],
      lastActiveTime: {
        Home: Date.now(),
        History: 0,
        Performance: 0,
        Settings: 0,
      },
      tabStates: {
        Home: {},
        History: {},
        Performance: {},
        Settings: {},
      },
    };
  }

  /**
   * Load navigation state from AsyncStorage
   */
  async loadNavigationState(): Promise<void> {
    try {
      const saved = await AsyncStorage.getItem(NAVIGATION_STATE_KEY);
      if (saved) {
        const parsedState = JSON.parse(saved);
        this.state = {
          ...this.state,
          ...parsedState,
          // Ensure required fields exist
          activeTab: parsedState.activeTab || 'Home',
          tabHistory: parsedState.tabHistory || ['Home'],
          lastActiveTime: {
            Home: 0,
            History: 0,
            Performance: 0,
            Settings: 0,
            ...parsedState.lastActiveTime,
          },
          tabStates: parsedState.tabStates || {},
        };
        this.notifyListeners();
      }
    } catch (error) {
      console.warn('Failed to load navigation state:', error);
      // Continue with default state
    }
  }

  /**
   * Save navigation state to AsyncStorage
   */
  async saveNavigationState(): Promise<void> {
    try {
      await AsyncStorage.setItem(NAVIGATION_STATE_KEY, JSON.stringify(this.state));
    } catch (error) {
      console.warn('Failed to save navigation state:', error);
    }
  }

  /**
   * Update the active tab and manage tab history
   */
  updateActiveTab(tab: TabName): void {
    if (this.state.activeTab === tab) {
      return; // No change needed
    }

    this.state.activeTab = tab;
    this.state.lastActiveTime[tab] = Date.now();
    
    // Update tab history - move current tab to front, remove duplicates, limit to 10
    this.state.tabHistory = [
      tab,
      ...this.state.tabHistory.filter(t => t !== tab)
    ].slice(0, 10);

    this.saveNavigationState();
    this.notifyListeners();
  }

  /**
   * Get the current navigation state
   */
  getNavigationState(): NavigationState {
    return { ...this.state };
  }

  /**
   * Get badge configuration for a specific tab
   */
  getTabBadge(tab: TabName): TabBadgeConfig {
    switch (tab) {
      case 'History':
        return this.getHistoryBadge();
      case 'Performance':
        return this.getPerformanceBadge();
      case 'Settings':
        return this.getSettingsBadge();
      default:
        return { show: false, type: 'info', color: '#03DAC6' };
    }
  }

  /**
   * Get History tab badge based on history count
   */
  private getHistoryBadge(): TabBadgeConfig {
    // This will be updated when HistoryService is integrated
    const historyCount = this.getHistoryCount();
    return {
      show: historyCount > 0,
      count: historyCount > 99 ? undefined : historyCount, // Show count up to 99
      type: 'info',
      color: '#03DAC6'
    };
  }

  /**
   * Get Performance tab badge based on performance warnings
   */
  private getPerformanceBadge(): TabBadgeConfig {
    const hasWarnings = this.hasPerformanceWarnings();
    return {
      show: hasWarnings,
      type: 'warning',
      color: '#FF9800'
    };
  }

  /**
   * Get Settings tab badge based on configuration changes
   */
  private getSettingsBadge(): TabBadgeConfig {
    const needsAttention = this.settingsNeedAttention();
    return {
      show: needsAttention,
      type: 'info',
      color: '#BB86FC'
    };
  }

  /**
   * Update tab-specific state
   */
  updateTabState(tab: TabName, state: any): void {
    if (!this.state.tabStates[tab]) {
      this.state.tabStates[tab] = {};
    }
    
    this.state.tabStates[tab] = {
      ...this.state.tabStates[tab],
      ...state,
    };

    this.saveNavigationState();
    this.notifyListeners();
  }

  /**
   * Get tab-specific state
   */
  getTabState(tab: TabName): any {
    return this.state.tabStates[tab] || {};
  }

  /**
   * Reset navigation state to defaults
   */
  resetTabState(): void {
    this.state = {
      activeTab: 'Home',
      tabHistory: ['Home'],
      lastActiveTime: {
        Home: Date.now(),
        History: 0,
        Performance: 0,
        Settings: 0,
      },
      tabStates: {
        Home: {},
        History: {},
        Performance: {},
        Settings: {},
      },
    };

    this.saveNavigationState();
    this.notifyListeners();
  }

  /**
   * Add a listener for navigation state changes
   */
  addListener(listener: (state: NavigationState) => void): () => void {
    this.listeners.add(listener);
    
    // Return unsubscribe function
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Notify all listeners of state changes
   */
  private notifyListeners(): void {
    this.listeners.forEach(listener => {
      try {
        listener(this.state);
      } catch (error) {
        console.warn('Navigation state listener error:', error);
      }
    });
  }

  /**
   * Set the history service reference for badge calculations
   */
  setHistoryService(historyService: any): void {
    this.historyService = historyService;
  }

  /**
   * Set the performance service reference for badge calculations
   */
  setPerformanceService(performanceService: any): void {
    this.performanceService = performanceService;
  }

  /**
   * Get history count from HistoryService
   */
  private getHistoryCount(): number {
    if (this.historyService) {
      return this.historyService.getHistoryCount();
    }
    return 0;
  }

  /**
   * Check if there are performance warnings
   */
  private hasPerformanceWarnings(): boolean {
    if (this.performanceService) {
      const recommendations = this.performanceService.getRecommendations();
      return recommendations.some((rec: any) => rec.priority === 'high' || rec.priority === 'critical');
    }
    return false;
  }

  /**
   * Check if settings need attention (placeholder - will be updated when settings are enhanced)
   */
  private settingsNeedAttention(): boolean {
    // TODO: Implement logic for settings that need attention
    return false;
  }

  /**
   * Clean up resources
   */
  destroy(): void {
    this.listeners.clear();
  }
}

// Create singleton instance
export const navigationStateService = new NavigationStateService();