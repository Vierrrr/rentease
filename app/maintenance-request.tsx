import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { ImagePlus } from 'lucide-react-native';
import Colors from '@/constants/colors';
import InputField from '@/components/InputField';
import ActionButton from '@/components/ActionButton';
import { createMaintenanceRequest, fetchTenantByUserId } from '@/services/database';
import { useAuth } from '@/contexts/AuthContext';

const PRIORITIES = [
  { key: 'low', label: 'Low', color: Colors.success },
  { key: 'medium', label: 'Medium', color: Colors.warning },
  { key: 'high', label: 'High', color: Colors.danger },
] as const;

export default function MaintenanceRequestScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { userId, tenantId, isDemo } = useAuth();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');

  const tenantQuery = useQuery({
    queryKey: ['tenant', userId],
    queryFn: () => fetchTenantByUserId(userId!),
    enabled: !isDemo && !!userId,
  });

  const resolvedTenant = tenantQuery.data;
  const isPendingAssignment = !isDemo && !tenantQuery.isLoading && !resolvedTenant;

  const submitMutation = useMutation({
    mutationFn: createMaintenanceRequest,
    onSuccess: () => {
      console.log('[Maintenance] Request submitted successfully');
      queryClient.invalidateQueries({ queryKey: ['tenantRequests'] });
      queryClient.invalidateQueries({ queryKey: ['maintenanceRequests'] });
      Alert.alert('Request Submitted', 'Your maintenance request has been submitted successfully.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    },
    onError: (error: Error) => {
      console.log('[Maintenance] Error submitting:', error.message);
      Alert.alert('Error', error.message);
    },
  });

  const handleSubmit = () => {
    if (isPendingAssignment) {
      Alert.alert('Not Assigned Yet', 'An admin needs to assign your account to a unit before you can submit requests.');
      return;
    }

    if (!title.trim() || !description.trim()) {
      Alert.alert('Missing Fields', 'Please fill in the title and description.');
      return;
    }

    if (isDemo) {
      console.log('[Maintenance] Demo mode - submitting locally');
      Alert.alert('Request Submitted', 'Your maintenance request has been submitted successfully. (Demo mode)', [
        { text: 'OK', onPress: () => router.back() },
      ]);
      return;
    }

    const tid = resolvedTenant?.id ?? tenantId;
    const uid = resolvedTenant?.unit_id;

    if (!tid || !uid) {
      Alert.alert('Error', 'Could not determine your tenant or unit information.');
      return;
    }

    submitMutation.mutate({
      title: title.trim(),
      description: description.trim(),
      priority,
      status: 'pending',
      date: new Date().toISOString().split('T')[0],
      tenant_id: tid,
      unit_id: uid,
    });
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.sectionLabel}>Request Details</Text>
        {isPendingAssignment && (
          <View style={styles.pendingBanner}>
            <Text style={styles.pendingBannerTitle}>Waiting for Unit Assignment</Text>
            <Text style={styles.pendingBannerText}>
              You can submit requests after an admin links your account to a tenant unit.
            </Text>
          </View>
        )}

        <InputField
          label="Title"
          placeholder="e.g. Leaky faucet in kitchen"
          value={title}
          onChangeText={setTitle}
        />

        <InputField
          label="Description"
          placeholder="Describe the issue in detail..."
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={5}
          style={{ minHeight: 120, textAlignVertical: 'top' }}
        />

        <Text style={styles.sectionLabel}>Priority</Text>
        <View style={styles.priorityRow}>
          {PRIORITIES.map((p) => (
            <Pressable
              key={p.key}
              style={[
                styles.priorityChip,
                priority === p.key && { backgroundColor: p.color, borderColor: p.color },
              ]}
              onPress={() => setPriority(p.key)}
            >
              <View style={[styles.priorityDot, { backgroundColor: priority === p.key ? Colors.white : p.color }]} />
              <Text
                style={[
                  styles.priorityText,
                  priority === p.key && styles.priorityTextActive,
                ]}
              >
                {p.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.sectionLabel}>Attach Photo</Text>
        <Pressable style={styles.uploadArea}>
          <View style={styles.uploadIconWrap}>
            <ImagePlus size={28} color={Colors.textTertiary} />
          </View>
          <Text style={styles.uploadTitle}>Tap to upload a photo</Text>
          <Text style={styles.uploadSub}>JPG, PNG up to 10MB</Text>
        </Pressable>

        <View style={styles.buttonArea}>
          <ActionButton title="Submit Request" onPress={handleSubmit} loading={submitMutation.isPending} />
          <ActionButton title="Cancel" onPress={() => router.back()} variant="outline" style={{ marginTop: 10 }} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700' as const,
    color: Colors.textTertiary,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.8,
    marginBottom: 16,
    marginTop: 8,
  },
  priorityRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  priorityChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
  },
  priorityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  priorityText: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
  },
  priorityTextActive: {
    color: Colors.white,
  },
  uploadArea: {
    borderWidth: 2,
    borderColor: Colors.border,
    borderStyle: 'dashed',
    borderRadius: 14,
    paddingVertical: 36,
    alignItems: 'center',
    marginBottom: 28,
    backgroundColor: Colors.inputBg,
  },
  uploadIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  uploadTitle: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  uploadSub: {
    fontSize: 12,
    color: Colors.textTertiary,
  },
  buttonArea: {
    marginTop: 4,
  },
  pendingBanner: {
    backgroundColor: Colors.inputBg,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pendingBannerTitle: {
    fontSize: 13,
    fontWeight: '700' as const,
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  pendingBannerText: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
});
