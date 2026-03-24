import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { supabase } from './supabase';
import { AppState } from 'react-native';

export interface QueueItem {
  id: string;
  operation: 'insert' | 'update' | 'upsert' | 'delete';
  table: string;
  data: any;
  createdAt: string;
  retryCount: number;
  maxRetries: number;
}

const QUEUE_KEY = 'offline_queue';
const DEAD_LETTER_KEY = 'dead_letter_queue';

export const addToQueue = async (item: Omit<QueueItem, 'id' | 'createdAt' | 'retryCount'>): Promise<void> => {
  const queue = await getQueue();
  const newItem: QueueItem = {
    ...item,
    id: Math.random().toString(36).substr(2, 9), // Simple UUID-like
    createdAt: new Date().toISOString(),
    retryCount: 0,
    maxRetries: item.maxRetries || 5,
  };
  
  queue.push(newItem);
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
};

export const getQueue = async (): Promise<QueueItem[]> => {
  const data = await AsyncStorage.getItem(QUEUE_KEY);
  if (!data) return [];
  const queue: QueueItem[] = JSON.parse(data);
  return queue.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
};

export const processQueue = async (): Promise<{ success: number, failed: number }> => {
  const state = await NetInfo.fetch();
  if (!state.isConnected) return { success: 0, failed: 0 };

  const queue = await getQueue();
  if (queue.length === 0) return { success: 0, failed: 0 };

  let success = 0;
  let failed = 0;
  const newQueue: QueueItem[] = [];

  for (const item of queue) {
    try {
      let result;
      const { operation, table, data } = item;

      if (operation === 'insert') {
        result = await supabase.from(table).insert(data);
      } else if (operation === 'update') {
        // Assume data has id for updates
        result = await supabase.from(table).update(data).eq('id', data.id);
      } else if (operation === 'upsert') {
        result = await supabase.from(table).upsert(data);
      } else if (operation === 'delete') {
        result = await supabase.from(table).delete().eq('id', data.id);
      }

      if (result?.error) {
        throw result.error;
      }

      success++;
    } catch (error: any) {
      console.warn(`[OfflineQueue] Error processing ${item.table}:`, error);
      
      // If it's a network error, stop processing and keep the rest in queue
      if (error.message?.includes('network') || error.message?.includes('fetch')) {
        newQueue.push(...queue.slice(success + failed));
        break;
      }

      item.retryCount++;
      if (item.retryCount >= item.maxRetries) {
        // Move to dead letter queue
        const deadLetter = await getDeadLetterQueue();
        deadLetter.push(item);
        await AsyncStorage.setItem(DEAD_LETTER_KEY, JSON.stringify(deadLetter));
        failed++;
      } else {
        newQueue.push(item);
        failed++;
      }
    }
  }

  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(newQueue));
  return { success, failed };
};

export const getQueueCount = async (): Promise<number> => {
  const queue = await getQueue();
  return queue.length;
};

export const clearQueue = async (): Promise<void> => {
  await AsyncStorage.removeItem(QUEUE_KEY);
};

export const getDeadLetterQueue = async (): Promise<QueueItem[]> => {
  const data = await AsyncStorage.getItem(DEAD_LETTER_KEY);
  return data ? JSON.parse(data) : [];
};

// Auto-sync listeners
NetInfo.addEventListener(state => {
  if (state.isConnected) {
    processQueue();
  }
});

AppState.addEventListener('change', nextAppState => {
  if (nextAppState === 'active') {
    processQueue();
  }
});

// Periodic sync every 5 minutes
setInterval(processQueue, 1000 * 60 * 5);
