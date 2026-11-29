import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SHADOWS } from '../utils/theme';
import { Header } from '../components/Header';
import { Button } from '../components/Button';
import { ConfirmationModal } from '../components/ConfirmationModal';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { authApi } from '../services/api';

export const ProfileScreen = () => {
  const { user, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPass, setChangingPass] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const getRoleTitle = (role) => {
    switch (role) {
      case 'HOSPITAL_STAFF':
        return 'Hospital Level Official';
      case 'DISTRICT_OFFICER':
        return 'District Level Authority';
      case 'SUPER_ADMIN':
        return 'State / UT Super Administrator';
      default:
        return 'Healthcare Officer';
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword) {
      Alert.alert('Required Fields', 'Please enter both current and new password.');
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert('Weak Password', 'New password must be at least 6 characters.');
      return;
    }

    setChangingPass(true);
    try {
      const res = await authApi.changePassword({ currentPassword, newPassword });
      if (res.data && res.data.success) {
        Alert.alert('Password Changed', 'Your security password has been updated successfully.');
        setShowPasswordModal(false);
        setCurrentPassword('');
        setNewPassword('');
      }
    } catch (e) {
      Alert.alert('Error', e.response?.data?.message || 'Failed to change password.');
    } finally {
      setChangingPass(false);
    }
  };

  return (
    <View style={styles.container}>
      <Header
        title={t('profileTitle')}
        subtitle={t('profileSub')}
        showNotification={false}
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Profile Identity Card */}
        <View style={styles.identityCard}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={36} color={COLORS.primary} />
          </View>
          <Text style={styles.userName}>{user?.name}</Text>
          <Text style={styles.userRoleBadge}>{getRoleTitle(user?.role)}</Text>
          <Text style={styles.userEmail}>{user?.email}</Text>
        </View>

        {/* Language Selection Card */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>{t('appLanguageSetting')}</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TouchableOpacity
              style={[
                {
                  flex: 1,
                  paddingVertical: 10,
                  borderRadius: RADIUS.md,
                  borderWidth: 1.5,
                  borderColor: language === 'en' ? COLORS.primary : COLORS.border,
                  backgroundColor: language === 'en' ? COLORS.primaryLight : COLORS.background,
                  alignItems: 'center',
                },
              ]}
              onPress={() => setLanguage('en')}
            >
              <Text style={{ fontSize: 13, fontWeight: '700', color: language === 'en' ? COLORS.primary : COLORS.text }}>
                English
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                {
                  flex: 1,
                  paddingVertical: 10,
                  borderRadius: RADIUS.md,
                  borderWidth: 1.5,
                  borderColor: language === 'hi' ? COLORS.primary : COLORS.border,
                  backgroundColor: language === 'hi' ? COLORS.primaryLight : COLORS.background,
                  alignItems: 'center',
                },
              ]}
              onPress={() => setLanguage('hi')}
            >
              <Text style={{ fontSize: 13, fontWeight: '700', color: language === 'hi' ? COLORS.primary : COLORS.text }}>
                हिंदी (Hindi)
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Official Details List */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>{t('govtDesignationDetails')}</Text>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>{t('employeeId')}</Text>
            <Text style={styles.detailValue}>{user?.employeeId || 'N/A'}</Text>
          </View>
          <View style={styles.divider} />

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>{t('designation')}</Text>
            <Text style={styles.detailValue}>{user?.designation || 'Medical Officer'}</Text>
          </View>
          <View style={styles.divider} />

          {user?.hospital?.name && (
            <>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>{t('assignedHospital')}</Text>
                <Text style={[styles.detailValue, { maxWidth: 200, textAlign: 'right' }]}>
                  {user.hospital.name}
                </Text>
              </View>
              <View style={styles.divider} />

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>{t('facilityId')}</Text>
                <Text style={styles.detailValue}>{user.hospital.facilityCode}</Text>
              </View>
              <View style={styles.divider} />
            </>
          )}

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>{t('district')}</Text>
            <Text style={styles.detailValue}>
              {user?.hospital?.district?.name || user?.district?.name || 'All Districts (State UT)'}
            </Text>
          </View>
          <View style={styles.divider} />

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>{t('department')}</Text>
            <Text style={styles.detailValue}>{t('deptFull')}</Text>
          </View>
        </View>

        {/* Security & Actions */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>{t('accountActions')}</Text>

          <TouchableOpacity
            style={styles.actionRow}
            onPress={() => setShowPasswordModal(true)}
            activeOpacity={0.7}
          >
            <View style={styles.actionLeft}>
              <Ionicons name="key-outline" size={20} color={COLORS.primary} style={{ marginRight: 12 }} />
              <Text style={styles.actionText}>{t('changePassword')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textSecondary} />
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.actionRow}
            onPress={() => setShowLogoutModal(true)}
            activeOpacity={0.7}
          >
            <View style={styles.actionLeft}>
              <Ionicons name="log-out-outline" size={20} color={COLORS.error} style={{ marginRight: 12 }} />
              <Text style={[styles.actionText, { color: COLORS.error }]}>{t('logoutBtn')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.error} />
          </TouchableOpacity>
        </View>

        <Text style={styles.appVersionText}>
          HDIMS Mobile Portal v1.0.0 • Delhi Health & Family Welfare
        </Text>
      </ScrollView>

      {/* Change Password Modal */}
      <ConfirmationModal
        visible={showPasswordModal}
        title="Change Security Password"
        message="Update your HDIMS portal access credentials."
        confirmText="Update Password"
        cancelText="Cancel"
        confirmVariant="primary"
        icon="key"
        loading={changingPass}
        onConfirm={handleChangePassword}
        onCancel={() => setShowPasswordModal(false)}
      >
        <TextInput
          style={styles.passInput}
          placeholder="Current password"
          secureTextEntry
          value={currentPassword}
          onChangeText={setCurrentPassword}
          placeholderTextColor={COLORS.textMuted}
        />
        <TextInput
          style={[styles.passInput, { marginTop: 10 }]}
          placeholder="New password (min 6 characters)"
          secureTextEntry
          value={newPassword}
          onChangeText={setNewPassword}
          placeholderTextColor={COLORS.textMuted}
        />
      </ConfirmationModal>

      {/* Logout Confirmation Modal */}
      <ConfirmationModal
        visible={showLogoutModal}
        title="Confirm Logout"
        message="Are you sure you want to end your current session?"
        confirmText="Log Out"
        confirmVariant="danger"
        icon="log-out"
        iconColor={COLORS.error}
        onConfirm={logout}
        onCancel={() => setShowLogoutModal(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  identityCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
    ...SHADOWS.sm,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.primary,
    marginBottom: 10,
  },
  userName: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  userRoleBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
    marginTop: 6,
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
    ...SHADOWS.sm,
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textSecondary,
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  detailLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.divider,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  actionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  passInput: {
    width: '100%',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 10,
    fontSize: 13,
    color: COLORS.text,
    backgroundColor: COLORS.background,
  },
  appVersionText: {
    textAlign: 'center',
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 10,
  },
});
