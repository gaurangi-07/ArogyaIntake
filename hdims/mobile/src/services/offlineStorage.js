import AsyncStorage from '@react-native-async-storage/async-storage';

const DRAFTS_KEY = '@hdims_offline_drafts';

export const offlineStorage = {
  // Save or update an offline draft report
  saveDraft: async (draftData) => {
    try {
      const existingStr = await AsyncStorage.getItem(DRAFTS_KEY);
      let drafts = existingStr ? JSON.parse(existingStr) : [];

      const draftId = draftData.offlineId || `offline_${Date.now()}`;
      const record = {
        ...draftData,
        offlineId: draftId,
        savedLocallyAt: new Date().toISOString(),
        syncStatus: 'PENDING_SYNC', // PENDING_SYNC, SYNCED
      };

      const existingIndex = drafts.findIndex((d) => d.offlineId === draftId);
      if (existingIndex >= 0) {
        drafts[existingIndex] = record;
      } else {
        drafts.unshift(record);
      }

      await AsyncStorage.setItem(DRAFTS_KEY, JSON.stringify(drafts));
      return record;
    } catch (e) {
      console.error('Error saving offline draft:', e);
      throw e;
    }
  },

  // Get all offline drafts
  getDrafts: async () => {
    try {
      const existingStr = await AsyncStorage.getItem(DRAFTS_KEY);
      return existingStr ? JSON.parse(existingStr) : [];
    } catch (e) {
      console.error('Error loading offline drafts:', e);
      return [];
    }
  },

  // Remove draft once successfully synced or submitted
  removeDraft: async (offlineId) => {
    try {
      const existingStr = await AsyncStorage.getItem(DRAFTS_KEY);
      if (!existingStr) return;
      let drafts = JSON.parse(existingStr);
      drafts = drafts.filter((d) => d.offlineId !== offlineId);
      await AsyncStorage.setItem(DRAFTS_KEY, JSON.stringify(drafts));
    } catch (e) {
      console.error('Error removing offline draft:', e);
    }
  },

  // Clear all drafts
  clearAll: async () => {
    try {
      await AsyncStorage.removeItem(DRAFTS_KEY);
    } catch (e) {
      console.error('Error clearing offline drafts:', e);
    }
  },
};
