import React from 'react';
import { View, Text, StyleSheet, Modal, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SHADOWS } from '../utils/theme';
import { Button } from './Button';

export const ActionLifecycleModal = ({
  visible,
  currentStage, // 'validating', 'snapshot', 'transmitting', 'dispatching', 'success', 'failed'
  errorMessage,
  onRetry,
  onSaveOffline,
}) => {
  const STAGES = [
    { key: 'validating', label: 'Validating Clinical Metrics & Bed Formulas' },
    { key: 'snapshot', label: 'Generating Local Audit Snapshot & Integrity Check' },
    { key: 'transmitting', label: 'Transmitting Payload to GNCTD Health Database' },
    { key: 'dispatching', label: 'Dispatching Real-time Alert to CDMO' },
  ];

  const getStageStatus = (stageKey) => {
    const order = ['validating', 'snapshot', 'transmitting', 'dispatching', 'success'];
    const currentIndex = order.indexOf(currentStage);
    const stageIndex = order.indexOf(stageKey);

    if (currentStage === 'failed') {
      if (stageKey === 'transmitting') return 'failed';
      if (stageIndex < order.indexOf('transmitting')) return 'completed';
      return 'pending';
    }

    if (currentStage === 'success' || stageIndex < currentIndex) {
      return 'completed';
    }
    if (stageKey === currentStage) {
      return 'in_progress';
    }
    return 'pending';
  };

  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.headerTitle}>
            {currentStage === 'success'
              ? 'Submission Complete'
              : currentStage === 'failed'
              ? 'Submission Interrupted'
              : 'Processing Healthcare Report'}
          </Text>
          <Text style={styles.headerSubtitle}>
            {currentStage === 'success'
              ? 'Report registered and queued for district review.'
              : currentStage === 'failed'
              ? 'Network transmission failed. You can retry or save offline.'
              : 'Tracking real-time transmission lifecycle...'}
          </Text>

          <View style={styles.stagesContainer}>
            {STAGES.map((s, idx) => {
              const status = getStageStatus(s.key);
              return (
                <View key={s.key} style={styles.stageRow}>
                  <View style={styles.indicatorCol}>
                    {status === 'completed' ? (
                      <View style={[styles.circle, styles.circleCompleted]}>
                        <Ionicons name="checkmark" size={14} color="#FFF" />
                      </View>
                    ) : status === 'in_progress' ? (
                      <View style={[styles.circle, styles.circleActive]}>
                        <ActivityIndicator size="small" color={COLORS.primary} />
                      </View>
                    ) : status === 'failed' ? (
                      <View style={[styles.circle, styles.circleFailed]}>
                        <Ionicons name="close" size={14} color="#FFF" />
                      </View>
                    ) : (
                      <View style={[styles.circle, styles.circlePending]}>
                        <Text style={styles.stepNum}>{idx + 1}</Text>
                      </View>
                    )}
                    {idx < STAGES.length - 1 && <View style={styles.verticalLine} />}
                  </View>

                  <View style={styles.labelCol}>
                    <Text
                      style={[
                        styles.stageLabel,
                        status === 'in_progress' && styles.labelActive,
                        status === 'completed' && styles.labelCompleted,
                        status === 'failed' && styles.labelFailed,
                      ]}
                    >
                      {s.label}
                    </Text>
                    <Text style={styles.stageStatusText}>
                      {status === 'completed'
                        ? 'Done ✓'
                        : status === 'in_progress'
                        ? 'In progress...'
                        : status === 'failed'
                        ? 'Failed ✗'
                        : 'Pending'}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>

          {currentStage === 'failed' && (
            <View style={styles.errorBox}>
              <Ionicons name="warning-outline" size={18} color={COLORS.error} style={{ marginRight: 6 }} />
              <Text style={styles.errorText}>
                {errorMessage || 'Connection timeout while transmitting report to health server.'}
              </Text>
            </View>
          )}

          {currentStage === 'failed' && (
            <View style={styles.btnRow}>
              <Button
                title="Save Offline"
                variant="outline"
                onPress={onSaveOffline}
                style={{ flex: 1, marginRight: 8 }}
              />
              <Button
                title="Retry Send"
                variant="primary"
                icon="refresh"
                onPress={onRetry}
                style={{ flex: 1 }}
              />
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: 22,
    ...SHADOWS.lg,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 16,
  },
  stagesContainer: {
    marginVertical: 4,
  },
  stageRow: {
    flexDirection: 'row',
    minHeight: 52,
  },
  indicatorCol: {
    alignItems: 'center',
    width: 32,
  },
  circle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleCompleted: {
    backgroundColor: COLORS.primary,
  },
  circleActive: {
    backgroundColor: COLORS.primaryLight,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  circleFailed: {
    backgroundColor: COLORS.error,
  },
  circlePending: {
    backgroundColor: COLORS.divider,
  },
  stepNum: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  verticalLine: {
    width: 2,
    flex: 1,
    backgroundColor: COLORS.divider,
    marginVertical: 3,
  },
  labelCol: {
    flex: 1,
    marginLeft: 10,
    justifyContent: 'center',
    paddingBottom: 10,
  },
  stageLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  labelActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },
  labelCompleted: {
    color: COLORS.text,
    fontWeight: '700',
  },
  labelFailed: {
    color: COLORS.error,
    fontWeight: '700',
  },
  stageStatusText: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.errorLight,
    padding: 10,
    borderRadius: RADIUS.md,
    marginTop: 8,
    marginBottom: 14,
  },
  errorText: {
    fontSize: 11,
    color: COLORS.error,
    fontWeight: '600',
    flex: 1,
  },
  btnRow: {
    flexDirection: 'row',
    marginTop: 6,
  },
});
