import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, RADIUS } from '../utils/theme';

export const StatusBadge = ({ status }) => {
  const getBadgeStyle = () => {
    switch (status?.toUpperCase()) {
      case 'DRAFT':
        return {
          bg: COLORS.statusDraftBg,
          text: COLORS.statusDraft,
          label: 'Draft',
        };
      case 'SUBMITTED':
        return {
          bg: COLORS.statusSubmittedBg,
          text: COLORS.statusSubmitted,
          label: 'Submitted',
        };
      case 'UNDER_REVIEW':
        return {
          bg: COLORS.statusUnderReviewBg,
          text: COLORS.statusUnderReview,
          label: 'Under Review',
        };
      case 'APPROVED':
        return {
          bg: COLORS.statusApprovedBg,
          text: COLORS.statusApproved,
          label: 'Approved',
        };
      case 'REJECTED':
        return {
          bg: COLORS.statusRejectedBg,
          text: COLORS.statusRejected,
          label: 'Correction Required',
        };
      case 'PENDING_SYNC':
        return {
          bg: '#FEF3C7',
          text: '#B45309',
          label: 'Offline Draft',
        };
      default:
        return {
          bg: COLORS.divider,
          text: COLORS.textSecondary,
          label: status || 'Unknown',
        };
    }
  };

  const badge = getBadgeStyle();

  return (
    <View style={[styles.badge, { backgroundColor: badge.bg }]}>
      <View style={[styles.dot, { backgroundColor: badge.text }]} />
      <Text style={[styles.text, { color: badge.text }]}>{badge.label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 5,
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
