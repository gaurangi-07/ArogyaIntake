import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SHADOWS } from '../utils/theme';
import { Header } from '../components/Header';
import { StatusBadge } from '../components/StatusBadge';
import { reportApi } from '../services/api';

const STATUS_TABS = [
  { key: 'ALL', label: 'All' },
  { key: 'SUBMITTED', label: 'Submitted' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'REJECTED', label: 'Rejected' },
  { key: 'DRAFT', label: 'Drafts' },
];

export const MyReportsScreen = ({ navigation }) => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchReports = useCallback(async () => {
    try {
      const params = {};
      if (activeTab !== 'ALL') params.status = activeTab;
      if (searchQuery) params.search = searchQuery;

      const res = await reportApi.getAll(params);
      if (res.data && res.data.success) {
        setReports(res.data.reports);
      }
    } catch (e) {
      console.warn('Error fetching reports:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeTab, searchQuery]);

  useEffect(() => {
    fetchReports();
    const unsubscribe = navigation.addListener('focus', () => {
      fetchReports();
    });
    return unsubscribe;
  }, [navigation, fetchReports]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchReports();
  };

  const renderReportCard = ({ item }) => {
    const isApproved = item.status === 'APPROVED';
    const isDraft = item.status === 'DRAFT';
    const isRejected = item.status === 'REJECTED';
    const latestApproval = item.approvals?.[0];

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate('ReportDetail', { reportId: item.id })}
        activeOpacity={0.8}
      >
        <View style={styles.cardTopRow}>
          <View style={styles.monthBadge}>
            <Text style={styles.monthText}>{item.reportingMonth}</Text>
            <Text style={styles.yearText}>{item.reportingYear}</Text>
          </View>
          <View style={styles.cardTopRight}>
            <StatusBadge status={item.status} />
            <Text style={styles.reportIdText}>#{item.id.slice(0, 8).toUpperCase()}</Text>
          </View>
        </View>

        {/* Facility Name (if admin or district officer viewing) */}
        {item.hospital?.name && (
          <Text style={styles.hospitalName} numberOfLines={1}>
            {item.hospital.name}
          </Text>
        )}

        {/* Metrics Grid */}
        <View style={styles.metricsRow}>
          <View style={styles.metricItem}>
            <Text style={styles.metricVal}>{item.opdPatients?.toLocaleString() ?? 0}</Text>
            <Text style={styles.metricLbl}>OPD</Text>
          </View>
          <View style={styles.metricDivider} />
          <View style={styles.metricItem}>
            <Text style={styles.metricVal}>{item.ipdAdmissions?.toLocaleString() ?? 0}</Text>
            <Text style={styles.metricLbl}>IPD</Text>
          </View>
          <View style={styles.metricDivider} />
          <View style={styles.metricItem}>
            <Text style={styles.metricVal}>{item.availableBeds ?? 0}</Text>
            <Text style={styles.metricLbl}>Avail Beds</Text>
          </View>
          <View style={styles.metricDivider} />
          <View style={styles.metricItem}>
            <Text style={styles.metricVal}>{item.institutionalDeliveries ?? 0}</Text>
            <Text style={styles.metricLbl}>Deliveries</Text>
          </View>
        </View>

        {/* Rejection remarks warning banner */}
        {isRejected && latestApproval?.remarks && (
          <View style={styles.rejectionNotice}>
            <Ionicons name="warning" size={16} color={COLORS.error} style={{ marginRight: 6 }} />
            <Text style={styles.rejectionText} numberOfLines={2}>
              Officer remarks: {latestApproval.remarks}
            </Text>
          </View>
        )}

        {/* Footer Actions */}
        <View style={styles.cardFooter}>
          <Text style={styles.dateText}>
            {item.submittedAt
              ? `Submitted: ${new Date(item.submittedAt).toLocaleDateString()}`
              : `Created: ${new Date(item.createdAt).toLocaleDateString()}`}
          </Text>

          <View style={styles.actionButtonsRow}>
            {isDraft && (
              <TouchableOpacity
                style={styles.editBtn}
                onPress={() => navigation.navigate('DataEntry', { report: item })}
              >
                <Ionicons name="pencil" size={13} color={COLORS.primary} style={{ marginRight: 4 }} />
                <Text style={styles.editBtnText}>Edit Draft</Text>
              </TouchableOpacity>
            )}

            {isRejected && (
              <TouchableOpacity
                style={styles.correctBtn}
                onPress={() => navigation.navigate('DataEntry', { report: item })}
              >
                <Ionicons name="refresh" size={13} color="#FFFFFF" style={{ marginRight: 4 }} />
                <Text style={styles.correctBtnText}>Correct & Resubmit</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={styles.detailsBtn}
              onPress={() => navigation.navigate('ReportDetail', { reportId: item.id })}
            >
              <Text style={styles.detailsBtnText}>Details</Text>
              <Ionicons name="chevron-forward" size={14} color={COLORS.primary} />
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <Header
        title="Performance Reports"
        subtitle="Healthcare Submissions & Status"
        showNotification={false}
      />

      {/* Search Input */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={18} color={COLORS.textSecondary} style={{ marginRight: 8 }} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by hospital name or code..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholderTextColor={COLORS.textMuted}
        />
        {searchQuery ? (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={18} color={COLORS.textSecondary} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Filter Tabs */}
      <View style={styles.tabsContainer}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={STATUS_TABS}
          keyExtractor={(item) => item.key}
          contentContainerStyle={{ paddingHorizontal: 16 }}
          renderItem={({ item }) => {
            const selected = activeTab === item.key;
            return (
              <TouchableOpacity
                style={[styles.tab, selected && styles.tabActive]}
                onPress={() => setActiveTab(item.key)}
              >
                <Text style={[styles.tabText, selected && styles.tabTextActive]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {/* Reports List */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Fetching submitted reports...</Text>
        </View>
      ) : (
        <FlatList
          data={reports}
          keyExtractor={(item) => item.id}
          renderItem={renderReportCard}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="file-tray-outline" size={48} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No Reports Found</Text>
              <Text style={styles.emptySub}>
                {activeTab !== 'ALL'
                  ? `No reports found matching status filter '${activeTab}'.`
                  : 'No healthcare performance reports submitted yet.'}
              </Text>
            </View>
          }
        />
      )}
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
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
    paddingHorizontal: 12,
    height: 42,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: COLORS.text,
  },
  tabsContainer: {
    paddingVertical: 6,
    backgroundColor: COLORS.background,
  },
  tab: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    marginRight: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tabActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  tabTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
    ...SHADOWS.sm,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  monthBadge: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  monthText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primary,
  },
  yearText: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.primaryDark,
  },
  cardTopRight: {
    alignItems: 'flex-end',
  },
  reportIdText: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 3,
    fontWeight: '600',
  },
  hospitalName: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
  },
  metricsRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'space-around',
    marginBottom: 10,
  },
  metricItem: {
    alignItems: 'center',
    flex: 1,
  },
  metricVal: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  metricLbl: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  metricDivider: {
    width: 1,
    height: 20,
    backgroundColor: COLORS.border,
  },
  rejectionNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.errorLight,
    padding: 8,
    borderRadius: RADIUS.md,
    marginBottom: 10,
  },
  rejectionText: {
    fontSize: 11,
    color: COLORS.error,
    fontWeight: '600',
    flex: 1,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  dateText: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
    marginRight: 8,
  },
  editBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
  correctBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.error,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
    marginRight: 8,
  },
  correctBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  detailsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailsBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
    marginRight: 2,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 12,
  },
  emptySub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
  },
});
