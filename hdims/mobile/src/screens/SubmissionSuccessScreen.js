import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SHADOWS } from '../utils/theme';
import { Button } from '../components/Button';
import { StatusBadge } from '../components/StatusBadge';

export const SubmissionSuccessScreen = ({ navigation, route }) => {
  const { reportId, reportingMonth, reportingYear, submittedAt } = route.params || {};

  const formattedDate = submittedAt ? new Date(submittedAt).toLocaleString() : new Date().toLocaleString();

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.successCircle}>
          <Ionicons name="checkmark-sharp" size={44} color="#FFFFFF" />
        </View>

        <Text style={styles.title}>Report Submitted Successfully</Text>
        <Text style={styles.subtitle}>
          Your monthly healthcare performance data has been transmitted to the centralized health registry.
        </Text>

        <View style={styles.infoBox}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Report ID</Text>
            <Text style={styles.infoValue}>#{reportId ? reportId.slice(0, 10).toUpperCase() : 'HDIMS-2024'}</Text>
          </View>
          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Reporting Period</Text>
            <Text style={styles.infoValue}>{reportingMonth || 'November'} {reportingYear || 2024}</Text>
          </View>
          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Submitted At</Text>
            <Text style={styles.infoValue}>{formattedDate}</Text>
          </View>
          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Current Status</Text>
            <StatusBadge status="SUBMITTED" />
          </View>
        </View>

        <View style={styles.noticeBox}>
          <Ionicons name="information-circle-outline" size={18} color="#D97706" style={{ marginRight: 8 }} />
          <Text style={styles.noticeText}>
            The assigned District Health Officer will inspect and verify your figures against regulatory standards.
          </Text>
        </View>

        <Button
          title="Return to Dashboard"
          variant="primary"
          size="large"
          onPress={() => navigation.navigate('HomeTab')}
          icon="home"
          style={styles.btn}
        />

        <Button
          title="View My Reports"
          variant="secondary"
          size="medium"
          onPress={() => navigation.navigate('ReportsTab')}
          icon="folder-open"
          style={[styles.btn, { marginTop: 10 }]}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.md,
  },
  successCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    ...SHADOWS.md,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  infoBox: {
    width: '100%',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  infoLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  infoValue: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
  },
  noticeBox: {
    flexDirection: 'row',
    backgroundColor: '#FEF3C7',
    padding: 12,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  noticeText: {
    fontSize: 11,
    color: '#92400E',
    flex: 1,
    lineHeight: 16,
  },
  btn: {
    width: '100%',
  },
});
