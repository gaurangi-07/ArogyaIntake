import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SHADOWS } from '../utils/theme';
import { Header } from '../components/Header';
import { StatCard } from '../components/StatCard';
import { StatusBadge } from '../components/StatusBadge';
import { InsightsSection } from '../components/InsightsSection';
import { useAuth } from '../context/AuthContext';
import { dashboardApi } from '../services/api';

export const DistrictOfficerDashboardScreen = ({ navigation }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [districtData, setDistrictData] = useState(null);

  const fetchDistrictDashboard = useCallback(async () => {
    try {
      const res = await dashboardApi.getDistrict();
      if (res.data && res.data.success) {
        setDistrictData(res.data.dashboard);
      }
    } catch (e) {
      console.warn('Error fetching district dashboard:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDistrictDashboard();
    const unsubscribe = navigation.addListener('focus', () => {
      fetchDistrictDashboard();
    });
    return unsubscribe;
  }, [navigation, fetchDistrictDashboard]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchDistrictDashboard();
  };

  if (loading && !districtData) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading District Performance Center...</Text>
      </View>
    );
  }

  const district = districtData?.district || { name: 'Central Delhi' };
  const stats = districtData?.stats || {};
  const hospitalStatusList = districtData?.hospitalStatusList || [];
  const pendingReviewList = districtData?.pendingReviewList || [];

  return (
    <View style={styles.container}>
      <Header
        title={`${district.name} District`}
        subtitle="Chief District Medical Officer (CDMO) Control"
        showNotification
        onNotificationPress={() => navigation.navigate('Notifications')}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* District Officer Banner */}
        <View style={styles.officerCard}>
          <View style={styles.officerIconWrapper}>
            <Ionicons name="shield-checkmark" size={26} color={COLORS.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.officerName}>{user?.name || 'Dr. Sunita Mehra'}</Text>
            <Text style={styles.officerDesig}>
              {user?.designation || 'CDMO - Central Delhi'} • ID: {user?.employeeId || 'EMP-DIS-201'}
            </Text>
          </View>
        </View>

        {/* 5 Stats Cards for District Level */}
        <Text style={styles.sectionHeading}>DISTRICT PERFORMANCE OVERVIEW</Text>
        <View style={styles.statsGrid}>
          <View style={styles.statCol}>
            <StatCard
              icon="business"
              iconColor="#16834A"
              iconBg="#E8F5E9"
              value={stats.totalRegisteredHospitals ?? 0}
              label="Hospitals"
              subtitle="Assigned in district"
              accentColor="#16834A"
            />
          </View>
          <View style={styles.statCol}>
            <StatCard
              icon="document-text"
              iconColor="#2563EB"
              iconBg="#EFF6FF"
              value={stats.reportsSubmitted ?? 0}
              label="Submissions"
              subtitle="Total filed"
              accentColor="#2563EB"
            />
          </View>
          <View style={styles.statCol}>
            <StatCard
              icon="time"
              iconColor="#D97706"
              iconBg="#FEF3C7"
              value={stats.pendingReports ?? 0}
              label="Pending Review"
              subtitle="Action required"
              accentColor="#D97706"
            />
          </View>
          <View style={styles.statCol}>
            <StatCard
              icon="checkmark-circle"
              iconColor="#16834A"
              iconBg="#E8F5E9"
              value={stats.approvedReports ?? 0}
              label="Approved"
              subtitle="Verified records"
              accentColor="#16834A"
            />
          </View>
        </View>

        {/* Actionable Insights & Ask SwasthyaSetu AI */}
        <InsightsSection
          insights={districtData?.insights || []}
          onAskAiPress={() => navigation.navigate('AskSwasthyaSetu')}
        />

        {/* Action Needed: Pending Submissions for Officer Review */}
        <View style={styles.sectionHeaderRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="alert-circle" size={16} color={COLORS.accent} style={{ marginRight: 6 }} />
            <Text style={[styles.sectionHeading, { marginBottom: 0 }]}>
              PENDING OFFICER APPROVALS ({pendingReviewList.length})
            </Text>
          </View>
        </View>

        {pendingReviewList.length === 0 ? (
          <View style={styles.allDoneBox}>
            <Ionicons name="checkmark-done-circle" size={28} color={COLORS.primary} />
            <Text style={styles.allDoneText}>All reports in this district are up to date and reviewed!</Text>
          </View>
        ) : (
          pendingReviewList.map((rep) => (
            <TouchableOpacity
              key={rep.id}
              style={styles.pendingCard}
              onPress={() => navigation.navigate('ReportDetail', { reportId: rep.id })}
              activeOpacity={0.8}
            >
              <View style={styles.pendingTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.pendingHospitalName}>{rep.hospital?.name}</Text>
                  <Text style={styles.pendingMeta}>
                    {rep.reportingMonth} {rep.reportingYear} • Submitted: {new Date(rep.submittedAt || rep.createdAt).toLocaleDateString()}
                  </Text>
                </View>
                <StatusBadge status="UNDER_REVIEW" />
              </View>

              <View style={styles.pendingMetrics}>
                <Text style={styles.pendingMetricText}>OPD: <Text style={{ fontWeight: '700' }}>{rep.opdPatients}</Text></Text>
                <Text style={styles.pendingMetricText}>IPD: <Text style={{ fontWeight: '700' }}>{rep.ipdAdmissions}</Text></Text>
                <Text style={styles.pendingMetricText}>Beds: <Text style={{ fontWeight: '700' }}>{rep.availableBeds}/{rep.totalBeds}</Text></Text>
              </View>

              <View style={styles.reviewPrompt}>
                <Text style={styles.reviewPromptText}>Tap to inspect metrics, approve or request corrections</Text>
                <Ionicons name="chevron-forward" size={14} color={COLORS.primary} />
              </View>
            </TouchableOpacity>
          ))
        )}

        {/* Hospital Compliance Status List */}
        <Text style={[styles.sectionHeading, { marginTop: 18 }]}>
          REGISTERED HOSPITALS & REPORTING STATUS
        </Text>

        {hospitalStatusList.map((hosp) => (
          <View key={hosp.id} style={styles.hospitalCard}>
            <View style={styles.hospitalTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.hospitalTitle}>{hosp.name}</Text>
                <Text style={styles.facilityCodeText}>Code: {hosp.facilityCode}</Text>
              </View>
              <StatusBadge status={hosp.latestReportStatus} />
            </View>

            <View style={styles.hospitalFooter}>
              <Text style={styles.footerPeriod}>
                Latest: {hosp.latestReportMonth}
              </Text>
              {hosp.latestReportId ? (
                <TouchableOpacity
                  onPress={() => navigation.navigate('ReportDetail', { reportId: hosp.latestReportId })}
                >
                  <Text style={styles.inspectText}>Inspect Report →</Text>
                </TouchableOpacity>
              ) : (
                <Text style={styles.notReportedText}>Pending Initial Submission</Text>
              )}
            </View>
          </View>
        ))}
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
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  officerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    padding: 14,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
    ...SHADOWS.sm,
  },
  officerIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  officerName: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  officerDesig: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSecondary,
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    marginBottom: 10,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -5,
    marginBottom: 10,
  },
  statCol: {
    width: '50%',
    padding: 5,
  },
  allDoneBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryLight,
    padding: 14,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.primary + '30',
    marginBottom: 12,
  },
  allDoneText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
    marginLeft: 10,
    flex: 1,
  },
  pendingCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1.5,
    borderColor: COLORS.accent,
    marginBottom: 10,
    ...SHADOWS.sm,
  },
  pendingTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  pendingHospitalName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  pendingMeta: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  pendingMetrics: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    padding: 8,
    borderRadius: RADIUS.sm,
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  pendingMetricText: {
    fontSize: 11,
    color: COLORS.text,
  },
  reviewPrompt: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  reviewPromptText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
  hospitalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
    ...SHADOWS.sm,
  },
  hospitalTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  hospitalTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    maxWidth: 220,
  },
  facilityCodeText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  hospitalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  footerPeriod: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  inspectText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
  notReportedText: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontStyle: 'italic',
  },
});
