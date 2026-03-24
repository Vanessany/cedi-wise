import { useState, useEffect } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { addToQueue, getQueueCount, processQueue } from '../services/offlineQueue';
import Toast from 'react-native-toast-message';

interface ExecuteProps {
  operation: 'insert' | 'update' | 'upsert' | 'delete';
  table: string;
  data: any;
  onlineAction: () => Promise<any>;
  offlineAction?: () => void;
}

export const useOfflineAware = () => {
  const [isOnline, setIsOnline] = useState<boolean | null>(true);
  const [queueCount, setQueueCount] = useState(0);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      setIsOnline(state.isConnected);
      updateQueueCount();
    });

    updateQueueCount();
    return () => unsubscribe();
  }, []);

  const updateQueueCount = async () => {
    const count = await getQueueCount();
    setQueueCount(count);
  };

  const execute = async ({ operation, table, data, onlineAction, offlineAction }: ExecuteProps) => {
    const state = await NetInfo.fetch();
    
    if (state.isConnected) {
      try {
        const result = await onlineAction();
        return { success: true, result };
      } catch (error) {
        console.error(`[useOfflineAware] Online operation failed:`, error);
        // Fallback to offline if primary fails? Maybe not always.
        return { success: false, error };
      }
    } else {
      // Offline mode
      if (offlineAction) {
        offlineAction();
      }

      await addToQueue({
        operation,
        table,
        data,
        maxRetries: 5
      });

      Toast.show({
        type: 'info',
        text1: '📱 Saved Offline',
        text2: 'Will sync automatically when you connect.',
        position: 'top'
      });

      updateQueueCount();
      return { success: true, queued: true };
    }
  };

  const syncNow = async () => {
    const result = await processQueue();
    updateQueueCount();
    return result;
  };

  return {
    isOnline,
    queueCount,
    execute,
    syncNow
  };
};
