import React, { useRef, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Animated, ActivityIndicator } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { useQuery } from '@tanstack/react-query';
import { MapPin, Bed, Bath, Maximize, Wifi, Car, Dumbbell, Waves, User } from 'lucide-react-native';
import Colors from '@/constants/colors';
import StatusBadge from '@/components/StatusBadge';
import { fetchTenantByUnitId, fetchUnit } from '@/services/database';
import { currentTenant, units as mockUnits } from '@/mocks/data';
import { useAuth } from '@/contexts/AuthContext';

const inclusionIcons: Record<string, React.ReactNode> = {
  WiFi: <Wifi size={16} color={Colors.primary} />,
  Parking: <Car size={16} color={Colors.primary} />,
  Gym: <Dumbbell size={16} color={Colors.primary} />,
  Pool: <Waves size={16} color={Colors.primary} />,
};

export default function UnitDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isDemo } = useAuth();
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const unitQuery = useQuery({
    queryKey: ['unit', id],
    queryFn: () => fetchUnit(id!),
    enabled: !isDemo && !!id,
  });

  const tenantByUnitQuery = useQuery({
    queryKey: ['tenantByUnit', id],
    queryFn: () => fetchTenantByUnitId(id!),
    enabled: !isDemo && !!id,
  });

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }).start();
  }, []);

  const mockUnit = mockUnits.find(u => u.id === id);
  const rawUnit = isDemo ? mockUnit : unitQuery.data;

  if (!isDemo && unitQuery.isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (!rawUnit) {
    return (
      <View style={styles.center}>
        <Text style={styles.notFound}>Unit not found</Text>
      </View>
    );
  }

  const monthlyRent = isDemo ? (rawUnit as any).monthlyRent : (rawUnit as any).monthly_rent;
  const tenantName = isDemo ? (rawUnit as any).tenantName : (rawUnit as any).tenant_name;
  const tenantAvatar = isDemo ? currentTenant.avatar : tenantByUnitQuery.data?.avatar;

  return (
    <Animated.ScrollView
      style={[styles.container, { opacity: fadeAnim }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Image source={{ uri: rawUnit.image }} style={styles.heroImage} contentFit="cover" />

      <View style={styles.infoSection}>
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <Text style={styles.unitName}>{rawUnit.name}</Text>
            <View style={styles.locationRow}>
              <MapPin size={14} color={Colors.textTertiary} />
              <Text style={styles.locationText}>{rawUnit.location}</Text>
            </View>
          </View>
          <StatusBadge status={rawUnit.status} />
        </View>

        <View style={styles.priceCard}>
          <Text style={styles.priceLabel}>Monthly Rent</Text>
          <Text style={styles.priceValue}>${monthlyRent?.toLocaleString()}<Text style={styles.pricePeriod}>/month</Text></Text>
        </View>

        <View style={styles.featuresCard}>
          <View style={styles.featureItem}>
            <View style={[styles.featureIconWrap, { backgroundColor: '#EFF6FF' }]}>
              <Bed size={20} color="#3B82F6" />
            </View>
            <Text style={styles.featureValue}>{rawUnit.bedrooms}</Text>
            <Text style={styles.featureLabel}>Bedrooms</Text>
          </View>
          <View style={styles.featureDivider} />
          <View style={styles.featureItem}>
            <View style={[styles.featureIconWrap, { backgroundColor: '#F0FDF4' }]}>
              <Bath size={20} color="#22C55E" />
            </View>
            <Text style={styles.featureValue}>{rawUnit.bathrooms}</Text>
            <Text style={styles.featureLabel}>Bathrooms</Text>
          </View>
          <View style={styles.featureDivider} />
          <View style={styles.featureItem}>
            <View style={[styles.featureIconWrap, { backgroundColor: '#FFF7ED' }]}>
              <Maximize size={20} color="#F97316" />
            </View>
            <Text style={styles.featureValue}>{rawUnit.sqft}</Text>
            <Text style={styles.featureLabel}>Sq. Ft.</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Description</Text>
        <Text style={styles.description}>{rawUnit.description}</Text>

        {tenantName && (
          <>
            <Text style={styles.sectionTitle}>Current Tenant</Text>
            <View style={styles.tenantCard}>
              {tenantAvatar ? (
                <Image source={{ uri: tenantAvatar }} style={styles.tenantAvatarImage} contentFit="cover" />
              ) : (
                <View style={styles.tenantAvatar}>
                  <User size={20} color={Colors.primary} />
                </View>
              )}
              <Text style={styles.tenantName}>{tenantName}</Text>
            </View>
          </>
        )}

        <Text style={styles.sectionTitle}>Inclusions</Text>
        <View style={styles.inclusionsGrid}>
          {rawUnit.inclusions.map((item: string) => (
            <View key={item} style={styles.inclusionItem}>
              <View style={styles.inclusionIconWrap}>
                {inclusionIcons[item] ?? <Wifi size={16} color={Colors.primary} />}
              </View>
              <Text style={styles.inclusionLabel}>{item}</Text>
            </View>
          ))}
        </View>
      </View>
    </Animated.ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingBottom: 40,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
  },
  notFound: {
    fontSize: 16,
    color: Colors.textTertiary,
  },
  heroImage: {
    width: '100%',
    height: 260,
  },
  infoSection: {
    padding: 20,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  headerLeft: {
    flex: 1,
    marginRight: 12,
  },
  unitName: {
    fontSize: 24,
    fontWeight: '800' as const,
    color: Colors.textPrimary,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
  },
  locationText: {
    fontSize: 14,
    color: Colors.textTertiary,
  },
  priceCard: {
    backgroundColor: Colors.primaryFaded,
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.primary + '20',
  },
  priceLabel: {
    fontSize: 12,
    color: Colors.primary,
    fontWeight: '600' as const,
    marginBottom: 4,
  },
  priceValue: {
    fontSize: 28,
    fontWeight: '800' as const,
    color: Colors.primary,
  },
  pricePeriod: {
    fontSize: 14,
    fontWeight: '400' as const,
    color: Colors.primaryLight,
  },
  featuresCard: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  featureItem: {
    flex: 1,
    alignItems: 'center',
  },
  featureIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  featureValue: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: Colors.textPrimary,
  },
  featureLabel: {
    fontSize: 11,
    color: Colors.textTertiary,
    marginTop: 2,
    fontWeight: '500' as const,
  },
  featureDivider: {
    width: 1,
    backgroundColor: Colors.borderLight,
    marginVertical: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: Colors.textPrimary,
    marginBottom: 10,
  },
  description: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 22,
    marginBottom: 24,
  },
  tenantCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: 12,
    padding: 14,
    marginBottom: 24,
    gap: 12,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  tenantAvatar: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.primaryFaded,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tenantAvatarImage: {
    width: 40,
    height: 40,
    borderRadius: 12,
  },
  tenantName: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.textPrimary,
  },
  inclusionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  inclusionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.white,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  inclusionIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: Colors.primaryFaded,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inclusionLabel: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
  },
});
