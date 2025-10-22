// Core context exports
export {
  AppProvider,
  useAppContext,
  useAppState,
  useURLManagement,
  useViewCountManagement,
  useProxyManagement,
  useSettingsManagement,
  useNavigationManagement,
  usePerformanceManagement,
  useAutoReloadManagement,
  useDisplayModeManagement,
  useHistoryManagement,
  usePrivacyManagement,
  useDebugManagement,
} from './AppContext';

// State helper functions
export {
  setWebViewLoading,
  setWebViewError,
  clearAllErrors,
  clearWebViewError,
  getActiveWebViewIndices,
  isAnyWebViewLoading,
  hasAnyWebViewErrors,
  getProxyConfigForIndex,
  validateViewCount,
  initializeLoadingStates,
  initializeErrorStates,
} from './StateHelpers';