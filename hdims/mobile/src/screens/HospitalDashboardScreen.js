import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SHADOWS } from '../utils/theme';
import { Header } from '../components/Header';
import { StatCard } from '../components/StatCard';
import { StatusBadge } from '../components/StatusBadge';
import { OfflineBanner } from '../components/OfflineBanner';
import { InsightsSection } from '../components/InsightsSection';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { dashboardApi, reportApi } from '../services/api';
import { offlineStorage } from '../services/offlineStorage';

export const HospitalDashboardScreen = ({ navigation }) => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dashboardData, setDashboardData] = useState(null);
  const [offlineDrafts, setOfflineDrafts] = useState([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedTime, setLastSyncedTime] = useState('Just now');

  // Pulsing animation for Live Sync badge
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 0.4, duration: 1000, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
      ])
    ).start();
  }, [pulseAnim]);

  const fetchDashboard = useCallback(async () => {
    try {
      const [res, drafts] = await Promise.all([
        dashboardApi.getHospital(),
        offlineStorage.getDrafts(),
      ]);

      if (res.data && res.data.success) {
        setDashboardData(res.data.dashboard);
        setLastSyncedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      }
      setOfflineDrafts(drafts);
    } catch (error) {
      console.warn('Error fetching hospital dashboard:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Criterion 4: Real-Time Polling strategy (Pull-based polling every 25s)
  useEffect(() => {
    fetchDashboard();
    const interval = setInterval(() => {
      fetchDashboard();
    }, 25000);

    const unsubscribe = navigation.addListener('focus', () => {
      fetchDashboard();
    });

    return () => {
      clearInterval(interval);
      unsubscribe();
    };
  }, [navigation, fetchDashboard]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboard();
  };

  const handleSyncOfflineDrafts = async () => {
    if (offlineDrafts.length === 0) return;
    setIsSyncing(true);
    try {
      for (const draft of offlineDrafts) {
        const { offlineId, savedLocallyAt, syncStatus, ...reportPayload } = draft;
        await reportApi.create(reportPayload);
        await offlineStorage.removeDraft(offlineId);
      }
      await fetchDashboard();
      alert('Offline reports synced successfully with health server.');
    } catch (err) {
      alert('Sync failed: ' + (err.response?.data?.message || err.message));
    } finally {
      setIsSyncing(false);
    }
  };

  if (loading && !dashboardData) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading Healthcare Dashboard...</Text>
      </View>
    );
  }

  const hospital = dashboardData?.hospital || user?.hospital || {};
  const stats = dashboardData?.stats || {};
  const recentSubmissions = dashboardData?.recentSubmissions || [];
  const currentMonth = dashboardData?.currentReportingMonth || 'October';
  const currentYear = dashboardData?.currentReportingYear || 2024;
  const unreadNotifs = dashboardData?.unreadNotificationsCount || 0;

  return (
    <View style={styles.container}>
      <Header
        title={t('hospitalDashboardTitle')}
        subtitle={t('hospitalDashboardSub')}
        unreadCount={unreadNotifs}
        onNotificationPress={() => navigation.navigate('Notifications')}
      />

      <OfflineBanner
        pendingCount={offlineDrafts.length}
        onSyncPress={handleSyncOfflineDrafts}
        isSyncing={isSyncing}
      />

      {/* Live Polling Sync Status Bar */}
      <View style={styles.liveSyncBar}>
        <View style={styles.liveIndicator}>
          <Animated.View style={[styles.pulseDot, { opacity: pulseAnim }]} />
          <Text style={styles.liveSyncText}>{t('livePolling')}</Text>
        </View>
        <Text style={styles.syncTimeText}>{lastSyncedTime}</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Hospital Info Banner */}
        <View style={styles.facilityBanner}>
          <View style={styles.facilityHeader}>
            <View style={styles.facilityIcon}>
              <Ionicons name="business" size={24} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.welcomeUser}>{t('welcomePrefix')}, {user?.name || 'Medical Officer'}</Text>
              <Text style={styles.facilityName} numberOfLines={2}>
                {hospital.name || 'Lok Nayak Hospital (LNJP)'}
              </Text>
            </View>
          </View>

          <View style={styles.facilityMetaRow}>
            <View style={styles.facilityMetaItem}>
              <Text style={styles.metaLabel}>{t('facilityId')}</Text>
              <Text style={styles.metaValue}>{hospital.facilityCode || 'DL-HOS-001'}</Text>
            </View>
            <View style={styles.metaDivider} />
            <View style={styles.facilityMetaItem}>
              <Text style={styles.metaLabel}>{t('district')}</Text>
              <Text style={styles.metaValue}>{hospital.district || 'Central Delhi'}</Text>
            </View>
            <View style={styles.metaDivider} />
            <View style={styles.facilityMetaItem}>
              <Text style={styles.metaLabel}>{t('reportingPeriod')}</Text>
              <Text style={[styles.metaValue, { color: COLORS.accent }]}>
                {currentMonth} {currentYear}
              </Text>
            </View>
          </View>
        </View>

        {/* 4 Statistics Cards */}
        <Text style={styles.sectionHeading}>{t('keyMetrics')}</Text>
        <View style={styles.statsGrid}>
          <View style={styles.statCol}>
            <StatCard
              icon="people"
              iconColor="#16834A"
              iconBg="#E8F5E9"
              value={stats.totalOpdPatients?.toLocaleString() ?? '0'}
              label={t('totalOpd')}
              subtitle={t('outpatientVisits')}
              accentColor="#16834A"
            />
          </View>
          <View style={styles.statCol}>
            <StatCard
              icon="bed"
              iconColor="#2563EB"
              iconBg="#EFF6FF"
              value={stats.totalIpdPatients?.toLocaleString() ?? '0'}
              label={t('totalIpd')}
              subtitle={t('inpatientAdmissions')}
              accentColor="#2563EB"
            />
          </View>
          <View style={styles.statCol}>
            <StatCard
              icon="fitness"
              iconColor="#D97706"
              iconBg="#FEF3C7"
              value={stats.availableBeds?.toLocaleString() ?? '0'}
              label={t('availableBeds')}
              subtitle={`Total: ${stats.totalBeds || 0}`}
              accentColor="#D97706"
            />
          </View>
          <View style={styles.statCol}>
            <StatCard
              icon="document-text"
              iconColor="#7C3AED"
              iconBg="#F5F3FF"
              value={stats.reportsSubmitted ?? '0'}
              label={t('reportsFiled')}
              subtitle={`Approved: ${stats.approvedReports || 0}`}
              accentColor="#7C3AED"
            />
          </View>
        </View>

        {/* Quick Actions */}
        <Text style={styles.sectionHeading}>{t('quickActions')}</Text>
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[styles.actionCard, { backgroundColor: COLORS.primary }]}
            onPress={() => navigation.navigate('DataEntry')}
            activeOpacity={0.8}
          >
            <View style={styles.actionIconCircleWhite}>
              <Ionicons name="add" size={24} color={COLORS.primary} />
            </View>
            <Text style={styles.actionTitleWhite}>{t('addNewReport')}</Text>
            <Text style={styles.actionSubWhite}>{t('submitMonthlyMetrics')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCardWhite}
            onPress={() => navigation.navigate('ReportsTab')}
            activeOpacity={0.8}
          >
            <View style={styles.actionIconCircleGreen}>
              <Ionicons name="folder-open-outline" size={20} color={COLORS.primary} />
            </View>
            <Text style={styles.actionTitle}>{t('viewReports')}</Text>
            <Text style={styles.actionSub}>{t('checkSubmissionHistory')}</Text>
          </TouchableOpacity>
        </View>

        {/* Actionable Insights & Ask SwasthyaSetu AI */}
        <InsightsSection
          insights={dashboardData?.insights || []}
          onAskAiPress={() => navigation.navigate('AskSwasthyaSetu')}
        />

        {/* Recent Submissions */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionHeading}>{t('recentSubmissions')}</Text>
          <TouchableOpacity onPress={() => navigation.navigate('ReportsTab')}>
            <Text style={styles.seeAllText}>{t('viewAll')}</Text>
          </TouchableOpacity>
        </View>

        {recentSubmissions.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="document-text-outline" size={36} color={COLORS.textMuted} />
            <Text style={styles.emptyTitle}>No Submissions Yet</Text>
            <Text style={styles.emptyText}>Tap 'Add New Report' to enter this month's healthcare performance data.</Text>
          </View>
        ) : (
          recentSubmissions.slice(0, 4).map((report) => (
            <TouchableOpacity
              key={report.id}
              style={styles.submissionCard}
              onPress={() => navigation.navigate('ReportDetail', { reportId: report.id })}
              activeOpacity={0.7}
            >
              <View style={styles.submissionLeft}>
                <View style={styles.reportIcon}>
                  <Ionicons name="document-text" size={18} color={COLORS.primary} />
                </View>
                <View>
                  <Text style={styles.submissionPeriod}>
                    {report.reportingMonth} {report.reportingYear}
                  </Text>
                  <Text style={styles.submissionMeta}>
                    ID: #{report.id.slice(0, 8).toUpperCase()} • {report.submittedAt ? new Date(report.submittedAt).toLocaleDateString() : 'Draft'}
                  </Text>
                </View>
              </View>
              <View style={styles.submissionRight}>
                <StatusBadge status={report.status} />
                <Ionicons name="chevron-forward" size={16} color={COLORS.textSecondary} style={{ marginLeft: 6 }} />
              </View>
            </TouchableOpacity>
          ))
        )}

        {/* Notifications Section Preview */}
        {dashboardData?.notifications?.length > 0 && (
          <View style={styles.notifSection}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionHeading}>RECENT ALERTS & REMINDERS</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Notifications')}>
                <Text style={styles.seeAllText}>View All</Text>
              </TouchableOpacity>
            </View>

            {dashboardData.notifications.slice(0, 2).map((n) => (
              <View key={n.id} style={styles.notifCard}>
                <Ionicons
                  name={n.title.includes('Approved') ? 'checkmark-circle' : 'notifications'}
                  size={18}
                  color={n.title.includes('Approved') ? COLORS.primary : COLORS.accent}
                  style={{ marginRight: 10, marginTop: 2 }}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.notifTitle}>{n.title}</Text>
                  <Text style={styles.notifMessage} numberOfLines={2}>{n.message}</Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  liveSyncBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 5,
    backgroundColor: '#F0FDF4',
    borderBottomWidth: 1,
    borderBottomColor: '#DCFCE7',
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pulseDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
    marginRight: 6,
  },
  liveSyncText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primary,
    letterSpacing: 0.3,
  },
  syncTimeText: {
    fontSize: 10,
    color: COLORS.textSecondary,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  facilityBanner: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 18,
    ...SHADOWS.sm,
  },
  facilityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  facilityIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  welcomeUser: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  facilityName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 1,
  },
  facilityMetaRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: 10,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  facilityMetaItem: {
    flex: 1,
    alignItems: 'center',
  },
  metaLabel: {
    fontSize: 10,
    color: COLORS.textSecondary,
    fontWeight: '600',
    marginBottom: 2,
  },
  metaValue: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
  },
  metaDivider: {
    width: 1,
    height: 24,
    backgroundColor: COLORS.border,
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSecondary,
    letterSpacing: 0.8,
    marginBottom: 10,
    marginTop: 4,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    marginTop: 12,
  },
  seeAllText: {
    fontSize: 12,
    color: COLORS.primary,
    fontWeight: '700',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -5,
    marginBottom: 12,
  },
  statCol: {
    width: '50%',
    padding: 5,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  actionCard: {
    flex: 1,
    borderRadius: RADIUS.lg,
    padding: 14,
    ...SHADOWS.md,
  },
  actionCardWhite: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  actionIconCircleWhite: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  actionIconCircleGreen: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  actionTitleWhite: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  actionSubWhite: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 2,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  actionSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  submissionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
    ...SHADOWS.sm,
  },
  submissionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  reportIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  submissionPeriod: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  submissionMeta: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  submissionRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 8,
  },
  emptyText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 16,
  },
  notifSection: {
    marginTop: 8,
  },
  notifCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
  },
  notifTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
  },
  notifMessage: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
});
