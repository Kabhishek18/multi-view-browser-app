import React, { createContext, useContext, useState, ReactNode } from 'react';
import { View, StyleSheet } from 'react-native';
import Toast, { ToastProps } from '../components/Toast';

interface ToastItem extends ToastProps {
  id: string;
}

interface ToastContextType {
  showToast: (props: Omit<ToastProps, 'onHide'>) => void;
  showSuccess: (message: string, duration?: number) => void;
  showError: (message: string, duration?: number) => void;
  showWarning: (message: string, duration?: number) => void;
  showInfo: (message: string, duration?: number) => void;
  hideToast: (id: string) => void;
  hideAllToasts: () => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

interface ToastProviderProps {
  children: ReactNode;
}

export const ToastProvider: React.FC<ToastProviderProps> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const generateId = () => {
    return `toast_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  };

  const showToast = (props: Omit<ToastProps, 'onHide'>) => {
    const id = generateId();
    const newToast: ToastItem = {
      ...props,
      id,
    };

    setToasts(prev => {
      // Limit to maximum 3 toasts at once
      const updatedToasts = [...prev, newToast];
      if (updatedToasts.length > 3) {
        return updatedToasts.slice(-3);
      }
      return updatedToasts;
    });

    // Auto-remove toast after duration
    const duration = props.duration || 3000;
    setTimeout(() => {
      hideToast(id);
    }, duration + 300); // Add extra time for animation
  };

  const hideToast = (id: string) => {
    setToasts(prev => prev.filter(toast => toast.id !== id));
  };

  const hideAllToasts = () => {
    setToasts([]);
  };

  const showSuccess = (message: string, duration = 3000) => {
    showToast({ message, type: 'success', duration });
  };

  const showError = (message: string, duration = 4000) => {
    showToast({ message, type: 'error', duration });
  };

  const showWarning = (message: string, duration = 3500) => {
    showToast({ message, type: 'warning', duration });
  };

  const showInfo = (message: string, duration = 3000) => {
    showToast({ message, type: 'info', duration });
  };

  const contextValue: ToastContextType = {
    showToast,
    showSuccess,
    showError,
    showWarning,
    showInfo,
    hideToast,
    hideAllToasts,
  };

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      <View style={styles.toastContainer} pointerEvents="box-none">
        {toasts.map((toast, index) => (
          <Toast
            key={toast.id}
            {...toast}
            onHide={() => hideToast(toast.id)}
            position={toast.position || 'top'}
            style={{
              top: toast.position === 'bottom' 
                ? undefined 
                : 50 + (index * 70), // Stack toasts vertically
              bottom: toast.position === 'bottom' 
                ? 50 + (index * 70)
                : undefined,
            }}
          />
        ))}
      </View>
    </ToastContext.Provider>
  );
};

const styles = StyleSheet.create({
  toastContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
  },
});

export const useToast = (): ToastContextType => {
  const context = useContext(ToastContext);
  if (context === undefined) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};

export default ToastContext;