import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  TextInput,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SHADOWS } from '../utils/theme';
import { Header } from '../components/Header';
import { StatusBadge } from '../components/StatusBadge';
import { Button } from '../components/Button';
import { ConfirmationModal } from '../components/ConfirmationModal';
import { useAuth } from '../context/AuthContext';
import { reportApi, approvalApi } from '../services/api';
import { notificationService } from '../services/notificationService';

export const ReportDetailScreen = ({ route, navigation }) => {
  const { reportId } = route.params;
  const { user } = useAuth();

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  // Approval / Rejection state
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [actionRemarks, setActionRemarks] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchReport = async () => {
    try {
      const res = await reportApi.getById(reportId);
      if (res.data && res.data.success) {
        setReport(res.data.report);
      }
    } catch (e) {
      console.warn('Error loading report details:', e);
      Alert.alert('Error', 'Unable to fetch report details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [reportId]);

  const handleApprove = async () => {
    setActionLoading(true);
    try {
      await approvalApi.approve(reportId, { remarks: actionRemarks || 'Report verified and approved.' });
      setShowApproveModal(false);
      setActionRemarks('');

      // Criterion 6: Working Local Notification with deep-link data
      await notificationService.sendLocalNotification({
        title: 'Report Approved ✓',
        body: `Report #${reportId.slice(0, 8).toUpperCase()} for ${report.hospital?.name} was officially approved.`,
        data: { reportId },
      });

      Alert.alert('Approved', 'Healthcare report approved successfully.');
      fetchReport();
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Approval failed.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!actionRemarks.trim()) {
      Alert.alert('Remarks Required', 'Please enter specific remarks explaining what needs to be corrected.');
      return;
    }

    setActionLoading(true);
    try {
      await approvalApi.reject(reportId, { remarks: actionRemarks.trim() });
      setShowRejectModal(false);
      setActionRemarks('');

      // Criterion 6: Working Local Notification with deep-link data
      await notificationService.sendLocalNotification({
        title: 'Correction Requested ⚠️',
        body: `Remarks sent for Report #${reportId.slice(0, 8).toUpperCase()}: "${actionRemarks.trim()}"`,
        data: { reportId },
      });

      Alert.alert('Correction Requested', 'Report returned to facility with your correction remarks.');
      fetchReport();
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Rejection failed.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading || !report) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading report details...</Text>
      </View>
    );
  }

  const isOfficerOrAdmin = user?.role === 'DISTRICT_OFFICER' || user?.role === 'SUPER_ADMIN';
  const canApproveOrReject = isOfficerOrAdmin && ['SUBMITTED', 'UNDER_REVIEW'].includes(report.status);
  const latestApproval = report.approvals?.[0];

  return (
    <View style={styles.container}>
      <Header
        title={`Report #${report.id.slice(0, 8).toUpperCase()}`}
        subtitle={`${report.reportingMonth} ${report.reportingYear}`}
        showNotification={false}
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Top Summary Card */}
        <View style={styles.summaryCard}>
          <View style={styles.topRow}>
            <View>
              <Text style={styles.hospitalName}>{report.hospital?.name}</Text>
              <Text style={styles.facilityMeta}>
                Code: {report.hospital?.facilityCode} • District: {report.hospital?.district?.name}
              </Text>
            </View>
            <StatusBadge status={report.status} />
          </View>

          <View style={styles.datesRow}>
            <Text style={styles.dateLabel}>
              Submitted: {report.submittedAt ? new Date(report.submittedAt).toLocaleString() : 'Draft Mode'}
            </Text>
          </View>

          {/* Rejection Remarks Warning if rejected */}
          {report.status === 'REJECTED' && latestApproval && (
            <View style={styles.rejectCard}>
              <View style={styles.rejectHeader}>
                <Ionicons name="alert-circle" size={18} color={COLORS.error} />
                <Text style={styles.rejectTitle}>Correction Requested by Reviewing Officer</Text>
              </View>
              <Text style={styles.rejectRemarks}>{latestApproval.remarks}</Text>
              <Text style={styles.rejectOfficer}>
                Officer: {latestApproval.officer?.name} ({latestApproval.officer?.employeeId})
              </Text>
            </View>
          )}

          {/* Approval confirmation badge */}
          {report.status === 'APPROVED' && latestApproval && (
            <View style={styles.approvedCard}>
              <View style={styles.approvedHeader}>
                <Ionicons name="checkmark-circle" size={18} color={COLORS.primary} />
                <Text style={styles.approvedTitle}>Officially Approved & Verified</Text>
              </View>
              <Text style={styles.approvedRemarks}>{latestApproval.remarks}</Text>
              <Text style={styles.approvedOfficer}>
                Approved by: {latestApproval.officer?.name} ({latestApproval.officer?.employeeId}) on{' '}
                {new Date(latestApproval.createdAt).toLocaleDateString()}
              </Text>
            </View>
          )}
        </View>

        {/* Section 2: Patient Statistics */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Ionicons name="people" size={18} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>Patient Statistics</Text>
          </View>
          <View style={styles.grid}>
            <View style={styles.gridItem}>
              <Text style={styles.gridVal}>{report.opdPatients?.toLocaleString()}</Text>
              <Text style={styles.gridLbl}>OPD Patients</Text>
            </View>
            <View style={styles.gridItem}>
              <Text style={styles.gridVal}>{report.ipdAdmissions?.toLocaleString()}</Text>
              <Text style={styles.gridLbl}>IPD Admissions</Text>
            </View>
            <View style={styles.gridItem}>
              <Text style={styles.gridVal}>{report.emergencyCases?.toLocaleString()}</Text>
              <Text style={styles.gridLbl}>Emergency Cases</Text>
            </View>
            <View style={styles.gridItem}>
              <Text style={styles.gridVal}>{report.discharges?.toLocaleString()}</Text>
              <Text style={styles.gridLbl}>Discharges</Text>
            </View>
            <View style={styles.gridItem}>
              <Text style={[styles.gridVal, { color: COLORS.error }]}>{report.deaths}</Text>
              <Text style={styles.gridLbl}>Total Deaths</Text>
            </View>
          </View>
        </View>

        {/* Section 3: Maternal & Child Healthcare */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Ionicons name="heart" size={18} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>Maternal & Child Healthcare</Text>
          </View>
          <View style={styles.grid}>
            <View style={styles.gridItem}>
              <Text style={styles.gridVal}>{report.pregnanciesRegistered?.toLocaleString()}</Text>
              <Text style={styles.gridLbl}>Pregnancies Registered</Text>
            </View>
            <View style={styles.gridItem}>
              <Text style={styles.gridVal}>{report.antenatalCheckups?.toLocaleString()}</Text>
              <Text style={styles.gridLbl}>Antenatal Checkups</Text>
            </View>
            <View style={styles.gridItem}>
              <Text style={styles.gridVal}>{report.institutionalDeliveries?.toLocaleString()}</Text>
              <Text style={styles.gridLbl}>Institutional Deliveries</Text>
            </View>
            <View style={styles.gridItem}>
              <Text style={styles.gridVal}>{report.immunizations?.toLocaleString()}</Text>
              <Text style={styles.gridLbl}>Immunizations</Text>
            </View>
          </View>
        </View>

        {/* Section 4: Healthcare Infrastructure */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Ionicons name="bed" size={18} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>Healthcare Infrastructure & Beds</Text>
          </View>
          <View style={styles.grid}>
            <View style={styles.gridItem}>
              <Text style={styles.gridVal}>{report.totalBeds}</Text>
              <Text style={styles.gridLbl}>Total Beds Capacity</Text>
            </View>
            <View style={styles.gridItem}>
              <Text style={styles.gridVal}>{report.occupiedBeds}</Text>
              <Text style={styles.gridLbl}>Occupied Beds</Text>
            </View>
            <View style={styles.gridItem}>
              <Text style={[styles.gridVal, { color: COLORS.primary }]}>{report.availableBeds}</Text>
              <Text style={styles.gridLbl}>Available Beds</Text>
            </View>
            <View style={styles.gridItem}>
              <Text style={styles.gridVal}>{report.doctors}</Text>
              <Text style={styles.gridLbl}>Active Doctors</Text>
            </View>
            <View style={styles.gridItem}>
              <Text style={styles.gridVal}>{report.nurses}</Text>
              <Text style={styles.gridLbl}>Nurses</Text>
            </View>
            <View style={styles.gridItem}>
              <Text style={styles.gridVal}>{report.equipmentAvailable}</Text>
              <Text style={styles.gridLbl}>Medical Equipment</Text>
            </View>
          </View>
        </View>

        {/* Section 5: Government Health Schemes */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Ionicons name="ribbon" size={18} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>Government Health Schemes</Text>
          </View>
          <View style={styles.grid}>
            <View style={styles.gridItem}>
              <Text style={styles.gridVal}>{report.beneficiariesRegistered?.toLocaleString()}</Text>
              <Text style={styles.gridLbl}>Beneficiaries Registered</Text>
            </View>
            <View style={styles.gridItem}>
              <Text style={styles.gridVal}>{report.beneficiariesTreated?.toLocaleString()}</Text>
              <Text style={styles.gridLbl}>Beneficiaries Treated</Text>
            </View>
            <View style={styles.gridItem}>
              <Text style={styles.gridVal}>{report.applicationsProcessed}</Text>
              <Text style={styles.gridLbl}>Processed</Text>
            </View>
            <View style={styles.gridItem}>
              <Text style={styles.gridVal}>{report.pendingApplications}</Text>
              <Text style={styles.gridLbl}>Pending</Text>
            </View>
          </View>
        </View>

        {/* Audit History Timeline */}
        {report.history?.length > 0 && (
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Ionicons name="time" size={18} color={COLORS.textSecondary} />
              <Text style={styles.sectionTitle}>Audit Trail & History</Text>
            </View>
            {report.history.map((h, idx) => (
              <View key={h.id || idx} style={styles.historyItem}>
                <View style={styles.historyDot} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.historyStatus}>
                    Status: <Text style={{ fontWeight: '700' }}>{h.newStatus}</Text> (was {h.previousStatus})
                  </Text>
                  {h.remarks && <Text style={styles.historyRemarks}>{h.remarks}</Text>}
                  <Text style={styles.historyMeta}>
                    By {h.user?.name || 'Officer'} • {new Date(h.createdAt).toLocaleString()}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Action Controls */}
        {canApproveOrReject ? (
          <View style={styles.officerActions}>
            <Button
              title="Approve Report"
              variant="primary"
              onPress={() => setShowApproveModal(true)}
              icon="checkmark-circle"
              style={{ flex: 1, marginRight: 8 }}
            />
            <Button
              title="Request Corrections"
              variant="danger"
              onPress={() => setShowRejectModal(true)}
              icon="close-circle"
              style={{ flex: 1 }}
            />
          </View>
        ) : report.status === 'REJECTED' && user?.role === 'HOSPITAL_STAFF' ? (
          <Button
            title="Edit & Resubmit Corrections"
            variant="primary"
            onPress={() => navigation.navigate('DataEntry', { report })}
            icon="create"
            style={{ marginTop: 12 }}
          />
        ) : report.status === 'DRAFT' && user?.role === 'HOSPITAL_STAFF' ? (
          <Button
            title="Continue Editing Draft"
            variant="primary"
            onPress={() => navigation.navigate('DataEntry', { report })}
            icon="create"
            style={{ marginTop: 12 }}
          />
        ) : null}
      </ScrollView>

      {/* Approve Modal */}
      <ConfirmationModal
        visible={showApproveModal}
        title="Approve Healthcare Report"
        message={`Confirm regulatory approval for ${report.hospital?.name} (${report.reportingMonth} ${report.reportingYear}).`}
        confirmText="Approve"
        confirmVariant="primary"
        icon="checkmark-done"
        loading={actionLoading}
        onConfirm={handleApprove}
        onCancel={() => setShowApproveModal(false)}
      >
        <TextInput
          style={styles.remarksInput}
          placeholder="Optional approval remarks (e.g. verified registers)..."
          value={actionRemarks}
          onChangeText={setActionRemarks}
          multiline
          placeholderTextColor={COLORS.textMuted}
        />
      </ConfirmationModal>

      {/* Reject Modal */}
      <ConfirmationModal
        visible={showRejectModal}
        title="Request Corrections (Reject)"
        message={`State required corrections for ${report.hospital?.name}. Remarks are mandatory.`}
        confirmText="Send Correction Request"
        confirmVariant="danger"
        icon="alert-circle"
        iconColor={COLORS.error}
        loading={actionLoading}
        onConfirm={handleReject}
        onCancel={() => setShowRejectModal(false)}
      >
        <TextInput
          style={[styles.remarksInput, { borderColor: COLORS.error }]}
          placeholder="Mandatory: Specify what discrepancies must be corrected..."
          value={actionRemarks}
          onChangeText={setActionRemarks}
          multiline
          placeholderTextColor={COLORS.textMuted}
        />
      </ConfirmationModal>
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
  summaryCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
    ...SHADOWS.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  hospitalName: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
    maxWidth: 220,
  },
  facilityMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  datesRow: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  dateLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  rejectCard: {
    backgroundColor: COLORS.errorLight,
    padding: 12,
    borderRadius: RADIUS.md,
    marginTop: 12,
    borderWidth: 1,
    borderColor: COLORS.error + '40',
  },
  rejectHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  rejectTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.error,
    marginLeft: 6,
  },
  rejectRemarks: {
    fontSize: 12,
    color: COLORS.text,
    lineHeight: 16,
  },
  rejectOfficer: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  approvedCard: {
    backgroundColor: COLORS.primaryLight,
    padding: 12,
    borderRadius: RADIUS.md,
    marginTop: 12,
    borderWidth: 1,
    borderColor: COLORS.primary + '40',
  },
  approvedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  approvedTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
    marginLeft: 6,
  },
  approvedRemarks: {
    fontSize: 12,
    color: COLORS.text,
    lineHeight: 16,
  },
  approvedOfficer: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
    ...SHADOWS.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    marginLeft: 8,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
  },
  gridItem: {
    width: '50%',
    padding: 6,
  },
  gridVal: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  gridLbl: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  historyDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
    marginTop: 5,
    marginRight: 10,
  },
  historyStatus: {
    fontSize: 12,
    color: COLORS.text,
  },
  historyRemarks: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
    marginTop: 2,
  },
  historyMeta: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  officerActions: {
    flexDirection: 'row',
    marginTop: 10,
  },
  remarksInput: {
    width: '100%',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 10,
    fontSize: 13,
    color: COLORS.text,
    minHeight: 70,
    textAlignVertical: 'top',
  },
});
