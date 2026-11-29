import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SHADOWS } from '../utils/theme';
import { Header } from '../components/Header';
import { InputField } from '../components/InputField';
import { Button } from '../components/Button';
import { ConfirmationModal } from '../components/ConfirmationModal';
import { DocumentAttachmentCard } from '../components/DocumentAttachmentCard';
import { ActionLifecycleModal } from '../components/ActionLifecycleModal';
import { useAuth } from '../context/AuthContext';
import { reportApi } from '../services/api';
import { offlineStorage } from '../services/offlineStorage';
import { notificationService } from '../services/notificationService';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const YEARS = [2024, 2025, 2026];

const SECTIONS = [
  { id: 1, title: 'Facility Info', icon: 'business-outline' },
  { id: 2, title: 'Patients', icon: 'people-outline' },
  { id: 3, title: 'MCH', icon: 'heart-outline' },
  { id: 4, title: 'Infrastructure', icon: 'bed-outline' },
  { id: 5, title: 'Schemes', icon: 'ribbon-outline' },
  { id: 6, title: 'Evidence', icon: 'camera-outline' },
];

export const DataEntryScreen = ({ navigation, route }) => {
  const { user } = useAuth();
  const editReport = route.params?.report || null;

  const [currentStep, setCurrentStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Real-time Action Lifecycle State
  const [showLifecycleModal, setShowLifecycleModal] = useState(false);
  const [lifecycleStage, setLifecycleStage] = useState('validating');
  const [lifecycleError, setLifecycleError] = useState('');

  // Form State
  const [formData, setFormData] = useState({
    // Section 1: Facility Info
    reportingMonth: 'November',
    reportingYear: 2024,

    // Section 2: Patient Statistics
    opdPatients: '',
    ipdAdmissions: '',
    emergencyCases: '',
    discharges: '',
    deaths: '',

    // Section 3: Maternal & Child Healthcare
    pregnanciesRegistered: '',
    antenatalCheckups: '',
    institutionalDeliveries: '',
    immunizations: '',

    // Section 4: Healthcare Infrastructure
    totalBeds: '',
    occupiedBeds: '',
    availableBeds: '0',
    doctors: '',
    nurses: '',
    equipmentAvailable: '',

    // Section 5: Schemes
    beneficiariesRegistered: '',
    beneficiariesTreated: '',
    applicationsProcessed: '',
    pendingApplications: '',

    // Section 6: Evidence Media (Hardware Camera/Gallery)
    documentEvidence: null,
  });

  const [errors, setErrors] = useState({});

  // Prefill if editing draft/rejected report
  useEffect(() => {
    if (editReport) {
      setFormData({
        reportingMonth: editReport.reportingMonth || 'November',
        reportingYear: editReport.reportingYear || 2024,
        opdPatients: String(editReport.opdPatients ?? ''),
        ipdAdmissions: String(editReport.ipdAdmissions ?? ''),
        emergencyCases: String(editReport.emergencyCases ?? ''),
        discharges: String(editReport.discharges ?? ''),
        deaths: String(editReport.deaths ?? ''),
        pregnanciesRegistered: String(editReport.pregnanciesRegistered ?? ''),
        antenatalCheckups: String(editReport.antenatalCheckups ?? ''),
        institutionalDeliveries: String(editReport.institutionalDeliveries ?? ''),
        immunizations: String(editReport.immunizations ?? ''),
        totalBeds: String(editReport.totalBeds ?? ''),
        occupiedBeds: String(editReport.occupiedBeds ?? ''),
        availableBeds: String(editReport.availableBeds ?? '0'),
        doctors: String(editReport.doctors ?? ''),
        nurses: String(editReport.nurses ?? ''),
        equipmentAvailable: String(editReport.equipmentAvailable ?? ''),
        beneficiariesRegistered: String(editReport.beneficiariesRegistered ?? ''),
        beneficiariesTreated: String(editReport.beneficiariesTreated ?? ''),
        applicationsProcessed: String(editReport.applicationsProcessed ?? ''),
        pendingApplications: String(editReport.pendingApplications ?? ''),
        documentEvidence: editReport.documentEvidence || null,
      });
    }
  }, [editReport]);

  const updateField = (key, val) => {
    const cleanVal = val.replace(/[^0-9]/g, '');

    setFormData((prev) => {
      const updated = { ...prev, [key]: cleanVal };

      if (key === 'totalBeds' || key === 'occupiedBeds') {
        const total = parseInt(key === 'totalBeds' ? cleanVal : prev.totalBeds, 10) || 0;
        const occupied = parseInt(key === 'occupiedBeds' ? cleanVal : prev.occupiedBeds, 10) || 0;
        updated.availableBeds = String(Math.max(0, total - occupied));
      }

      return updated;
    });

    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: null }));
    }
  };

  const validateStep = (step) => {
    const errs = {};

    if (step === 1) {
      if (!formData.reportingMonth) errs.reportingMonth = 'Select reporting month';
      if (!formData.reportingYear) errs.reportingYear = 'Select reporting year';
    } else if (step === 2) {
      if (!formData.opdPatients) errs.opdPatients = 'OPD Patients count is required';
      if (!formData.ipdAdmissions) errs.ipdAdmissions = 'IPD Admissions count is required';
      if (!formData.emergencyCases) errs.emergencyCases = 'Emergency cases count is required';
      if (!formData.discharges) errs.discharges = 'Discharges count is required';
      if (!formData.deaths) errs.deaths = 'Deaths count is required';
    } else if (step === 3) {
      if (!formData.pregnanciesRegistered) errs.pregnanciesRegistered = 'Field required';
      if (!formData.antenatalCheckups) errs.antenatalCheckups = 'Field required';
      if (!formData.institutionalDeliveries) errs.institutionalDeliveries = 'Field required';
      if (!formData.immunizations) errs.immunizations = 'Field required';
    } else if (step === 4) {
      if (!formData.totalBeds) errs.totalBeds = 'Total beds capacity is required';
      if (!formData.occupiedBeds) errs.occupiedBeds = 'Occupied beds count is required';
      const total = parseInt(formData.totalBeds, 10) || 0;
      const occupied = parseInt(formData.occupiedBeds, 10) || 0;
      if (occupied > total) {
        errs.occupiedBeds = 'Occupied beds cannot exceed total beds capacity';
      }
      if (!formData.doctors) errs.doctors = 'Doctors count is required';
      if (!formData.nurses) errs.nurses = 'Nurses count is required';
    } else if (step === 5) {
      if (!formData.beneficiariesRegistered) errs.beneficiariesRegistered = 'Field required';
      if (!formData.beneficiariesTreated) errs.beneficiariesTreated = 'Field required';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      if (currentStep < 6) {
        setCurrentStep(currentStep + 1);
      } else {
        setShowConfirmModal(true);
      }
    }
  };

  const handlePrev = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const buildPayload = (status) => {
    return {
      hospitalId: user?.hospitalId,
      reportingMonth: formData.reportingMonth,
      reportingYear: parseInt(formData.reportingYear, 10),
      opdPatients: parseInt(formData.opdPatients, 10) || 0,
      ipdAdmissions: parseInt(formData.ipdAdmissions, 10) || 0,
      emergencyCases: parseInt(formData.emergencyCases, 10) || 0,
      discharges: parseInt(formData.discharges, 10) || 0,
      deaths: parseInt(formData.deaths, 10) || 0,
      pregnanciesRegistered: parseInt(formData.pregnanciesRegistered, 10) || 0,
      antenatalCheckups: parseInt(formData.antenatalCheckups, 10) || 0,
      institutionalDeliveries: parseInt(formData.institutionalDeliveries, 10) || 0,
      immunizations: parseInt(formData.immunizations, 10) || 0,
      totalBeds: parseInt(formData.totalBeds, 10) || 0,
      occupiedBeds: parseInt(formData.occupiedBeds, 10) || 0,
      availableBeds: parseInt(formData.availableBeds, 10) || 0,
      doctors: parseInt(formData.doctors, 10) || 0,
      nurses: parseInt(formData.nurses, 10) || 0,
      equipmentAvailable: parseInt(formData.equipmentAvailable, 10) || 0,
      beneficiariesRegistered: parseInt(formData.beneficiariesRegistered, 10) || 0,
      beneficiariesTreated: parseInt(formData.beneficiariesTreated, 10) || 0,
      applicationsProcessed: parseInt(formData.applicationsProcessed, 10) || 0,
      pendingApplications: parseInt(formData.pendingApplications, 10) || 0,
      documentEvidence: formData.documentEvidence,
      status,
    };
  };

  const handleSaveDraft = async () => {
    setSavingDraft(true);
    const payload = buildPayload('DRAFT');

    try {
      if (editReport?.id) {
        await reportApi.update(editReport.id, payload);
      } else {
        await reportApi.create(payload);
      }
      Alert.alert('Draft Saved', 'Your healthcare report draft has been saved successfully.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      console.warn('Network failed to save draft online, storing locally:', err);
      await offlineStorage.saveDraft(payload);
      Alert.alert(
        'Draft Saved Locally (Offline)',
        'Network server unreachable. Report draft is safely saved on this device and will sync when online.',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } finally {
      setSavingDraft(false);
    }
  };

  // Track In-Flight Action Lifecycle: Validating -> Snapshot -> Transmitting -> Dispatching -> Success/Failed
  const handleFinalSubmit = async () => {
    setShowConfirmModal(false);
    setShowLifecycleModal(true);
    setLifecycleStage('validating');
    setLifecycleError('');

    const payload = buildPayload('SUBMITTED');

    try {
      // Step 1: Validation
      await new Promise((r) => setTimeout(r, 600));

      // Step 2: Local Snapshot
      setLifecycleStage('snapshot');
      await offlineStorage.saveDraft({ ...payload, syncStatus: 'IN_FLIGHT' });
      await new Promise((r) => setTimeout(r, 600));

      // Step 3: Remote Transmission
      setLifecycleStage('transmitting');
      let resultReport;
      if (editReport?.id) {
        const res = await reportApi.update(editReport.id, payload);
        resultReport = res.data.report;
        await reportApi.submit(editReport.id);
      } else {
        const res = await reportApi.create(payload);
        resultReport = res.data.report;
      }

      // Step 4: Dispatching Notifications
      setLifecycleStage('dispatching');
      await new Promise((r) => setTimeout(r, 500));

      // Trigger OS-level notification on device
      await notificationService.sendLocalNotification({
        title: 'Report Submitted ✓',
        body: `Report #${resultReport.id.slice(0, 8).toUpperCase()} for ${formData.reportingMonth} ${formData.reportingYear} dispatched to CDMO.`,
        data: { reportId: resultReport.id },
      });

      setLifecycleStage('success');
      await new Promise((r) => setTimeout(r, 500));
      setShowLifecycleModal(false);

      navigation.replace('SubmissionSuccess', {
        reportId: resultReport?.id || 'HDIMS-2024-NEW',
        reportingMonth: formData.reportingMonth,
        reportingYear: formData.reportingYear,
        submittedAt: new Date().toISOString(),
      });
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Submission failed';
      setLifecycleStage('failed');
      setLifecycleError(msg);
    }
  };

  const handleSaveOfflineFromLifecycle = async () => {
    const payload = buildPayload('DRAFT');
    await offlineStorage.saveDraft(payload);
    setShowLifecycleModal(false);
    Alert.alert('Saved Offline', 'Report safely cached on device. It will automatically sync when online.');
    navigation.goBack();
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <Header
        title={editReport ? 'Update Report' : 'Healthcare Data Entry'}
        subtitle={`Section ${currentStep} of 6: ${SECTIONS[currentStep - 1].title}`}
        showNotification={false}
      />

      {/* Progress Step Bar */}
      <View style={styles.stepProgressBar}>
        {SECTIONS.map((sec) => {
          const isActive = sec.id === currentStep;
          const isDone = sec.id < currentStep;
          return (
            <TouchableOpacity
              key={sec.id}
              style={[
                styles.stepItem,
                isActive && styles.stepItemActive,
                isDone && styles.stepItemDone,
              ]}
              onPress={() => setCurrentStep(sec.id)}
            >
              <View
                style={[
                  styles.stepCircle,
                  isActive && styles.stepCircleActive,
                  isDone && styles.stepCircleDone,
                ]}
              >
                {isDone ? (
                  <Ionicons name="checkmark" size={11} color="#FFF" />
                ) : (
                  <Text style={[styles.stepNum, isActive && styles.stepNumActive]}>
                    {sec.id}
                  </Text>
                )}
              </View>
              <Text
                style={[
                  styles.stepLabel,
                  isActive && styles.stepLabelActive,
                  isDone && styles.stepLabelDone,
                ]}
                numberOfLines={1}
              >
                {sec.title}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* SECTION 1: Hospital Information */}
        {currentStep === 1 && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="business" size={20} color={COLORS.primary} style={{ marginRight: 8 }} />
              <Text style={styles.cardTitle}>Section 1: Hospital Information</Text>
            </View>

            <InputField
              label="Hospital Name"
              value={user?.hospital?.name || 'Lok Nayak Hospital (LNJP)'}
              editable={false}
              icon="business-outline"
              helperText="Automatically populated based on logged-in facility."
            />

            <InputField
              label="Facility ID"
              value={user?.hospital?.facilityCode || 'DL-HOS-001'}
              editable={false}
              icon="barcode-outline"
            />

            <InputField
              label="District"
              value={user?.hospital?.district?.name || user?.district?.name || 'Central Delhi'}
              editable={false}
              icon="map-outline"
            />

            <Text style={styles.inputGroupLabel}>Reporting Period *</Text>
            
            <Text style={styles.fieldSubLabel}>Select Month:</Text>
            <View style={styles.chipsContainer}>
              {MONTHS.map((m) => {
                const selected = formData.reportingMonth === m;
                return (
                  <TouchableOpacity
                    key={m}
                    style={[styles.chip, selected && styles.chipSelected]}
                    onPress={() => setFormData({ ...formData, reportingMonth: m })}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                      {m.slice(0, 3)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.fieldSubLabel, { marginTop: 12 }]}>Select Year:</Text>
            <View style={styles.chipsContainer}>
              {YEARS.map((y) => {
                const selected = formData.reportingYear === y;
                return (
                  <TouchableOpacity
                    key={y}
                    style={[styles.chip, selected && styles.chipSelected]}
                    onPress={() => setFormData({ ...formData, reportingYear: y })}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                      {y}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* SECTION 2: Patient Statistics */}
        {currentStep === 2 && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="people" size={20} color={COLORS.primary} style={{ marginRight: 8 }} />
              <Text style={styles.cardTitle}>Section 2: Patient Statistics</Text>
            </View>

            <InputField
              label="Total OPD Patients"
              value={formData.opdPatients}
              onChangeText={(v) => updateField('opdPatients', v)}
              placeholder="e.g. 15400"
              numeric
              required
              icon="body-outline"
              error={errors.opdPatients}
              helperText="Count of outpatients registered in reporting month."
            />

            <InputField
              label="Total IPD Admissions"
              value={formData.ipdAdmissions}
              onChangeText={(v) => updateField('ipdAdmissions', v)}
              placeholder="e.g. 2100"
              numeric
              required
              icon="bed-outline"
              error={errors.ipdAdmissions}
              helperText="Inpatients admitted during this period."
            />

            <InputField
              label="Emergency Cases Handled"
              value={formData.emergencyCases}
              onChangeText={(v) => updateField('emergencyCases', v)}
              placeholder="e.g. 980"
              numeric
              required
              icon="warning-outline"
              error={errors.emergencyCases}
            />

            <InputField
              label="Total Discharges"
              value={formData.discharges}
              onChangeText={(v) => updateField('discharges', v)}
              placeholder="e.g. 1950"
              numeric
              required
              icon="exit-outline"
              error={errors.discharges}
            />

            <InputField
              label="Total Inpatient Deaths"
              value={formData.deaths}
              onChangeText={(v) => updateField('deaths', v)}
              placeholder="e.g. 42"
              numeric
              required
              icon="pulse-outline"
              error={errors.deaths}
              helperText="Total reported clinical deaths in IPD."
            />
          </View>
        )}

        {/* SECTION 3: Maternal & Child Healthcare */}
        {currentStep === 3 && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="heart" size={20} color={COLORS.primary} style={{ marginRight: 8 }} />
              <Text style={styles.cardTitle}>Section 3: Maternal & Child Healthcare</Text>
            </View>

            <InputField
              label="Pregnancies Registered"
              value={formData.pregnanciesRegistered}
              onChangeText={(v) => updateField('pregnanciesRegistered', v)}
              placeholder="e.g. 680"
              numeric
              required
              icon="heart-circle-outline"
              error={errors.pregnanciesRegistered}
            />

            <InputField
              label="Antenatal Checkups (ANC)"
              value={formData.antenatalCheckups}
              onChangeText={(v) => updateField('antenatalCheckups', v)}
              placeholder="e.g. 1720"
              numeric
              required
              icon="medkit-outline"
              error={errors.antenatalCheckups}
              helperText="Total ANC visits recorded in facility."
            />

            <InputField
              label="Institutional Deliveries"
              value={formData.institutionalDeliveries}
              onChangeText={(v) => updateField('institutionalDeliveries', v)}
              placeholder="e.g. 460"
              numeric
              required
              icon="home-outline"
              error={errors.institutionalDeliveries}
            />

            <InputField
              label="Child Immunizations Administered"
              value={formData.immunizations}
              onChangeText={(v) => updateField('immunizations', v)}
              placeholder="e.g. 2100"
              numeric
              required
              icon="shield-checkmark-outline"
              error={errors.immunizations}
              helperText="Includes BCG, DPT, Polio, and Measles doses."
            />
          </View>
        )}

        {/* SECTION 4: Healthcare Infrastructure */}
        {currentStep === 4 && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="bed" size={20} color={COLORS.primary} style={{ marginRight: 8 }} />
              <Text style={styles.cardTitle}>Section 4: Healthcare Infrastructure</Text>
            </View>

            <InputField
              label="Total Hospital Beds Capacity"
              value={formData.totalBeds}
              onChangeText={(v) => updateField('totalBeds', v)}
              placeholder="e.g. 2000"
              numeric
              required
              icon="grid-outline"
              error={errors.totalBeds}
            />

            <InputField
              label="Occupied Beds"
              value={formData.occupiedBeds}
              onChangeText={(v) => updateField('occupiedBeds', v)}
              placeholder="e.g. 1650"
              numeric
              required
              icon="bed-outline"
              error={errors.occupiedBeds}
              helperText="Cannot exceed total bed capacity."
            />

            {/* Computed Available Beds Banner */}
            <View style={styles.computedBanner}>
              <View style={styles.computedHeader}>
                <Ionicons name="calculator-outline" size={16} color={COLORS.primary} />
                <Text style={styles.computedTitle}>Calculated Available Beds</Text>
              </View>
              <Text style={styles.computedValue}>{formData.availableBeds}</Text>
              <Text style={styles.computedSub}>
                Formula: Total Beds ({formData.totalBeds || 0}) - Occupied Beds ({formData.occupiedBeds || 0})
              </Text>
            </View>

            <InputField
              label="Number of Active Doctors"
              value={formData.doctors}
              onChangeText={(v) => updateField('doctors', v)}
              placeholder="e.g. 450"
              numeric
              required
              icon="person-outline"
              error={errors.doctors}
            />

            <InputField
              label="Number of Nurses / Nursing Staff"
              value={formData.nurses}
              onChangeText={(v) => updateField('nurses', v)}
              placeholder="e.g. 820"
              numeric
              required
              icon="people-outline"
              error={errors.nurses}
            />

            <InputField
              label="Available Functional Medical Equipment"
              value={formData.equipmentAvailable}
              onChangeText={(v) => updateField('equipmentAvailable', v)}
              placeholder="e.g. 195"
              numeric
              icon="hardware-chip-outline"
              helperText="Verified functional ventilators, dialysis, and ICU monitors."
            />
          </View>
        )}

        {/* SECTION 5: Government Health Schemes */}
        {currentStep === 5 && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="ribbon" size={20} color={COLORS.primary} style={{ marginRight: 8 }} />
              <Text style={styles.cardTitle}>Section 5: Government Health Schemes</Text>
            </View>

            <InputField
              label="Total Beneficiaries Registered"
              value={formData.beneficiariesRegistered}
              onChangeText={(v) => updateField('beneficiariesRegistered', v)}
              placeholder="e.g. 3850"
              numeric
              required
              icon="card-outline"
              error={errors.beneficiariesRegistered}
              helperText="Delhi Arogya Kosh & Delhi State Health Schemes."
            />

            <InputField
              label="Beneficiaries Treated Under Schemes"
              value={formData.beneficiariesTreated}
              onChangeText={(v) => updateField('beneficiariesTreated', v)}
              placeholder="e.g. 3400"
              numeric
              required
              icon="checkmark-done-circle-outline"
              error={errors.beneficiariesTreated}
            />

            <InputField
              label="Applications Processed"
              value={formData.applicationsProcessed}
              onChangeText={(v) => updateField('applicationsProcessed', v)}
              placeholder="e.g. 420"
              numeric
              icon="document-attach-outline"
            />

            <InputField
              label="Pending Applications"
              value={formData.pendingApplications}
              onChangeText={(v) => updateField('pendingApplications', v)}
              placeholder="e.g. 28"
              numeric
              icon="time-outline"
            />
          </View>
        )}

        {/* SECTION 6: Supporting Evidence & Hardware Camera/Gallery */}
        {currentStep === 6 && (
          <View>
            <DocumentAttachmentCard
              attachment={formData.documentEvidence}
              onAttachmentChange={(item) => setFormData({ ...formData, documentEvidence: item })}
            />

            <View style={styles.evidenceNotice}>
              <Ionicons name="shield-checkmark" size={18} color={COLORS.primary} style={{ marginRight: 8 }} />
              <Text style={styles.evidenceNoticeText}>
                Official evidence photos assist CDMO officers in immediate verification of physical hospital registers.
              </Text>
            </View>
          </View>
        )}

        {/* Step Navigation Buttons */}
        <View style={styles.navRow}>
          {currentStep > 1 && (
            <Button
              title="Previous"
              variant="outline"
              onPress={handlePrev}
              icon="arrow-back"
              iconPosition="left"
              style={{ flex: 1, marginRight: 8 }}
            />
          )}

          <Button
            title={currentStep === 6 ? 'Review & Submit' : 'Next Step'}
            variant="primary"
            onPress={handleNext}
            icon={currentStep === 6 ? 'checkmark-circle' : 'arrow-forward'}
            iconPosition="right"
            style={{ flex: 1 }}
          />
        </View>

        {/* Secondary Save Draft Button */}
        <Button
          title="Save as Draft"
          variant="secondary"
          onPress={handleSaveDraft}
          loading={savingDraft}
          icon="save-outline"
          style={styles.saveDraftBtn}
        />
      </ScrollView>

      {/* Confirmation Modal */}
      <ConfirmationModal
        visible={showConfirmModal}
        title="Confirm Report Submission"
        message={`You are submitting the healthcare performance report for ${formData.reportingMonth} ${formData.reportingYear}.\n\nOnce submitted, the report will be dispatched to the District Officer for regulatory review and approval.`}
        confirmText="Confirm & Submit"
        cancelText="Review Details"
        confirmVariant="primary"
        icon="send"
        loading={submitting}
        onConfirm={handleFinalSubmit}
        onCancel={() => setShowConfirmModal(false)}
      >
        <View style={styles.confirmSummaryBox}>
          <Text style={styles.summaryTitle}>SUBMISSION SUMMARY</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total OPD:</Text>
            <Text style={styles.summaryVal}>{formData.opdPatients || 0}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total IPD:</Text>
            <Text style={styles.summaryVal}>{formData.ipdAdmissions || 0}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Available Beds:</Text>
            <Text style={styles.summaryVal}>{formData.availableBeds || 0} / {formData.totalBeds || 0}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Attached Evidence:</Text>
            <Text style={[styles.summaryVal, { color: formData.documentEvidence ? COLORS.primary : COLORS.textMuted }]}>
              {formData.documentEvidence ? 'Photo Attached ✓' : 'None'}
            </Text>
          </View>
        </View>
      </ConfirmationModal>

      {/* Real-time Action Lifecycle Modal (Tracking Validating -> Snapshot -> Transmitting -> Dispatching -> Success) */}
      <ActionLifecycleModal
        visible={showLifecycleModal}
        currentStage={lifecycleStage}
        errorMessage={lifecycleError}
        onRetry={handleFinalSubmit}
        onSaveOffline={handleSaveOfflineFromLifecycle}
      />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  stepProgressBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    justifyContent: 'space-between',
  },
  stepItem: {
    alignItems: 'center',
    flex: 1,
  },
  stepItemActive: {},
  stepItemDone: {},
  stepCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.divider,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  stepCircleActive: {
    backgroundColor: COLORS.primary,
  },
  stepCircleDone: {
    backgroundColor: COLORS.primaryDark,
  },
  stepNum: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  stepNumActive: {
    color: '#FFFFFF',
  },
  stepLabel: {
    fontSize: 9,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  stepLabelActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  stepLabelDone: {
    color: COLORS.text,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
    ...SHADOWS.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  inputGroupLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 6,
    marginBottom: 8,
  },
  fieldSubLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipSelected: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  chipText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  chipTextSelected: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  computedBanner: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADIUS.md,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.primary + '30',
  },
  computedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  computedTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
    marginLeft: 6,
  },
  computedValue: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.primary,
  },
  computedSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  evidenceNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryLight,
    padding: 12,
    borderRadius: RADIUS.md,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.primary + '20',
  },
  evidenceNoticeText: {
    fontSize: 11,
    color: COLORS.primary,
    fontWeight: '600',
    flex: 1,
    lineHeight: 16,
  },
  navRow: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  saveDraftBtn: {
    marginTop: 4,
  },
  confirmSummaryBox: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  summaryTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSecondary,
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },
  summaryLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  summaryVal: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
  },
});
