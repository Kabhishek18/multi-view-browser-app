import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationStateService } from '../NavigationStateService';
import { TabName } from '../../utils/types';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}));

describe('NavigationStateService', () => {
  let service: NavigationStateService;
  const mockAsyncStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;

  beforeEach(() => {
    service = new NavigationStateService();
    jest.clearAllMocks();
  });

  afterEach(() => {
    service.destroy();
  });

  describe('initialization', () => {
    it('should initialize with default state', () => {
      const state = service.getNavigationState();
      
      expect(state.activeTab).toBe('Home');
      expect(state.tabHistory).toEqual(['Home']);
      expect(state.lastActiveTime.Home).toBeGreaterThan(0);
      expect(state.tabStates).toEqual({});
    });
  });

  describe('updateActiveTab', () => {
    it('should update active tab and tab history', () => {
      service.updateActiveTab('History');
      
      const state = service.getNavigationState();
      expect(state.activeTab).toBe('History');
      expect(state.tabHistory).toEqual(['History', 'Home']);
      expect(state.lastActiveTime.History).toBeGreaterThan(0);
    });

    it('should not duplicate tabs in history', () => {
      service.updateActiveTab('History');
      service.updateActiveTab('Performance');
      service.updateActiveTab('History');
      
      const state = service.getNavigationState();
      expect(state.tabHistory).toEqual(['History', 'Performance', 'Home']);
    });

    it('should limit tab history to 10 items', () => {
      const tabs: TabName[] = ['History', 'Performance', 'Settings'];
      
      // Switch tabs more than 10 times
      for (let i = 0; i < 15; i++) {
        service.updateActiveTab(tabs[i % tabs.length]);
      }
      
      const state = service.getNavigationState();
      expect(state.tabHistory.length).toBeLessThanOrEqual(10);
    });
  });

  describe('tab badges', () => {
    it('should return default badge for Home tab', () => {
      const badge = service.getTabBadge('Home');
      expect(badge.show).toBe(false);
    });

    it('should return info badge for History tab', () => {
      const badge = service.getTabBadge('History');
      expect(badge.type).toBe('info');
      expect(badge.color).toBe('#03DAC6');
    });

    it('should return warning badge for Performance tab', () => {
      const badge = service.getTabBadge('Performance');
      expect(badge.type).toBe('warning');
      expect(badge.color).toBe('#FF9800');
    });

    it('should return info badge for Settings tab', () => {
      const badge = service.getTabBadge('Settings');
      expect(badge.type).toBe('info');
      expect(badge.color).toBe('#BB86FC');
    });
  });

  describe('tab state management', () => {
    it('should update tab-specific state', () => {
      const historyState = {
        searchQuery: 'test',
        filterOptions: { dateRange: 'week' },
        scrollPosition: 100,
      };
      
      service.updateTabState('History', historyState);
      
      const tabState = service.getTabState('History');
      expect(tabState).toEqual(historyState);
    });

    it('should merge tab state updates', () => {
      service.updateTabState('History', { searchQuery: 'test' });
      service.updateTabState('History', { scrollPosition: 100 });
      
      const tabState = service.getTabState('History');
      expect(tabState).toEqual({
        searchQuery: 'test',
        scrollPosition: 100,
      });
    });

    it('should return empty object for non-existent tab state', () => {
      const tabState = service.getTabState('Performance');
      expect(tabState).toEqual({});
    });
  });

  describe('persistence', () => {
    it('should save navigation state to AsyncStorage', async () => {
      service.updateActiveTab('History');
      
      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(
        'navigationState',
        expect.stringContaining('"activeTab":"History"')
      );
    });

    it('should load navigation state from AsyncStorage', async () => {
      const savedState = {
        activeTab: 'Performance',
        tabHistory: ['Performance', 'History'],
        lastActiveTime: {
          Home: 1000,
          History: 2000,
          Performance: 3000,
          Settings: 0,
        },
        tabStates: {
          History: { searchQuery: 'test' },
        },
      };

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(savedState));
      
      await service.loadNavigationState();
      
      const state = service.getNavigationState();
      expect(state.activeTab).toBe('Performance');
      expect(state.tabHistory).toEqual(['Performance', 'History']);
      expect(state.tabStates.History).toEqual({ searchQuery: 'test' });
    });

    it('should handle AsyncStorage errors gracefully', async () => {
      mockAsyncStorage.getItem.mockRejectedValue(new Error('Storage error'));
      
      await expect(service.loadNavigationState()).resolves.not.toThrow();
      
      // Should maintain default state
      const state = service.getNavigationState();
      expect(state.activeTab).toBe('Home');
    });
  });

  describe('listeners', () => {
    it('should notify listeners on state changes', () => {
      const listener = jest.fn();
      const unsubscribe = service.addListener(listener);
      
      service.updateActiveTab('History');
      
      expect(listener).toHaveBeenCalledWith(
        expect.objectContaining({
          activeTab: 'History',
        })
      );
      
      unsubscribe();
    });

    it('should handle listener errors gracefully', () => {
      const errorListener = jest.fn(() => {
        throw new Error('Listener error');
      });
      
      service.addListener(errorListener);
      
      expect(() => service.updateActiveTab('History')).not.toThrow();
    });

    it('should remove listeners when unsubscribed', () => {
      const listener = jest.fn();
      const unsubscribe = service.addListener(listener);
      
      unsubscribe();
      service.updateActiveTab('History');
      
      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe('resetTabState', () => {
    it('should reset to default state', () => {
      service.updateActiveTab('History');
      service.updateTabState('History', { searchQuery: 'test' });
      
      service.resetTabState();
      
      const state = service.getNavigationState();
      expect(state.activeTab).toBe('Home');
      expect(state.tabHistory).toEqual(['Home']);
      expect(state.tabStates).toEqual({});
    });
  });
});