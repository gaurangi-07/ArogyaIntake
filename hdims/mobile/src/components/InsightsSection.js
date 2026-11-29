import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SHADOWS } from '../utils/theme';
import { useLanguage } from '../context/LanguageContext';

export const InsightsSection = ({ insights = [], onAskAiPress }) => {
  const { t } = useLanguage();
  const getSeverityStyle = (severity) => {
    switch (severity) {
      case 'critical':
        return {
          color: COLORS.error,
          bg: COLORS.errorLight,
          icon: 'alert-circle',
        };
      case 'warning':
        return {
          color: '#D97706',
          bg: '#FEF3C7',
          icon: 'warning',
        };
      case 'positive':
        return {
          color: COLORS.primary,
          bg: COLORS.primaryLight,
          icon: 'trending-up',
        };
      case 'info':
      default:
        return {
          color: COLORS.info,
          bg: COLORS.infoLight,
          icon: 'analytics',
        };
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <Ionicons name="sparkles" size={16} color={COLORS.primary} style={{ marginRight: 6 }} />
          <Text style={styles.sectionHeading}>{t('actionableInsights')}</Text>
        </View>
        {onAskAiPress && (
          <TouchableOpacity style={styles.askChip} onPress={onAskAiPress} activeOpacity={0.8}>
            <Ionicons name="chatbubbles" size={13} color="#FFFFFF" style={{ marginRight: 5 }} />
            <Text style={styles.askChipText}>{t('askAiBtn')}</Text>
          </TouchableOpacity>
        )}
      </View>

      {insights.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>
            No anomalies or threshold alerts detected in the current reporting cycle.
          </Text>
        </View>
      ) : (
        insights.slice(0, 5).map((item) => {
          const sev = getSeverityStyle(item.severity);
          return (
            <View key={item.id} style={[styles.insightCard, { borderLeftColor: sev.color }]}>
              <View style={styles.cardTop}>
                <View style={styles.cardTitleWrap}>
                  <View style={[styles.iconBox, { backgroundColor: sev.bg }]}>
                    <Ionicons name={sev.icon} size={16} color={sev.color} />
                  </View>
                  <Text style={styles.insightTitle} numberOfLines={2}>
                    {item.title}
                  </Text>
                </View>

                {item.metricDelta && (
                  <View style={[styles.deltaBadge, { backgroundColor: sev.bg }]}>
                    <Text style={[styles.deltaText, { color: sev.color }]}>{item.metricDelta}</Text>
                  </View>
                )}
              </View>

              <Text style={styles.insightMessage}>{item.message}</Text>
            </View>
          );
        })
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 8,
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSecondary,
    letterSpacing: 0.8,
  },
  askChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    ...SHADOWS.sm,
  },
  askChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  insightCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderLeftWidth: 4,
    marginBottom: 8,
    ...SHADOWS.sm,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  cardTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  iconBox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  insightTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    flex: 1,
  },
  deltaBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  deltaText: {
    fontSize: 11,
    fontWeight: '800',
  },
  insightMessage: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 17,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
});
