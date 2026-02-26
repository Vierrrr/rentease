import React, { useRef, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Animated, ActivityIndicator, Pressable, Alert, Modal } from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Phone, Mail, MapPin, Calendar, Link as LinkIcon, CheckCircle2, Unlink2, Plus, Send, UserCheck } from 'lucide-react-native';
import Colors from '@/constants/colors';
import {
  approveTenantSignup,
  assignTenantAccountToUnit,
  fetchPendingTenantProfiles,
  fetchTenants,
  fetchUnits,
  unassignTenantAccount,
} from '@/services/database';
import { sendTenantPasswordSetupEmail } from '@/services/auth';
import { tenants as mockTenants, units as mockUnits } from '@/mocks/data';
import { useAuth } from '@/contexts/AuthContext';
import { Profile, Tenant, Unit } from '@/lib/types';
import InputField from '@/components/InputField';

export default function TenantsScreen() {
  const { isDemo } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);
  const [selectedUnitId, setSelectedUnitId] = useState<string>('');

  const [selectedPending, setSelectedPending] = useState<Profile | null>(null);
  const [pendingUnitId, setPendingUnitId] = useState('');
  const [pendingPhone, setPendingPhone] = useState('');
  const [pendingMoveInDate, setPendingMoveInDate] = useState(new Date().toISOString().split('T')[0]);

  const tenantsQuery = useQuery({
    queryKey: ['tenants'],
    queryFn: fetchTenants,
    enabled: !isDemo,
  });

  const unitsQuery = useQuery({
    queryKey: ['units'],
    queryFn: fetchUnits,
    enabled: !isDemo,
  });

  const pendingProfilesQuery = useQuery({
    queryKey: ['pendingTenantProfiles'],
    queryFn: fetchPendingTenantProfiles,
    enabled: !isDemo,
  });

  const assignMutation = useMutation({
    mutationFn: ({ tenantId, unitId }: { tenantId: string; unitId: string }) => assignTenantAccountToUnit(tenantId, unitId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tenants'] });
      queryClient.invalidateQueries({ queryKey: ['units'] });
      queryClient.invalidateQueries({ queryKey: ['adminStats'] });
      queryClient.invalidateQueries({ queryKey: ['tenant'] });
      Alert.alert('Assigned', 'Tenant account is now linked to the selected unit.');
      setSelectedTenant(null);
      setSelectedUnitId('');
    },
    onError: (error: Error) => {
      Alert.alert('Assignment Failed', error.message);
    },
  });

  const approveMutation = useMutation({
    mutationFn: ({ profileId, unitId, phone, moveInDate }: { profileId: string; unitId: string; phone?: string; moveInDate?: string }) =>
      approveTenantSignup(profileId, unitId, { phone, moveInDate }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pendingTenantProfiles'] });
      queryClient.invalidateQueries({ queryKey: ['tenants'] });
      queryClient.invalidateQueries({ queryKey: ['units'] });
      queryClient.invalidateQueries({ queryKey: ['adminStats'] });
      Alert.alert('Approved', 'Tenant approved and assigned to unit.');
      setSelectedPending(null);
      setPendingUnitId('');
      setPendingPhone('');
      setPendingMoveInDate(new Date().toISOString().split('T')[0]);
    },
    onError: (error: Error) => {
      Alert.alert('Approval Failed', error.message);
    },
  });

  const unassignMutation = useMutation({
    mutationFn: (tenantId: string) => unassignTenantAccount(tenantId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tenants'] });
      queryClient.invalidateQueries({ queryKey: ['units'] });
      queryClient.invalidateQueries({ queryKey: ['adminStats'] });
      queryClient.invalidateQueries({ queryKey: ['tenant'] });
      queryClient.invalidateQueries({ queryKey: ['pendingTenantProfiles'] });
      Alert.alert('Unassigned', 'Tenant account has been unlinked and unit is now available.');
    },
    onError: (error: Error) => {
      Alert.alert('Unassign Failed', error.message);
    },
  });

  const inviteMutation = useMutation({
    mutationFn: (email: string) => sendTenantPasswordSetupEmail(email),
    onSuccess: () => {
      Alert.alert('Invite Sent', 'Password setup/reset email has been sent to the tenant.');
    },
    onError: (error: Error) => {
      Alert.alert('Invite Failed', error.message);
    },
  });

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }).start();
  }, []);

  const allTenants = isDemo ? mockTenants : (tenantsQuery.data ?? []);
  const allUnits = isDemo ? mockUnits : (unitsQuery.data ?? []);
  const pendingProfiles = isDemo ? [] : (pendingProfilesQuery.data ?? []);
  const isDataLoading = !isDemo && (tenantsQuery.isLoading || unitsQuery.isLoading || pendingProfilesQuery.isLoading);

  const selectableUnits = useMemo(() => {
    if (!selectedTenant) return [] as Unit[];
    return (allUnits as Unit[]).filter((u) => u.status === 'available' || u.id === selectedTenant.unit_id);
  }, [allUnits, selectedTenant]);

  const pendingSelectableUnits = useMemo(() => {
    if (!selectedPending) return [] as Unit[];
    const existingTenant = (allTenants as Tenant[]).find(t => t.email === selectedPending.email);
    return (allUnits as Unit[]).filter((u) => u.status === 'available' || u.id === existingTenant?.unit_id);
  }, [allTenants, allUnits, selectedPending]);

  const openAssignModal = (tenant: Tenant) => {
    setSelectedTenant(tenant);
    setSelectedUnitId(tenant.unit_id);
  };

  const openApproveModal = (profile: Profile) => {
    const existingTenant = (allTenants as Tenant[]).find(t => t.email === profile.email);
    setSelectedPending(profile);
    setPendingUnitId(existingTenant?.unit_id ?? '');
    setPendingPhone(existingTenant?.phone ?? '');
    setPendingMoveInDate(existingTenant?.move_in_date ?? new Date().toISOString().split('T')[0]);
  };

  const confirmAssign = () => {
    if (!selectedTenant) return;
    if (!selectedUnitId) {
      Alert.alert('Select Unit', 'Choose a unit to assign.');
      return;
    }

    assignMutation.mutate({ tenantId: selectedTenant.id, unitId: selectedUnitId });
  };

  const confirmApprove = () => {
    if (!selectedPending) return;
    if (!pendingUnitId) {
      Alert.alert('Select Unit', 'Please choose a unit before approval.');
      return;
    }
    if (!pendingMoveInDate || !/^\d{4}-\d{2}-\d{2}$/.test(pendingMoveInDate.trim())) {
      Alert.alert('Invalid Date', 'Use move-in date format YYYY-MM-DD.');
      return;
    }

    approveMutation.mutate({
      profileId: selectedPending.id,
      unitId: pendingUnitId,
      phone: pendingPhone,
      moveInDate: pendingMoveInDate,
    });
  };

  const confirmUnassign = (tenant: Tenant) => {
    Alert.alert(
      'Unassign Tenant?',
      'This will unlink the tenant login from this record and set the unit as available.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Unassign', style: 'destructive', onPress: () => unassignMutation.mutate(tenant.id) },
      ]
    );
  };

  return (
    <>
      <Animated.ScrollView
        style={[styles.container, { opacity: fadeAnim }]}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {isDataLoading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : (
          <>
            {!isDemo && pendingProfiles.length > 0 && (
              <View style={styles.pendingSection}>
                <Text style={styles.pendingTitle}>Pending Signups ({pendingProfiles.length})</Text>
                {pendingProfiles.map((profile) => (
                  <View key={profile.id} style={styles.pendingCard}>
                    <View style={styles.pendingInfo}>
                      <Text style={styles.pendingName}>{profile.name}</Text>
                      <Text style={styles.pendingEmail}>{profile.email}</Text>
                    </View>
                    <Pressable style={styles.approveBtn} onPress={() => openApproveModal(profile)}>
                      <UserCheck size={14} color={Colors.white} />
                      <Text style={styles.approveText}>Approve</Text>
                    </Pressable>
                  </View>
                ))}
              </View>
            )}

            <View style={styles.headerRow}>
              <Text style={styles.count}>{allTenants.length} tenant{allTenants.length !== 1 ? 's' : ''}</Text>
              {!isDemo && (
                <Pressable style={styles.addButton} onPress={() => router.push('/add-tenant')}>
                  <Plus size={14} color={Colors.white} />
                  <Text style={styles.addButtonText}>Add Tenant</Text>
                </Pressable>
              )}
            </View>

            {allTenants.map((tenant, index) => {
              const tenantRecord = tenant as Tenant;
              const unitId = isDemo ? (tenant as any).unitId : tenantRecord.unit_id;
              const unit = allUnits.find((u: any) => u.id === unitId);
              return (
                <TenantCard
                  key={tenant.id}
                  tenant={tenant}
                  unit={unit}
                  index={index}
                  isDemo={isDemo}
                  onAssign={!isDemo ? () => openAssignModal(tenantRecord) : undefined}
                  onUnassign={!isDemo ? () => confirmUnassign(tenantRecord) : undefined}
                  unassigning={unassignMutation.isPending}
                  onInvite={!isDemo ? () => inviteMutation.mutate(tenantRecord.email) : undefined}
                  inviting={inviteMutation.isPending}
                />
              );
            })}
          </>
        )}
      </Animated.ScrollView>

      <Modal visible={!!selectedTenant} transparent animationType="fade" onRequestClose={() => setSelectedTenant(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Assign Tenant</Text>
            <Text style={styles.modalSub}>
              {selectedTenant?.name} ({selectedTenant?.email})
            </Text>

            <ScrollView style={styles.unitList} contentContainerStyle={styles.unitListContent}>
              {selectableUnits.map((unit) => {
                const selected = unit.id === selectedUnitId;
                return (
                  <Pressable
                    key={unit.id}
                    style={[styles.unitOption, selected && styles.unitOptionActive]}
                    onPress={() => setSelectedUnitId(unit.id)}
                  >
                    <View>
                      <Text style={[styles.unitOptionName, selected && styles.unitOptionNameActive]}>{unit.name}</Text>
                      <Text style={[styles.unitOptionMeta, selected && styles.unitOptionMetaActive]}>
                        {unit.location} - ${Number(unit.monthly_rent).toLocaleString()}/mo
                      </Text>
                    </View>
                    {selected && <CheckCircle2 size={18} color={Colors.primary} />}
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.modalActions}>
              <Pressable style={styles.cancelBtn} onPress={() => setSelectedTenant(null)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.assignBtn} onPress={confirmAssign}>
                <Text style={styles.assignText}>{assignMutation.isPending ? 'Assigning...' : 'Assign'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={!!selectedPending} transparent animationType="fade" onRequestClose={() => setSelectedPending(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Approve Tenant Signup</Text>
            <Text style={styles.modalSub}>
              {selectedPending?.name} ({selectedPending?.email})
            </Text>

            <InputField label="Phone (optional)" placeholder="+1 555 000 0000" value={pendingPhone} onChangeText={setPendingPhone} />
            <InputField
              label="Move-in Date"
              placeholder="YYYY-MM-DD"
              value={pendingMoveInDate}
              onChangeText={setPendingMoveInDate}
              autoCapitalize="none"
            />

            <Text style={styles.pickerLabel}>Select Unit Before Approve</Text>
            <ScrollView style={styles.unitList} contentContainerStyle={styles.unitListContent}>
              {pendingSelectableUnits.map((unit) => {
                const selected = unit.id === pendingUnitId;
                return (
                  <Pressable
                    key={unit.id}
                    style={[styles.unitOption, selected && styles.unitOptionActive]}
                    onPress={() => setPendingUnitId(unit.id)}
                  >
                    <View>
                      <Text style={[styles.unitOptionName, selected && styles.unitOptionNameActive]}>{unit.name}</Text>
                      <Text style={[styles.unitOptionMeta, selected && styles.unitOptionMetaActive]}>
                        {unit.location} - ${Number(unit.monthly_rent).toLocaleString()}/mo
                      </Text>
                    </View>
                    {selected && <CheckCircle2 size={18} color={Colors.primary} />}
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.modalActions}>
              <Pressable style={styles.cancelBtn} onPress={() => setSelectedPending(null)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.assignBtn} onPress={confirmApprove}>
                <Text style={styles.assignText}>{approveMutation.isPending ? 'Approving...' : 'Approve'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

interface TenantCardProps {
  tenant: Tenant | typeof mockTenants[0];
  unit: any;
  index: number;
  isDemo: boolean;
  onAssign?: () => void;
  onUnassign?: () => void;
  unassigning?: boolean;
  onInvite?: () => void;
  inviting?: boolean;
}

function TenantCard({ tenant, unit, index, isDemo, onAssign, onUnassign, unassigning, onInvite, inviting }: TenantCardProps) {
  const slideAnim = useRef(new Animated.Value(30)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, delay: index * 80, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 400, delay: index * 80, useNativeDriver: true }),
    ]).start();
  }, []);

  const moveInDate = isDemo ? (tenant as any).moveInDate : (tenant as any).move_in_date;
  const monthlyRent = unit ? (isDemo ? unit.monthlyRent : unit.monthly_rent) : null;

  return (
    <Animated.View style={[styles.card, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
      <View style={styles.cardHeader}>
        <Image source={{ uri: tenant.avatar }} style={styles.avatar} contentFit="cover" />
        <View style={styles.headerInfo}>
          <Text style={styles.tenantName}>{tenant.name}</Text>
          {unit && (
            <View style={styles.unitRow}>
              <MapPin size={12} color={Colors.textTertiary} />
              <Text style={styles.unitName}>{unit.name}</Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.detailsGrid}>
        <View style={styles.detailItem}>
          <Mail size={14} color={Colors.primary} />
          <Text style={styles.detailText} numberOfLines={1}>{tenant.email}</Text>
        </View>
        <View style={styles.detailItem}>
          <Phone size={14} color={Colors.primary} />
          <Text style={styles.detailText}>{tenant.phone}</Text>
        </View>
        <View style={styles.detailItem}>
          <Calendar size={14} color={Colors.primary} />
          <Text style={styles.detailText}>Moved in {new Date(moveInDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</Text>
        </View>
      </View>

      {monthlyRent != null && (
        <View style={styles.rentRow}>
          <Text style={styles.rentLabel}>Monthly Rent</Text>
          <Text style={styles.rentValue}>${monthlyRent.toLocaleString()}</Text>
        </View>
      )}

      {!isDemo && onAssign && (
        <View style={styles.actionsRow}>
          <Pressable style={styles.assignInlineBtn} onPress={onAssign}>
            <LinkIcon size={14} color={Colors.white} />
            <Text style={styles.assignInlineText}>Assign</Text>
          </Pressable>
          {!!(tenant as Tenant).user_id && onUnassign && (
            <Pressable style={styles.unassignInlineBtn} onPress={onUnassign} disabled={unassigning}>
              <Unlink2 size={14} color={Colors.white} />
              <Text style={styles.assignInlineText}>{unassigning ? 'Unassigning...' : 'Unassign'}</Text>
            </Pressable>
          )}
        </View>
      )}
      {!isDemo && onInvite && (
        <Pressable style={styles.inviteBtn} onPress={onInvite} disabled={inviting}>
          <Send size={14} color={Colors.primary} />
          <Text style={styles.inviteText}>{inviting ? 'Sending...' : 'Send Password Setup Email'}</Text>
        </Pressable>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  pendingSection: {
    marginBottom: 14,
    backgroundColor: Colors.white,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  pendingTitle: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: Colors.textPrimary,
    marginBottom: 8,
  },
  pendingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
    backgroundColor: Colors.white,
  },
  pendingInfo: {
    flex: 1,
    marginRight: 10,
  },
  pendingName: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.textPrimary,
  },
  pendingEmail: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  approveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.success,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  approveText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: '700' as const,
  },
  count: {
    fontSize: 13,
    color: Colors.textTertiary,
    fontWeight: '500' as const,
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  addButtonText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: '700' as const,
  },
  loadingWrap: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 16,
  },
  headerInfo: {
    flex: 1,
    marginLeft: 14,
  },
  tenantName: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: Colors.textPrimary,
  },
  unitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  unitName: {
    fontSize: 13,
    color: Colors.textTertiary,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderLight,
    marginVertical: 14,
  },
  detailsGrid: {
    gap: 10,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  detailText: {
    fontSize: 13,
    color: Colors.textSecondary,
    flex: 1,
  },
  rentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  rentLabel: {
    fontSize: 13,
    color: Colors.textTertiary,
    fontWeight: '500' as const,
  },
  rentValue: {
    fontSize: 17,
    fontWeight: '700' as const,
    color: Colors.primary,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  assignInlineBtn: {
    marginTop: 12,
    backgroundColor: Colors.primary,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  unassignInlineBtn: {
    marginTop: 12,
    backgroundColor: Colors.danger,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  assignInlineText: {
    color: Colors.white,
    fontSize: 13,
    fontWeight: '600' as const,
  },
  inviteBtn: {
    marginTop: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
    paddingVertical: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  inviteText: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: '600' as const,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 16,
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: Colors.textPrimary,
  },
  modalSub: {
    marginTop: 4,
    marginBottom: 12,
    color: Colors.textSecondary,
    fontSize: 13,
  },
  pickerLabel: {
    fontSize: 12,
    color: Colors.textTertiary,
    fontWeight: '700' as const,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.7,
    marginTop: 6,
    marginBottom: 10,
  },
  unitList: {
    maxHeight: 240,
  },
  unitListContent: {
    gap: 8,
  },
  unitOption: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.white,
  },
  unitOptionActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryFaded,
  },
  unitOptionName: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.textPrimary,
  },
  unitOptionNameActive: {
    color: Colors.primaryDark,
  },
  unitOptionMeta: {
    fontSize: 12,
    marginTop: 2,
    color: Colors.textTertiary,
  },
  unitOptionMetaActive: {
    color: Colors.primaryDark,
  },
  modalActions: {
    marginTop: 14,
    flexDirection: 'row',
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  cancelText: {
    color: Colors.textSecondary,
    fontWeight: '600' as const,
  },
  assignBtn: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
    backgroundColor: Colors.primary,
  },
  assignText: {
    color: Colors.white,
    fontWeight: '700' as const,
  },
});
