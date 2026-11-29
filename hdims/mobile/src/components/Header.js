import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SHADOWS, RADIUS } from '../utils/theme';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export const Header = ({ title, subtitle, showNotification = true, unreadCount = 0, onNotificationPress }) => {
  const { user } = useAuth();
  const { language, toggleLanguage, t } = useLanguage();

  const getRoleLabel = (role) => {
    switch (role) {
      case 'HOSPITAL_STAFF':
        return t('roleHospital');
      case 'DISTRICT_OFFICER':
        return t('roleDistrict');
      case 'SUPER_ADMIN':
        return t('roleAdmin');
      default:
        return 'Healthcare Officer';
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <View style={styles.govtBadgeContainer}>
          <View style={styles.emblemDot} />
          <Text style={styles.govtText}>{t('govtHeader')}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TouchableOpacity style={styles.langPill} onPress={toggleLanguage} activeOpacity={0.7}>
            <Ionicons name="language-outline" size={12} color={COLORS.primary} style={{ marginRight: 3 }} />
            <Text style={styles.langPillText}>{language === 'hi' ? 'हिंदी' : 'EN'}</Text>
          </TouchableOpacity>
          {user?.role && (
            <View style={[styles.rolePill, { marginLeft: 6 }]}>
              <Text style={styles.rolePillText}>{getRoleLabel(user.role)}</Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.mainRow}>
        <View style={styles.titleContainer}>
          <Text style={styles.title}>{title}</Text>
          {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
        </View>

        {showNotification && onNotificationPress && (
          <TouchableOpacity
            style={styles.notifButton}
            onPress={onNotificationPress}
            activeOpacity={0.7}
          >
            <Ionicons name="notifications-outline" size={22} color={COLORS.text} />
            {unreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    ...SHADOWS.sm,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  govtBadgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  emblemDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
    marginRight: 6,
  },
  govtText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primary,
    letterSpacing: 0.6,
  },
  rolePill: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  rolePillText: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.primary,
  },
  langPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.primary + '50',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  langPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primary,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleContainer: {
    flex: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  notifButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  badge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: COLORS.accent,
    borderRadius: 10,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    color: '#FFF',
    fontSize: 9,
    fontWeight: '700',
  },
});
