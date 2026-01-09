import React, { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// Component to suppress React 19 useInsertionEffect warnings
const SafeAreaWrapper = ({ children }) => {
  useEffect(() => {
    // Temporarily suppress useInsertionEffect warnings for react-native-safe-area-context
    const originalConsoleWarn = console.warn;
    console.warn = (message, ...args) => {
      if (typeof message === 'string' && message.includes('useInsertionEffect must not schedule updates')) {
        // Suppress this specific warning
        return;
      }
      originalConsoleWarn(message, ...args);
    };

    return () => {
      // Restore original console.warn when component unmounts
      console.warn = originalConsoleWarn;
    };
  }, []);

  return <SafeAreaProvider>{children}</SafeAreaProvider>;
};

export default SafeAreaWrapper;
