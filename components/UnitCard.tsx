import React, { useRef } from 'react';
import { View, Text, StyleSheet, Pressable, Animated } from 'react-native';
import { Image } from 'expo-image';
import { MapPin, Bed, Bath, Maximize } from 'lucide-react-native';
import Colors from '@/constants/colors';
import StatusBadge from '@/components/StatusBadge';
interface Unit {
  id: string;
  name: string;
  description: string;
  location: string;
  monthlyRent: number;
  status: 'available' | 'occupied';
  tenantName?: string | null;
  image: string;
  bedrooms: number;
  bathrooms: number;
  sqft: number;
  inclusions: string[];
}

interface UnitCardProps {
  unit: Unit;
  onPress?: () => void;
}

export default function UnitCard({ unit, onPress }: UnitCardProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.97,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 3,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Pressable onPress={onPress} onPressIn={handlePressIn} onPressOut={handlePressOut}>
      <Animated.View style={[styles.card, { transform: [{ scale: scaleAnim }] }]}>
        <Image source={{ uri: unit.image }} style={styles.image} contentFit="cover" />
        <View style={styles.badgeOverlay}>
          <StatusBadge status={unit.status} size="small" />
        </View>
        <View style={styles.content}>
          <View style={styles.header}>
            <Text style={styles.name} numberOfLines={1}>{unit.name}</Text>
            <Text style={styles.rent}>${unit.monthlyRent.toLocaleString()}<Text style={styles.rentPeriod}>/mo</Text></Text>
          </View>
          <View style={styles.locationRow}>
            <MapPin size={13} color={Colors.textTertiary} />
            <Text style={styles.location} numberOfLines={1}>{unit.location}</Text>
          </View>
          <View style={styles.features}>
            <View style={styles.feature}>
              <Bed size={14} color={Colors.textSecondary} />
              <Text style={styles.featureText}>{unit.bedrooms} Bed</Text>
            </View>
            <View style={styles.featureDot} />
            <View style={styles.feature}>
              <Bath size={14} color={Colors.textSecondary} />
              <Text style={styles.featureText}>{unit.bathrooms} Bath</Text>
            </View>
            <View style={styles.featureDot} />
            <View style={styles.feature}>
              <Maximize size={14} color={Colors.textSecondary} />
              <Text style={styles.featureText}>{unit.sqft} sqft</Text>
            </View>
          </View>
        </View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
    marginBottom: 16,
  },
  image: {
    width: '100%',
    height: 180,
  },
  badgeOverlay: {
    position: 'absolute',
    top: 12,
    left: 12,
  },
  content: {
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  name: {
    fontSize: 17,
    fontWeight: '700' as const,
    color: Colors.textPrimary,
    flex: 1,
    marginRight: 8,
  },
  rent: {
    fontSize: 17,
    fontWeight: '700' as const,
    color: Colors.primary,
  },
  rentPeriod: {
    fontSize: 12,
    fontWeight: '400' as const,
    color: Colors.textTertiary,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 12,
  },
  location: {
    fontSize: 13,
    color: Colors.textTertiary,
  },
  features: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  featureText: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '500' as const,
  },
  featureDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: Colors.border,
    marginHorizontal: 10,
  },
});
