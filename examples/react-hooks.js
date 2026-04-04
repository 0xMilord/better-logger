# React Hook Example

// hooks/useBetterLogger.js
import { better } from '@better-logger/core';

// Hook for logging component lifecycle
export function useComponentLogger(componentName) {
  return {
    mount: (data) => {
      better.log(`${componentName} mounted`, data);
    },
    unmount: (data) => {
      better.log(`${componentName} unmounting`, data);
    },
    update: (data) => {
      better.log(`${componentName} updated`, data);
    },
    error: (error, data) => {
      better.log.error(`${componentName} error: ${error.message}`, {
        ...data,
        stack: error.stack
      });
    }
  };
}

// Hook for logging async operations
export function useAsyncLogger(operationName) {
  return {
    run: async (fn, context) => {
      better.log(`Starting: ${operationName}`, context);
      try {
        const result = await fn();
        better.log(`Completed: ${operationName}`, { result });
        return result;
      } catch (error) {
        better.log.error(`Failed: ${operationName}`, {
          error: error.message,
          context
        });
        throw error;
      }
    }
  };
}

// Usage in a component:
// import { useComponentLogger, useAsyncLogger } from './hooks/useBetterLogger';
//
// function UserProfile({ userId }) {
//   const logger = useComponentLogger('UserProfile');
//   const asyncLogger = useAsyncLogger('fetch-user');
//
//   useEffect(() => {
//     logger.mount({ userId });
//     return () => logger.unmount({ userId });
//   }, [userId]);
//
//   const fetchUser = async () => {
//     return asyncLogger.run(
//       () => fetch(`/api/users/${userId}`).then(r => r.json()),
//       { userId }
//     );
//   };
//
//   // ...
// }
