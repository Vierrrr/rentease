import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert, KeyboardAvoidingView, Platform, Modal } from 'react-native';
import { useRouter } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, CheckCircle2, ImagePlus, X } from 'lucide-react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import Colors from '@/constants/colors';
import InputField from '@/components/InputField';
import ActionButton from '@/components/ActionButton';
import { createUnit } from '@/services/database';
import { uploadUnitImage } from '@/services/storage';
import { useAuth } from '@/contexts/AuthContext';

const INCLUSIONS = ['WiFi', 'Parking', 'Laundry', 'Gym', 'Pool', 'Storage', 'Rooftop', 'Concierge', 'Pet Friendly', 'Balcony'];

export default function AddUnitScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isDemo, role, userId } = useAuth();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [rent, setRent] = useState('');
  const [bedrooms, setBedrooms] = useState('');
  const [bathrooms, setBathrooms] = useState('');
  const [sqft, setSqft] = useState('');
  const [selectedInclusions, setSelectedInclusions] = useState<string[]>([]);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const createMutation = useMutation({
    mutationFn: createUnit,
    onSuccess: () => {
      console.log('[AddUnit] Unit created successfully');
      queryClient.invalidateQueries({ queryKey: ['units'] });
      queryClient.invalidateQueries({ queryKey: ['adminStats'] });
      setShowSuccessModal(true);
      setTimeout(() => {
        setShowSuccessModal(false);
        router.back();
      }, 1200);
    },
    onError: (error: Error) => {
      console.log('[AddUnit] Error creating unit:', error.message);
      const message = error.message.toLowerCase();
      if (message.includes('row-level security') || message.includes('permission')) {
        Alert.alert('Permission Denied', 'Your account is not admin in Supabase profiles. Set your profile role to admin and try again.');
        return;
      }
      Alert.alert('Error', error.message);
    },
  });

  const toggleInclusion = (item: string) => {
    setSelectedInclusions(prev =>
      prev.includes(item) ? prev.filter(i => i !== item) : [...prev, item]
    );
  };

  const pickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission Needed', 'Please allow photo library access to upload a unit image.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.85,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      setImageUri(result.assets[0].uri);
    }
  };

  const handleSave = async () => {
    if (!name.trim() || !location.trim() || !rent.trim()) {
      Alert.alert('Missing Fields', 'Please fill in unit name, location, and monthly rent.');
      return;
    }

    if (!isDemo && role !== 'admin') {
      Alert.alert('Permission Denied', 'Only admin accounts can add units.');
      return;
    }

    const parsedRent = Number(rent);
    if (!Number.isFinite(parsedRent) || parsedRent <= 0) {
      Alert.alert('Invalid Rent', 'Please enter a valid monthly rent amount.');
      return;
    }

    const parsedSqft = sqft.trim() ? Number.parseInt(sqft, 10) : 0;
    if (!Number.isFinite(parsedSqft) || parsedSqft < 0) {
      Alert.alert('Invalid Area', 'Please enter a valid sqft value.');
      return;
    }

    const parsedBedrooms = bedrooms.trim() ? Number.parseInt(bedrooms, 10) : 1;
    if (!Number.isFinite(parsedBedrooms) || parsedBedrooms < 0) {
      Alert.alert('Invalid Bedrooms', 'Please enter a valid bedrooms value.');
      return;
    }

    const parsedBathrooms = bathrooms.trim() ? Number.parseInt(bathrooms, 10) : 1;
    if (!Number.isFinite(parsedBathrooms) || parsedBathrooms < 0) {
      Alert.alert('Invalid Bathrooms', 'Please enter a valid bathrooms value.');
      return;
    }

    if (isDemo) {
      console.log('[AddUnit] Demo mode - saving locally');
      setShowSuccessModal(true);
      setTimeout(() => {
        setShowSuccessModal(false);
        router.back();
      }, 1000);
      return;
    }

    let imageUrl = 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=400&h=300&fit=crop';

    if (imageUri) {
      try {
        setUploadingImage(true);
        imageUrl = await uploadUnitImage(imageUri, userId);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown upload error';
        Alert.alert(
          'Image Upload Failed',
          `${errorMessage}\n\nMake sure your Supabase storage bucket 'unit-images' exists with upload policy.`
        );
        return;
      } finally {
        setUploadingImage(false);
      }
    }

    createMutation.mutate({
      name: name.trim(),
      description: description.trim(),
      location: location.trim(),
      monthly_rent: parsedRent,
      status: 'available',
      image: imageUrl,
      bedrooms: parsedBedrooms,
      bathrooms: parsedBathrooms,
      sqft: parsedSqft,
      inclusions: selectedInclusions,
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
        <Text style={styles.sectionLabel}>Unit Image</Text>
        <Pressable style={styles.imagePicker} onPress={pickImage}>
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.previewImage} contentFit="cover" />
          ) : (
            <View style={styles.imagePlaceholder}>
              <ImagePlus size={20} color={Colors.textTertiary} />
              <Text style={styles.imagePlaceholderText}>Choose image from gallery</Text>
            </View>
          )}
        </Pressable>
        {imageUri && (
          <Pressable style={styles.removeImageButton} onPress={() => setImageUri(null)}>
            <X size={14} color={Colors.white} />
            <Text style={styles.removeImageText}>Remove image</Text>
          </Pressable>
        )}

        <Text style={styles.sectionLabel}>Basic Information</Text>
        <InputField label="Unit Name" placeholder="e.g. Unit A-101" value={name} onChangeText={setName} />
        <InputField label="Description" placeholder="Describe the unit..." value={description} onChangeText={setDescription} multiline numberOfLines={3} style={{ minHeight: 80, textAlignVertical: 'top' }} />
        <InputField label="Location" placeholder="e.g. Building A, 1st Floor" value={location} onChangeText={setLocation} />

        <Text style={styles.sectionLabel}>Details</Text>
        <View style={styles.row}>
          <View style={styles.halfField}>
            <InputField label="Monthly Rent ($)" placeholder="1200" value={rent} onChangeText={setRent} keyboardType="numeric" />
          </View>
          <View style={styles.halfField}>
            <InputField label="Area (sqft)" placeholder="650" value={sqft} onChangeText={setSqft} keyboardType="numeric" />
          </View>
        </View>
        <View style={styles.row}>
          <View style={styles.halfField}>
            <InputField label="Bedrooms" placeholder="1" value={bedrooms} onChangeText={setBedrooms} keyboardType="numeric" />
          </View>
          <View style={styles.halfField}>
            <InputField label="Bathrooms" placeholder="1" value={bathrooms} onChangeText={setBathrooms} keyboardType="numeric" />
          </View>
        </View>

        <Text style={styles.sectionLabel}>Inclusions</Text>
        <View style={styles.inclusionsGrid}>
          {INCLUSIONS.map((item) => {
            const isSelected = selectedInclusions.includes(item);
            return (
              <Pressable
                key={item}
                style={[styles.inclusionChip, isSelected && styles.inclusionChipActive]}
                onPress={() => toggleInclusion(item)}
              >
                {isSelected && <Check size={14} color={Colors.white} />}
                <Text style={[styles.inclusionText, isSelected && styles.inclusionTextActive]}>
                  {item}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.buttonArea}>
          <ActionButton
            title={uploadingImage ? 'Uploading Image...' : 'Save Unit'}
            onPress={handleSave}
            loading={createMutation.isPending || uploadingImage}
          />
          <ActionButton title="Cancel" onPress={() => router.back()} variant="outline" style={{ marginTop: 10 }} />
        </View>
      </ScrollView>

      <Modal visible={showSuccessModal} transparent animationType="fade">
        <View style={styles.successOverlay}>
          <View style={styles.successCard}>
            <CheckCircle2 size={34} color={Colors.success} />
            <Text style={styles.successTitle}>Unit Saved</Text>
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
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  halfField: {
    flex: 1,
  },
  inclusionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 28,
  },
  inclusionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
  },
  inclusionChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  inclusionText: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
  },
  inclusionTextActive: {
    color: Colors.white,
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
