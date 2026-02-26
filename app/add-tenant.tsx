import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, Alert, Pressable, Modal } from 'react-native';
import { useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ImagePlus, X } from 'lucide-react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import Colors from '@/constants/colors';
import InputField from '@/components/InputField';
import ActionButton from '@/components/ActionButton';
import { createTenant, fetchUnits } from '@/services/database';
import { useAuth } from '@/contexts/AuthContext';
import { Unit } from '@/lib/types';
import { uploadTenantAvatar } from '@/services/storage';

export default function AddTenantScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isDemo, role, userId } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [moveInDate, setMoveInDate] = useState('');
  const [selectedUnitId, setSelectedUnitId] = useState('');
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const unitsQuery = useQuery({
    queryKey: ['units'],
    queryFn: fetchUnits,
    enabled: !isDemo,
  });

  const availableUnits = useMemo(() => {
    return ((unitsQuery.data ?? []) as Unit[]).filter(u => u.status === 'available');
  }, [unitsQuery.data]);

  const createMutation = useMutation({
    mutationFn: createTenant,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tenants'] });
      queryClient.invalidateQueries({ queryKey: ['units'] });
      queryClient.invalidateQueries({ queryKey: ['adminStats'] });
      setShowSuccessModal(true);
      setTimeout(() => {
        setShowSuccessModal(false);
        router.back();
      }, 1200);
    },
    onError: (error: Error) => {
      Alert.alert('Create Tenant Failed', error.message);
    },
  });

  const pickAvatar = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission Needed', 'Please allow photo library access to upload tenant photo.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.85,
      aspect: [1, 1],
    });

    if (!result.canceled && result.assets[0]?.uri) {
      setAvatarUri(result.assets[0].uri);
    }
  };

  const handleSave = async () => {
    if (!name.trim() || !email.trim() || !phone.trim() || !moveInDate.trim() || !selectedUnitId) {
      Alert.alert('Missing Fields', 'Please complete all fields and select a unit.');
      return;
    }

    if (!avatarUri) {
      Alert.alert('Photo Required', 'Please upload a tenant photo for identification.');
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(moveInDate.trim())) {
      Alert.alert('Invalid Date', 'Use move-in date format YYYY-MM-DD.');
      return;
    }

    if (!isDemo && role !== 'admin') {
      Alert.alert('Permission Denied', 'Only admin accounts can add tenants.');
      return;
    }

    if (isDemo) {
      setShowSuccessModal(true);
      setTimeout(() => {
        setShowSuccessModal(false);
        router.back();
      }, 1000);
      return;
    }

    let avatarUrl = '';
    try {
      setUploadingAvatar(true);
      avatarUrl = await uploadTenantAvatar(avatarUri, userId);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown upload error';
      Alert.alert(
        'Avatar Upload Failed',
        `${message}\n\nMake sure Supabase bucket 'tenant-avatars' exists with upload policy.`
      );
      return;
    } finally {
      setUploadingAvatar(false);
    }

    createMutation.mutate({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      unit_id: selectedUnitId,
      move_in_date: moveInDate.trim(),
      avatar: avatarUrl,
    });
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.sectionLabel}>Tenant Photo</Text>
        <Pressable style={styles.imagePicker} onPress={pickAvatar}>
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={styles.previewImage} contentFit="cover" />
          ) : (
            <View style={styles.imagePlaceholder}>
              <ImagePlus size={20} color={Colors.textTertiary} />
              <Text style={styles.imagePlaceholderText}>Choose tenant photo</Text>
            </View>
          )}
        </Pressable>
        {avatarUri && (
          <Pressable style={styles.removeImageButton} onPress={() => setAvatarUri(null)}>
            <X size={14} color={Colors.white} />
            <Text style={styles.removeImageText}>Remove photo</Text>
          </Pressable>
        )}

        <Text style={styles.sectionLabel}>Tenant Information</Text>
        <InputField label="Full Name" placeholder="e.g. Maria Santos" value={name} onChangeText={setName} />
        <InputField
          label="Email"
          placeholder="tenant@email.com"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <InputField label="Phone" placeholder="+1 555 000 0000" value={phone} onChangeText={setPhone} />
        <InputField
          label="Move-in Date"
          placeholder="YYYY-MM-DD"
          value={moveInDate}
          onChangeText={setMoveInDate}
          autoCapitalize="none"
        />

        <Text style={styles.sectionLabel}>Assign Unit</Text>
        {availableUnits.length === 0 ? (
          <View style={styles.emptyUnits}>
            <Text style={styles.emptyUnitsText}>No available units. Add a unit first.</Text>
          </View>
        ) : (
          <View style={styles.unitsList}>
            {availableUnits.map(unit => {
              const selected = selectedUnitId === unit.id;
              return (
                <Pressable
                  key={unit.id}
                  style={[styles.unitOption, selected && styles.unitOptionActive]}
                  onPress={() => setSelectedUnitId(unit.id)}
                >
                  <Text style={[styles.unitName, selected && styles.unitNameActive]}>{unit.name}</Text>
                  <Text style={[styles.unitMeta, selected && styles.unitMetaActive]}>
                    {unit.location} - ${Number(unit.monthly_rent).toLocaleString()}/mo
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}

        <View style={styles.buttonArea}>
          <ActionButton
            title={uploadingAvatar ? 'Uploading Photo...' : 'Save Tenant'}
            onPress={handleSave}
            loading={createMutation.isPending || uploadingAvatar}
          />
          <ActionButton title="Cancel" onPress={() => router.back()} variant="outline" style={{ marginTop: 10 }} />
        </View>
      </ScrollView>

      <Modal visible={showSuccessModal} transparent animationType="fade">
        <View style={styles.successOverlay}>
          <View style={styles.successCard}>
            <CheckCircle2 size={34} color={Colors.success} />
            <Text style={styles.successTitle}>Tenant Saved</Text>
            <Text style={styles.successText}>Successfully added to Supabase</Text>
          </View>
        </View>
      </Modal>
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
  imagePicker: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.border,
    borderRadius: 14,
    backgroundColor: Colors.cardAlt,
    marginBottom: 10,
    overflow: 'hidden',
  },
  imagePlaceholder: {
    minHeight: 140,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  imagePlaceholderText: {
    fontSize: 13,
    color: Colors.textTertiary,
    fontWeight: '600' as const,
  },
  previewImage: {
    width: '100%',
    height: 180,
  },
  removeImageButton: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.textSecondary,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 12,
  },
  removeImageText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: '600' as const,
  },
  unitsList: {
    gap: 8,
    marginBottom: 24,
  },
  unitOption: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    padding: 12,
    backgroundColor: Colors.white,
  },
  unitOptionActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryFaded,
  },
  unitName: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.textPrimary,
  },
  unitNameActive: {
    color: Colors.primaryDark,
  },
  unitMeta: {
    fontSize: 12,
    color: Colors.textTertiary,
    marginTop: 2,
  },
  unitMetaActive: {
    color: Colors.primaryDark,
  },
  emptyUnits: {
    backgroundColor: Colors.inputBg,
    borderRadius: 12,
    padding: 12,
    marginBottom: 20,
  },
  emptyUnitsText: {
    color: Colors.textSecondary,
    fontSize: 13,
  },
  buttonArea: {
    marginTop: 4,
  },
  successOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  successCard: {
    width: '100%',
    maxWidth: 280,
    borderRadius: 16,
    backgroundColor: Colors.white,
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 24,
    gap: 8,
  },
  successTitle: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: Colors.textPrimary,
  },
  successText: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});
