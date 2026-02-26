import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Animated, ActivityIndicator, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Plus, Search } from 'lucide-react-native';
import Colors from '@/constants/colors';
import UnitCard from '@/components/UnitCard';
import { fetchUnits } from '@/services/database';
import { units as mockUnits } from '@/mocks/data';
import { useAuth } from '@/contexts/AuthContext';

type FilterType = 'all' | 'available' | 'occupied';

export default function UnitsScreen() {
  const router = useRouter();
  const { isDemo } = useAuth();
  const [filter, setFilter] = useState<FilterType>('all');
  const [search, setSearch] = useState('');
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const unitsQuery = useQuery({
    queryKey: ['units'],
    queryFn: fetchUnits,
    enabled: !isDemo,
  });

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }).start();
  }, []);

  const allUnits = isDemo ? mockUnits : (unitsQuery.data ?? []);
  const filteredByStatus = filter === 'all'
    ? allUnits
    : allUnits.filter(u => u.status === filter);

  const normalizedSearch = search.trim().toLowerCase();
  const filteredUnits = normalizedSearch
    ? filteredByStatus.filter((u) => {
        const monthlyRent = isDemo ? String((u as any).monthlyRent ?? '') : String((u as any).monthly_rent ?? '');
        return [
          u.name,
          u.location,
          u.description,
          monthlyRent,
          u.status,
        ].join(' ').toLowerCase().includes(normalizedSearch);
      })
    : filteredByStatus;

  const filters: { key: FilterType; label: string }[] = [
    { key: 'all', label: 'All Units' },
    { key: 'available', label: 'Available' },
    { key: 'occupied', label: 'Occupied' },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <View style={styles.searchBar}>
          <Search size={18} color={Colors.textTertiary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search units..."
            placeholderTextColor={Colors.textTertiary}
            underlineColorAndroid="transparent"
            value={search}
            onChangeText={setSearch}
          />
        </View>
        <Pressable style={styles.addButton} onPress={() => router.push('/add-unit')}>
          <Plus size={20} color={Colors.white} />
        </Pressable>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll} contentContainerStyle={styles.filterRow}>
        {filters.map((f) => (
          <Pressable
            key={f.key}
            style={[styles.filterChip, filter === f.key && styles.filterChipActive]}
            onPress={() => setFilter(f.key)}
          >
            <Text style={[styles.filterText, filter === f.key && styles.filterTextActive]}>{f.label}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <Animated.View style={{ opacity: fadeAnim, flex: 1 }}>
        {!isDemo && unitsQuery.isLoading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
            <Text style={styles.resultCount}>{filteredUnits.length} unit{filteredUnits.length !== 1 ? 's' : ''} found</Text>
            {filteredUnits.map((unit) => (
              <UnitCard
                key={unit.id}
                unit={{
                  id: unit.id,
                  name: unit.name,
                  description: unit.description,
                  location: unit.location,
                  monthlyRent: isDemo ? (unit as any).monthlyRent : (unit as any).monthly_rent,
                  status: unit.status,
                  tenantName: isDemo ? (unit as any).tenantName : (unit as any).tenant_name,
                  image: unit.image,
                  bedrooms: unit.bedrooms,
                  bathrooms: unit.bathrooms,
                  sqft: unit.sqft,
                  inclusions: unit.inclusions,
                }}
                onPress={() => router.push(`/unit-details/${unit.id}`)}
              />
            ))}
          </ScrollView>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  topBar: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 10,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: 12,
    height: 46,
    paddingHorizontal: 14,
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: Colors.textPrimary,
    paddingVertical: 0,
  },
  addButton: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  filterScroll: {
    maxHeight: 50,
    marginTop: 12,
  },
  filterRow: {
    paddingHorizontal: 20,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterChipActive: {
    backgroundColor: Colors.primary,
  },
  filterText: {
    fontSize: 13,
    lineHeight: 16,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
  },
  filterTextActive: {
    color: Colors.white,
  },
  listContent: {
    padding: 20,
    paddingBottom: 40,
  },
  resultCount: {
    fontSize: 13,
    color: Colors.textTertiary,
    marginBottom: 14,
    fontWeight: '500' as const,
  },
  loadingWrap: {
    paddingVertical: 60,
    alignItems: 'center',
  },
});
