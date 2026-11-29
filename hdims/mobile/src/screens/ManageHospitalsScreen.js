import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  ActivityIndicator,
  Modal,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SHADOWS } from '../utils/theme';
import { Header } from '../components/Header';
import { Button } from '../components/Button';
import { InputField } from '../components/InputField';
import { ConfirmationModal } from '../components/ConfirmationModal';
import { hospitalApi } from '../services/api';

const STATUS_FILTERS = [
  { key: 'ALL', label: 'All Status' },
  { key: 'ACTIVE', label: 'Active' },
  { key: 'INACTIVE', label: 'Inactive' },
];

export const ManageHospitalsScreen = ({ navigation }) => {
  const [hospitals, setHospitals] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorText, setErrorText] = useState('');

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');

  // Add / Edit Modal State
  const [formModalVisible, setFormModalVisible] = useState(false);
  const [editingHospital, setEditingHospital] = useState(null);
  const [formSaving, setFormSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    facilityCode: '',
    districtId: '',
    totalBeds: '',
    address: '',
  });

  // Delete / Deactivate Confirmation Modal State
  const [targetHospital, setTargetHospital] = useState(null);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchData = useCallback(async () => {
    setErrorText('');
    try {
      const params = {};
      if (selectedDistrict !== 'ALL') params.districtId = selectedDistrict;
      if (selectedStatus !== 'ALL') params.status = selectedStatus;
      if (searchQuery.trim()) params.search = searchQuery.trim();

      const [hospRes, distRes] = await Promise.all([
        hospitalApi.getAll(params),
        hospitalApi.getDistricts(),
      ]);

      if (hospRes.data?.success) {
        setHospitals(hospRes.data.hospitals);
      }
      if (distRes.data?.success) {
        setDistricts(distRes.data.districts);
      }
    } catch (e) {
      const msg = e.response?.data?.message || 'Unable to load hospitals registry.';
      setErrorText(msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedDistrict, selectedStatus, searchQuery]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchData]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      fetchData();
    });
    return unsubscribe;
  }, [navigation, fetchData]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const openAddModal = () => {
    setEditingHospital(null);
    setFormError('');
    setFormData({
      name: '',
      facilityCode: '',
      districtId: districts[0]?.id || '',
      totalBeds: '',
      address: '',
    });
    setFormModalVisible(true);
  };

  const openEditModal = (hospital) => {
    setEditingHospital(hospital);
    setFormError('');
    setFormData({
      name: hospital.name,
      facilityCode: hospital.facilityCode,
      districtId: hospital.districtId,
      totalBeds: String(hospital.totalBeds ?? 100),
      address: hospital.address || '',
    });
    setFormModalVisible(true);
  };

  const handleSaveHospital = async () => {
    setFormError('');
    if (!formData.name.trim()) {
      setFormError('Hospital name is required.');
      return;
    }
    if (!formData.facilityCode.trim()) {
      setFormError('Hospital ID / Facility Code is required (e.g. H004).');
      return;
    }
    if (!formData.districtId) {
      setFormError('Please select a district.');
      return;
    }
    const beds = parseInt(formData.totalBeds, 10);
    if (isNaN(beds) || beds <= 0) {
      setFormError('Total beds must be a positive number.');
      return;
    }

    setFormSaving(true);
    try {
      const payload = {
        name: formData.name.trim(),
        facilityCode: formData.facilityCode.trim().toUpperCase(),
        districtId: formData.districtId,
        totalBeds: beds,
        address: formData.address.trim(),
      };

      if (editingHospital) {
        await hospitalApi.update(editingHospital.id, payload);
        Alert.alert('Updated', 'Hospital details updated successfully.');
      } else {
        await hospitalApi.create(payload);
        Alert.alert('Registered', `${payload.name} (${payload.facilityCode}) registered successfully.`);
      }

      setFormModalVisible(false);
      fetchData();
    } catch (e) {
      setFormError(e.response?.data?.message || 'Failed to save hospital details.');
    } finally {
      setFormSaving(false);
    }
  };

  const promptToggleOrDelete = (hospital) => {
    setTargetHospital(hospital);
    setConfirmVisible(true);
  };

  const handleToggleDeactivate = async () => {
    if (!targetHospital) return;
    setActionLoading(true);
    try {
      const res = await hospitalApi.remove(targetHospital.id, false);
      setConfirmVisible(false);
      Alert.alert('Status Updated', res.data?.message || 'Hospital status updated.');
      fetchData();
    } catch (e) {
      Alert.alert('Error', e.response?.data?.message || 'Could not update hospital status.');
    } finally {
      setActionLoading(false);
    }
  };

  const handlePermanentDelete = async () => {
    if (!targetHospital) return;
    setActionLoading(true);
    try {
      const res = await hospitalApi.remove(targetHospital.id, true);
      setConfirmVisible(false);
      Alert.alert('Deleted', res.data?.message || 'Hospital permanently deleted.');
      fetchData();
    } catch (e) {
      Alert.alert('Error', e.response?.data?.message || 'Cannot permanently delete hospital with existing reports.');
    } finally {
      setActionLoading(false);
    }
  };

  const renderHospitalCard = ({ item }) => {
    const canHardDelete = (item._count?.reports || 0) === 0;
    return (
      <View style={[styles.card, !item.isActive && styles.cardInactive]}>
        <View style={styles.cardTopRow}>
          <View style={styles.codeBadge}>
            <Ionicons name="barcode-outline" size={12} color={COLORS.primary} style={{ marginRight: 4 }} />
            <Text style={styles.codeText}>{item.facilityCode}</Text>
          </View>

          <View style={[styles.statusPill, item.isActive ? styles.statusActive : styles.statusInactive]}>
            <View style={[styles.statusDot, { backgroundColor: item.isActive ? COLORS.primary : COLORS.error }]} />
            <Text style={[styles.statusText, { color: item.isActive ? COLORS.primary : COLORS.error }]}>
              {item.isActive ? 'Active' : 'Deactivated'}
            </Text>
          </View>
        </View>

        <Text style={styles.hospitalName}>{item.name}</Text>

        <View style={styles.metaRow}>
          <Ionicons name="location-outline" size={13} color={COLORS.textSecondary} style={{ marginRight: 4 }} />
          <Text style={styles.metaText}>
            {item.district?.name || 'Delhi'} • {item.address}
          </Text>
        </View>

        <View style={styles.statsStrip}>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>{item.totalBeds ?? 0}</Text>
            <Text style={styles.statLbl}>Total Beds</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statVal}>{item._count?.reports ?? 0}</Text>
            <Text style={styles.statLbl}>Reports</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statVal}>{item._count?.users ?? 0}</Text>
            <Text style={styles.statLbl}>Staff</Text>
          </View>
        </View>

        <View style={styles.cardActions}>
          <TouchableOpacity
            style={styles.editActionBtn}
            onPress={() => openEditModal(item)}
            activeOpacity={0.7}
          >
            <Ionicons name="create-outline" size={15} color={COLORS.primary} style={{ marginRight: 4 }} />
            <Text style={styles.editActionText}>Edit Details</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.toggleActionBtn, !item.isActive && styles.reactivateBtn]}
            onPress={() => promptToggleOrDelete(item)}
            activeOpacity={0.7}
          >
            <Ionicons
              name={item.isActive ? (canHardDelete ? 'trash-outline' : 'power-outline') : 'checkmark-circle-outline'}
              size={15}
              color={item.isActive ? COLORS.error : COLORS.primary}
              style={{ marginRight: 4 }}
            />
            <Text style={[styles.toggleActionText, { color: item.isActive ? COLORS.error : COLORS.primary }]}>
              {item.isActive ? (canHardDelete ? 'Delete / Deactivate' : 'Deactivate') : 'Reactivate'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Header
        title="Hospital Registry"
        subtitle="Manage Facilities, Beds & Districts"
        showNotification
        onNotificationPress={() => navigation.navigate('Notifications')}
      />

      {/* Top Action Bar */}
      <View style={styles.topActionBar}>
        <View>
          <Text style={styles.countLabel}>Registered Facilities</Text>
          <Text style={styles.countValue}>{hospitals.length} Hospitals</Text>
        </View>
        <Button
          title="Add Hospital"
          icon="add-circle"
          size="small"
          onPress={openAddModal}
        />
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={18} color={COLORS.textSecondary} style={{ marginRight: 8 }} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search hospitals by name, ID (e.g. H001), or area..."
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

      {/* District Filter Chips */}
      <View style={styles.filterGroup}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16 }}>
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
      </View>

      {/* Status Filter Chips */}
      <View style={[styles.filterGroup, { paddingBottom: 8 }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16 }}>
          {STATUS_FILTERS.map((st) => (
            <TouchableOpacity
              key={st.key}
              style={[styles.statusChip, selectedStatus === st.key && styles.statusChipActive]}
              onPress={() => setSelectedStatus(st.key)}
            >
              <Text style={[styles.statusChipText, selectedStatus === st.key && styles.statusChipTextActive]}>
                {st.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Error State */}
      {errorText ? (
        <View style={styles.errorBanner}>
          <Ionicons name="alert-circle" size={18} color={COLORS.error} style={{ marginRight: 8 }} />
          <Text style={styles.errorBannerText}>{errorText}</Text>
          <TouchableOpacity onPress={fetchData}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Hospitals List */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading Registered Hospitals...</Text>
        </View>
      ) : (
        <FlatList
          data={hospitals}
          keyExtractor={(item) => item.id}
          renderItem={renderHospitalCard}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="business-outline" size={48} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No Hospitals Found</Text>
              <Text style={styles.emptySub}>
                Try adjusting your district filter or search query, or register a new hospital.
              </Text>
            </View>
          }
        />
      )}

      {/* Add / Edit Hospital Modal */}
      <Modal
        visible={formModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setFormModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingHospital ? 'Update Hospital Details' : 'Register New Hospital'}
              </Text>
              <TouchableOpacity onPress={() => setFormModalVisible(false)}>
                <Ionicons name="close" size={24} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {formError ? (
                <View style={styles.formErrorBox}>
                  <Ionicons name="alert-circle" size={16} color={COLORS.error} style={{ marginRight: 6 }} />
                  <Text style={styles.formErrorText}>{formError}</Text>
                </View>
              ) : null}

              <InputField
                label="Hospital ID / Facility Code"
                value={formData.facilityCode}
                onChangeText={(v) => setFormData({ ...formData, facilityCode: v })}
                placeholder="e.g. H004 or DL-HOS-006"
                icon="barcode-outline"
                required
                autoCapitalize="characters"
                helperText="Unique primary key code identifying this hospital."
              />

              <InputField
                label="Hospital Name"
                value={formData.name}
                onChangeText={(v) => setFormData({ ...formData, name: v })}
                placeholder="e.g. City Hospital"
                icon="business-outline"
                required
                autoCapitalize="words"
              />

              <Text style={styles.pickerLabel}>Assigned District *</Text>
              <View style={styles.districtPickerGrid}>
                {districts.map((d) => {
                  const selected = formData.districtId === d.id;
                  return (
                    <TouchableOpacity
                      key={d.id}
                      style={[styles.districtOption, selected && styles.districtOptionSelected]}
                      onPress={() => setFormData({ ...formData, districtId: d.id })}
                    >
                      <Text style={[styles.districtOptionText, selected && styles.districtOptionTextSelected]}>
                        {d.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <InputField
                label="Total Bed Capacity"
                value={formData.totalBeds}
                onChangeText={(v) => setFormData({ ...formData, totalBeds: v.replace(/[^0-9]/g, '') })}
                placeholder="e.g. 150"
                numeric
                required
                icon="bed-outline"
              />

              <InputField
                label="Facility Address"
                value={formData.address}
                onChangeText={(v) => setFormData({ ...formData, address: v })}
                placeholder="Street, Area, Delhi PIN"
                icon="location-outline"
                autoCapitalize="words"
              />

              <View style={styles.modalButtonsRow}>
                <Button
                  title="Cancel"
                  variant="secondary"
                  onPress={() => setFormModalVisible(false)}
                  disabled={formSaving}
                  style={{ flex: 1, marginRight: 10 }}
                />
                <Button
                  title={editingHospital ? 'Save Changes' : 'Register Hospital'}
                  variant="primary"
                  onPress={handleSaveHospital}
                  loading={formSaving}
                  style={{ flex: 1 }}
                />
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Deactivate / Delete Confirmation Modal */}
      <ConfirmationModal
        visible={confirmVisible}
        title={
          targetHospital?.isActive
            ? 'Manage Hospital Status'
            : 'Reactivate Hospital'
        }
        message={
          targetHospital?.isActive
            ? `Choose an action for ${targetHospital?.name} (${targetHospital?.facilityCode}). Deactivating preserves historical health reports.`
            : `Reactivate ${targetHospital?.name} (${targetHospital?.facilityCode}) so staff can resume reporting?`
        }
        confirmText={targetHospital?.isActive ? 'Deactivate' : 'Reactivate'}
        confirmVariant={targetHospital?.isActive ? 'danger' : 'primary'}
        icon={targetHospital?.isActive ? 'power' : 'checkmark-circle'}
        iconColor={targetHospital?.isActive ? COLORS.error : COLORS.primary}
        loading={actionLoading}
        onConfirm={handleToggleDeactivate}
        onCancel={() => setConfirmVisible(false)}
      >
        {targetHospital?.isActive && (targetHospital?._count?.reports || 0) === 0 && (
          <Button
            title="Delete Permanently (No Reports)"
            variant="outline"
            size="small"
            icon="trash-outline"
            onPress={handlePermanentDelete}
            disabled={actionLoading}
            style={{ borderColor: COLORS.error }}
            textStyle={{ color: COLORS.error }}
          />
        )}
      </ConfirmationModal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topActionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  countLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
  },
  countValue: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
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
  filterGroup: {
    paddingVertical: 4,
  },
  chip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    marginRight: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  statusChip: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surface,
    marginRight: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statusChipActive: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  statusChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  statusChipTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.errorLight,
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 10,
    borderRadius: RADIUS.md,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.error,
    fontWeight: '600',
  },
  retryText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.error,
    marginLeft: 8,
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
  cardInactive: {
    opacity: 0.72,
    backgroundColor: '#F8FAFC',
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  codeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.sm,
  },
  codeText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  statusActive: {
    backgroundColor: COLORS.primaryLight,
  },
  statusInactive: {
    backgroundColor: COLORS.errorLight,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 5,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  hospitalName: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  metaText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    flex: 1,
  },
  statsStrip: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    paddingVertical: 8,
    alignItems: 'center',
    marginBottom: 10,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statVal: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  statLbl: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  statDivider: {
    width: 1,
    height: 20,
    backgroundColor: COLORS.border,
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  editActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
  },
  editActionText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  toggleActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.errorLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
  },
  reactivateBtn: {
    backgroundColor: COLORS.primaryLight,
  },
  toggleActionText: {
    fontSize: 12,
    fontWeight: '700',
  },
  emptyContainer: {
    alignItems: 'center',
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: 20,
    maxHeight: '88%',
    ...SHADOWS.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
    marginBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
  },
  formErrorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.errorLight,
    padding: 10,
    borderRadius: RADIUS.md,
    marginBottom: 12,
  },
  formErrorText: {
    fontSize: 12,
    color: COLORS.error,
    fontWeight: '600',
    flex: 1,
  },
  pickerLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },
  districtPickerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  districtOption: {
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  districtOptionSelected: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  districtOptionText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  districtOptionTextSelected: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  modalButtonsRow: {
    flexDirection: 'row',
    marginTop: 10,
    marginBottom: 16,
  },
});
