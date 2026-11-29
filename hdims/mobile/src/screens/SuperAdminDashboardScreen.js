import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SHADOWS } from '../utils/theme';
import { Header } from '../components/Header';
import { StatCard } from '../components/StatCard';
import { StatusBadge } from '../components/StatusBadge';
import { InsightsSection } from '../components/InsightsSection';
import { useAuth } from '../context/AuthContext';
import { dashboardApi, hospitalApi } from '../services/api';

const MONTH_FILTERS = ['ALL', 'September', 'October', 'November'];
const YEAR_FILTERS = ['ALL', '2024', '2025'];

export const SuperAdminDashboardScreen = ({ navigation }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [adminData, setAdminData] = useState(null);
  const [districts, setDistricts] = useState([]);

  // Filter States
  const [selectedDistrict, setSelectedDistrict] = useState('ALL');
  const [selectedMonth, setSelectedMonth] = useState('ALL');
  const [selectedYear, setSelectedYear] = useState('ALL');

  const fetchAdminDashboard = useCallback(async () => {
    try {
      const params = {};
      if (selectedDistrict !== 'ALL') params.districtId = selectedDistrict;
      if (selectedMonth !== 'ALL') params.month = selectedMonth;
      if (selectedYear !== 'ALL') params.year = selectedYear;

      const [dashRes, distRes] = await Promise.all([
        dashboardApi.getAdmin(params),
        hospitalApi.getDistricts(),
      ]);

      if (dashRes.data && dashRes.data.success) {
        setAdminData(dashRes.data.dashboard);
      }
      if (distRes.data && distRes.data.success) {
        setDistricts(distRes.data.districts);
      }
    } catch (e) {
      console.warn('Error fetching admin dashboard:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedDistrict, selectedMonth, selectedYear]);

  useEffect(() => {
    fetchAdminDashboard();
    const unsubscribe = navigation.addListener('focus', () => {
      fetchAdminDashboard();
    });
    return unsubscribe;
  }, [navigation, fetchAdminDashboard]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchAdminDashboard();
  };

  if (loading && !adminData) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading Statewide HDIMS Registry...</Text>
      </View>
    );
  }

  const summary = adminData?.summary || {};
  const performanceTotals = adminData?.performanceTotals || {};
  const districtPerformance = adminData?.districtPerformance || [];
  const monthlyTrends = adminData?.monthlyTrends || [];
  const recentSubmissions = adminData?.recentSubmissions || [];

  return (
    <View style={styles.container}>
      <Header
        title="Statewide Command"
        subtitle="DGHS Health Registry • UT of Delhi"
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
        {/* Admin Officer Header Card */}
        <View style={styles.adminHeaderCard}>
          <View style={styles.adminAvatar}>
            <Ionicons name="shield" size={28} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.adminName}>{user?.name || 'Dr. Arvind Sen'}</Text>
            <Text style={styles.adminDesig}>Director General Health Services (DGHS)</Text>
            <Text style={styles.adminGovt}>Govt of NCT of Delhi</Text>
          </View>
        </View>

        {/* Manage Hospitals Quick Action */}
        <TouchableOpacity
          style={styles.manageHospitalsBtn}
          onPress={() => navigation.navigate('ManageHospitals')}
          activeOpacity={0.8}
        >
          <View style={styles.manageHospitalsLeft}>
            <View style={styles.manageIconCircle}>
              <Ionicons name="business" size={20} color={COLORS.primary} />
            </View>
            <View>
              <Text style={styles.manageTitle}>Manage Hospitals Registry</Text>
              <Text style={styles.manageSub}>Add, update, search & filter registered facilities</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color={COLORS.primary} />
        </TouchableOpacity>

        {/* Filter Controls Bar */}
        <View style={styles.filterSection}>
          <Text style={styles.filterTitle}>AGGREGATE FILTERS</Text>
          
          {/* District Filter Chips */}
          <Text style={styles.filterSubLabel}>District:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll}>
            <TouchableOpacity
              style={[styles.chip, selectedDistrict === 'ALL' && styles.chipActive]}
              onPress={() => setSelectedDistrict('ALL')}
            >
              <Text style={[styles.chipText, selectedDistrict === 'ALL' && styles.chipTextActive]}>
                All Districts
              </Text>
            </TouchableOpacity>
            {districts.map((d) => (
              <TouchableOpacity
                key={d.id}
                style={[styles.chip, selectedDistrict === d.id && styles.chipActive]}
                onPress={() => setSelectedDistrict(d.id)}
              >
                <Text style={[styles.chipText, selectedDistrict === d.id && styles.chipTextActive]}>
                  {d.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Month Filter Chips */}
          <View style={styles.filterRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.filterSubLabel}>Month:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {MONTH_FILTERS.map((m) => (
                  <TouchableOpacity
                    key={m}
                    style={[styles.chipSmall, selectedMonth === m && styles.chipActive]}
                    onPress={() => setSelectedMonth(m)}
                  >
                    <Text style={[styles.chipTextSmall, selectedMonth === m && styles.chipTextActive]}>
                      {m}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>
        </View>

        {/* High-level Summary Cards */}
        <Text style={styles.sectionHeading}>STATE REGISTRY METRICS</Text>
        <View style={styles.statsGrid}>
          <View style={styles.statCol}>
            <StatCard
              icon="business"
              iconColor="#16834A"
              iconBg="#E8F5E9"
              value={summary.totalHospitals ?? 0}
              label="Hospitals"
              subtitle="Registered facilities"
              accentColor="#16834A"
            />
          </View>
          <View style={styles.statCol}>
            <StatCard
              icon="map"
              iconColor="#2563EB"
              iconBg="#EFF6FF"
              value={summary.totalDistricts ?? 0}
              label="Districts"
              subtitle="Administrative zones"
              accentColor="#2563EB"
            />
          </View>
          <View style={styles.statCol}>
            <StatCard
              icon="document-text"
              iconColor="#7C3AED"
              iconBg="#F5F3FF"
              value={summary.totalReports ?? 0}
              label="Total Reports"
              subtitle="All cycles"
              accentColor="#7C3AED"
            />
          </View>
          <View style={styles.statCol}>
            <StatCard
              icon="time"
              iconColor="#D97706"
              iconBg="#FEF3C7"
              value={summary.pendingApprovals ?? 0}
              label="Pending"
              subtitle="Under review"
              accentColor="#D97706"
            />
          </View>
        </View>

        {/* State Performance Aggregates */}
        <View style={styles.statePerformanceBox}>
          <Text style={styles.perfBoxTitle}>STATEWIDE HEALTHCARE TOTALS</Text>
          <View style={styles.perfGrid}>
            <View style={styles.perfItem}>
              <Text style={styles.perfVal}>{(performanceTotals.opdPatients || 0).toLocaleString()}</Text>
              <Text style={styles.perfLbl}>Cumulative OPD</Text>
            </View>
            <View style={styles.perfItem}>
              <Text style={styles.perfVal}>{(performanceTotals.ipdAdmissions || 0).toLocaleString()}</Text>
              <Text style={styles.perfLbl}>Cumulative IPD</Text>
            </View>
            <View style={styles.perfItem}>
              <Text style={styles.perfVal}>{performanceTotals.availableBeds || 0}</Text>
              <Text style={styles.perfLbl}>Available Beds</Text>
            </View>
            <View style={styles.perfItem}>
              <Text style={styles.perfVal}>{(performanceTotals.beneficiariesTreated || 0).toLocaleString()}</Text>
              <Text style={styles.perfLbl}>Scheme Beneficiaries</Text>
            </View>
          </View>
        </View>

        {/* Actionable Insights & Ask SwasthyaSetu AI */}
        <InsightsSection
          insights={adminData?.insights || []}
          onAskAiPress={() => navigation.navigate('AskSwasthyaSetu')}
        />

        {/* District-wise Performance Breakdown */}
        <Text style={[styles.sectionHeading, { marginTop: 16 }]}>DISTRICT-WISE BREAKDOWN</Text>
        {districtPerformance.map((dist) => (
          <View key={dist.districtId} style={styles.districtCard}>
            <View style={styles.distTop}>
              <View>
                <Text style={styles.distName}>{dist.districtName}</Text>
                <Text style={styles.distHospCount}>{dist.totalHospitals} Hospital Facilities</Text>
              </View>
              <View style={styles.distBadge}>
                <Text style={styles.distBadgeText}>{dist.reportsCount} Reports</Text>
              </View>
            </View>

            <View style={styles.distMetricsRow}>
              <View style={styles.distMetric}>
                <Text style={styles.distMetricVal}>{dist.totalOpd.toLocaleString()}</Text>
                <Text style={styles.distMetricLbl}>OPD</Text>
              </View>
              <View style={styles.distMetric}>
                <Text style={styles.distMetricVal}>{dist.totalIpd.toLocaleString()}</Text>
                <Text style={styles.distMetricLbl}>IPD</Text>
              </View>
              <View style={styles.distMetric}>
                <Text style={styles.distMetricVal}>{dist.availableBeds}</Text>
                <Text style={styles.distMetricLbl}>Avail Beds</Text>
              </View>
              <View style={styles.distMetric}>
                <Text style={[styles.distMetricVal, { color: COLORS.primary }]}>{dist.approvedCount}</Text>
                <Text style={styles.distMetricLbl}>Approved</Text>
              </View>
            </View>
          </View>
        ))}

        {/* Monthly Trends */}
        {monthlyTrends.length > 0 && (
          <View style={{ marginTop: 16 }}>
            <Text style={styles.sectionHeading}>MONTHLY REPORTING TRENDS</Text>
            <View style={styles.trendCard}>
              {monthlyTrends.map((t, idx) => (
                <View key={idx} style={styles.trendRow}>
                  <View style={{ width: 110 }}>
                    <Text style={styles.trendPeriod}>{t.period}</Text>
                    <Text style={styles.trendTotal}>{t.total} filings</Text>
                  </View>
                  <View style={styles.trendBarContainer}>
                    <View style={styles.trendStatsRow}>
                      <Text style={[styles.trendPill, { color: COLORS.primary }]}>✓ {t.approved} Approved</Text>
                      <Text style={[styles.trendPill, { color: COLORS.accent }]}>⏳ {t.pending} Pending</Text>
                      {t.rejected > 0 && (
                        <Text style={[styles.trendPill, { color: COLORS.error }]}>✗ {t.rejected} Rejected</Text>
                      )}
                    </View>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Recent Submissions Feed */}
        <Text style={[styles.sectionHeading, { marginTop: 18 }]}>RECENT HOSPITAL SUBMISSIONS</Text>
        {recentSubmissions.map((rep) => (
          <TouchableOpacity
            key={rep.id}
            style={styles.recentItem}
            onPress={() => navigation.navigate('ReportDetail', { reportId: rep.id })}
            activeOpacity={0.8}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.recentHospName}>{rep.hospital?.name}</Text>
              <Text style={styles.recentMeta}>
                {rep.hospital?.district?.name} • {rep.reportingMonth} {rep.reportingYear}
              </Text>
            </View>
            <StatusBadge status={rep.status} />
          </TouchableOpacity>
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
  adminHeaderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    padding: 16,
    marginBottom: 16,
    ...SHADOWS.md,
  },
  adminAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  adminName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  adminDesig: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: 2,
  },
  adminGovt: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.75)',
    fontWeight: '600',
  },
  manageHospitalsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1.5,
    borderColor: COLORS.primary + '40',
    marginBottom: 16,
    ...SHADOWS.sm,
  },
  manageHospitalsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  manageIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  manageTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  manageSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  filterSection: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
    ...SHADOWS.sm,
  },
  filterTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textSecondary,
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  filterSubLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  chipsScroll: {
    marginBottom: 10,
  },
  chip: {
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.background,
    marginRight: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipSmall: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.background,
    marginRight: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  chipTextSmall: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  filterRow: {
    flexDirection: 'row',
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSecondary,
    letterSpacing: 0.8,
    marginBottom: 10,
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
  statePerformanceBox: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
    ...SHADOWS.sm,
  },
  perfBoxTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  perfGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  perfItem: {
    width: '50%',
    paddingVertical: 6,
  },
  perfVal: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.text,
  },
  perfLbl: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  districtCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
    ...SHADOWS.sm,
  },
  distTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  distName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  distHospCount: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  distBadge: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  distBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primary,
  },
  distMetricsRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.sm,
    padding: 8,
    justifyContent: 'space-around',
  },
  distMetric: {
    alignItems: 'center',
  },
  distMetricVal: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.text,
  },
  distMetricLbl: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  trendCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  trendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  trendPeriod: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  trendTotal: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  trendBarContainer: {
    flex: 1,
  },
  trendStatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  trendPill: {
    fontSize: 11,
    fontWeight: '700',
  },
  recentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
  },
  recentHospName: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  recentMeta: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
});
