import React, { useRef, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Animated, Pressable, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Building, Users, DollarSign, Home, Plus, UserPlus, Wrench, TrendingUp } from 'lucide-react-native';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import SummaryCard from '@/components/SummaryCard';
import StatusBadge from '@/components/StatusBadge';
import { fetchAdminStats, fetchMaintenanceRequests, fetchUnits } from '@/services/database';
import { adminStats as mockStats, maintenanceRequests as mockRequests, units as mockUnits } from '@/mocks/data';

export default function AdminDashboard() {
  const { userName, isDemo } = useAuth();
  const router = useRouter();
  const greetAnim = useRef(new Animated.Value(0)).current;
  const greetSlide = useRef(new Animated.Value(-20)).current;

  const statsQuery = useQuery({
    queryKey: ['adminStats'],
    queryFn: fetchAdminStats,
    enabled: !isDemo,
  });

  const requestsQuery = useQuery({
    queryKey: ['maintenanceRequests'],
    queryFn: fetchMaintenanceRequests,
    enabled: !isDemo,
  });

  const unitsQuery = useQuery({
    queryKey: ['units'],
    queryFn: fetchUnits,
    enabled: !isDemo,
  });

  useEffect(() => {
    Animated.parallel([
      Animated.timing(greetAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(greetSlide, { toValue: 0, duration: 500, useNativeDriver: true }),
    ]).start();
  }, []);

  const stats = isDemo ? mockStats : (statsQuery.data ?? {
    totalUnits: 0,
    occupiedUnits: 0,
    availableUnits: 0,
    monthlyRevenue: 0,
    pendingMaintenance: 0,
    totalTenants: 0,
  });

  const allRequests = isDemo ? mockRequests : (requestsQuery.data ?? []);
  const allUnits = isDemo ? mockUnits : (unitsQuery.data ?? []);
  const recentRequests = allRequests.slice(0, 3);

  const isDataLoading = !isDemo && (statsQuery.isLoading || requestsQuery.isLoading);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Animated.View style={[styles.greetSection, { opacity: greetAnim, transform: [{ translateY: greetSlide }] }]}>
        <Text style={styles.greeting}>Good morning,</Text>
        <Text style={styles.userName}>{userName} 👋</Text>
        <Text style={styles.greetSub}>Here's your property overview</Text>
      </Animated.View>

      {isDataLoading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <>
          <View style={styles.statsGrid}>
            <View style={styles.statsRow}>
              <SummaryCard
                title="Total Units"
                value={stats.totalUnits}
                icon={<Building size={20} color={Colors.primary} />}
                accent={Colors.primary}
                index={0}
              />
              <SummaryCard
                title="Occupied"
                value={stats.occupiedUnits}
                icon={<Home size={20} color={Colors.accent} />}
                accent={Colors.accent}
                index={1}
              />
            </View>
            <View style={styles.statsRow}>
              <SummaryCard
                title="Available"
                value={stats.availableUnits}
                icon={<TrendingUp size={20} color={Colors.success} />}
                accent={Colors.success}
                index={2}
              />
              <SummaryCard
                title="Revenue"
                value={`$${stats.monthlyRevenue.toLocaleString()}`}
                icon={<DollarSign size={20} color={Colors.warning} />}
                accent={Colors.warning}
                index={3}
              />
            </View>
          </View>

          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionsRow}>
            <Pressable style={styles.actionCard} onPress={() => router.push('/add-unit')}>
              <View style={[styles.actionIcon, { backgroundColor: Colors.primaryFaded }]}>
                <Plus size={20} color={Colors.primary} />
              </View>
              <Text style={styles.actionLabel}>Add Unit</Text>
            </Pressable>
            <Pressable style={styles.actionCard} onPress={() => router.push('/admin/tenants')}>
              <View style={[styles.actionIcon, { backgroundColor: Colors.accentFaded }]}>
                <UserPlus size={20} color={Colors.accent} />
              </View>
              <Text style={styles.actionLabel}>Tenants</Text>
            </Pressable>
            <Pressable style={styles.actionCard} onPress={() => router.push('/admin/units')}>
              <View style={[styles.actionIcon, { backgroundColor: Colors.successFaded }]}>
                <Building size={20} color={Colors.success} />
              </View>
              <Text style={styles.actionLabel}>Units</Text>
            </Pressable>
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Maintenance</Text>
            <Text style={styles.seeAll}>See All</Text>
          </View>
          {recentRequests.length > 0 ? (
            recentRequests.map((req) => {
              const unit = allUnits.find(u => u.id === (isDemo ? (req as any).unitId : (req as any).unit_id));
              return (
                <View key={req.id} style={styles.requestCard}>
                  <View style={styles.requestTop}>
                    <View style={styles.requestIcon}>
                      <Wrench size={16} color={Colors.textSecondary} />
                    </View>
                    <View style={styles.requestInfo}>
                      <Text style={styles.requestTitle} numberOfLines={1}>{req.title}</Text>
                      <Text style={styles.requestUnit}>{unit?.name ?? 'Unknown Unit'}</Text>
                    </View>
                    <StatusBadge status={req.status} size="small" />
                  </View>
                </View>
              );
            })
          ) : (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No maintenance requests yet</Text>
            </View>
          )}
        </>
      )}
    </ScrollView>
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
  greetSection: {
    marginBottom: 24,
  },
  greeting: {
    fontSize: 15,
    color: Colors.textTertiary,
    fontWeight: '500' as const,
  },
  userName: {
    fontSize: 26,
    fontWeight: '800' as const,
    color: Colors.textPrimary,
    marginTop: 2,
  },
  greetSub: {
    fontSize: 13,
    color: Colors.textTertiary,
    marginTop: 4,
  },
  loadingWrap: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  statsGrid: {
    gap: 12,
    marginBottom: 28,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700' as const,
    color: Colors.textPrimary,
    marginBottom: 14,
  },
  seeAll: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: '600' as const,
    marginBottom: 14,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 28,
  },
  actionCard: {
    flex: 1,
    backgroundColor: Colors.white,
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: 'center',
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  actionIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  actionLabel: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
  },
  requestCard: {
    backgroundColor: Colors.white,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  requestTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  requestIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.inputBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  requestInfo: {
    flex: 1,
    marginRight: 10,
  },
  requestTitle: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.textPrimary,
  },
  requestUnit: {
    fontSize: 12,
    color: Colors.textTertiary,
    marginTop: 2,
  },
  emptyCard: {
    backgroundColor: Colors.white,
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: Colors.textTertiary,
  },
});