import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS } from '../utils/theme';

export const OfflineBanner = ({ pendingCount = 0, onSyncPress, isSyncing = false }) => {
  if (pendingCount <= 0) return null;

  return (
    <View style={styles.container}>
      <View style={styles.infoRow}>
        <Ionicons name="cloud-offline" size={18} color="#92400E" style={{ marginRight: 8 }} />
        <Text style={styles.text}>
          <Text style={{ fontWeight: '700' }}>{pendingCount}</Text> report{pendingCount > 1 ? 's' : ''} saved offline
        </Text>
      </View>
      {onSyncPress && (
        <TouchableOpacity
          style={styles.syncButton}
          onPress={onSyncPress}
          disabled={isSyncing}
          activeOpacity={0.8}
        >
          <Text style={styles.syncButtonText}>{isSyncing ? 'Syncing...' : 'Sync Now'}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FEF3C7',
    borderBottomWidth: 1,
    borderBottomColor: '#FDE68A',
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  text: {
    fontSize: 12,
    color: '#92400E',
  },
  syncButton: {
    backgroundColor: '#D97706',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
  },
  syncButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
});
