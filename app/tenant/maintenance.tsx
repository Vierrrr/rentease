import React, { useRef, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Animated, Pressable, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Wrench, Plus, Clock, CheckCircle, AlertCircle } from 'lucide-react-native';
import Colors from '@/constants/colors';
import StatusBadge from '@/components/StatusBadge';
import { useAuth } from '@/contexts/AuthContext';
import { fetchMaintenanceRequestsByTenant, fetchTenantByUserId, fetchUnits } from '@/services/database';
import { maintenanceRequests as mockRequests, currentTenant, units as mockUnits } from '@/mocks/data';
import { MaintenanceRequest } from '@/lib/types';

export default function MaintenanceScreen() {
  const router = useRouter();
  const { userId, tenantId, isDemo } = useAuth();
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const tenantQuery = useQuery({
    queryKey: ['tenant', userId],
    queryFn: () => fetchTenantByUserId(userId!),
    enabled: !isDemo && !!userId,
  });

  const resolvedTenantId = isDemo ? currentTenant.id : (tenantQuery.data?.id ?? tenantId);

  const requestsQuery = useQuery({
    queryKey: ['tenantRequests', resolvedTenantId],
    queryFn: () => fetchMaintenanceRequestsByTenant(resolvedTenantId!),
    enabled: !isDemo && !!resolvedTenantId,
  });

  const unitsQuery = useQuery({
    queryKey: ['units'],
    queryFn: fetchUnits,
    enabled: !isDemo,
  });

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }).start();
  }, []);

  const tenantRequests = isDemo
    ? mockRequests.filter(r => r.tenantId === currentTenant.id)
    : (requestsQuery.data ?? []);
  const allUnits = isDemo ? mockUnits : (unitsQuery.data ?? []);
  const isDataLoading = !isDemo && requestsQuery.isLoading;
  const isPendingAssignment = !isDemo && !tenantQuery.isLoading && !tenantQuery.data;

  const statusIcon = (status: string) => {
    switch (status) {
      case 'pending': return <Clock size={18} color={Colors.warning} />;
      case 'in_progress': return <AlertCircle size={18} color={Colors.primary} />;
      case 'resolved': return <CheckCircle size={18} color={Colors.success} />;
      default: return <Wrench size={18} color={Colors.textTertiary} />;
    }
  };

  return (
    <View style={styles.container}>
      <Animated.ScrollView
        style={{ opacity: fadeAnim }}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>Your Requests</Text>
            <Text style={styles.subtitle}>
              {isPendingAssignment
                ? 'Waiting for admin unit assignment'
                : `${tenantRequests.length} total request${tenantRequests.length !== 1 ? 's' : ''}`}
            </Text>
          </View>
          <Pressable
            style={[styles.newButton, isPendingAssignment && styles.newButtonDisabled]}
            onPress={() => router.push('/maintenance-request')}
            disabled={isPendingAssignment}
          >
            <Plus size={18} color={Colors.white} />
            <Text style={styles.newButtonText}>New</Text>
          </Pressable>
        </View>

        {isDataLoading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : isPendingAssignment ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Wrench size={36} color={Colors.textTertiary} />
            </View>
            <Text style={styles.emptyTitle}>Not Assigned Yet</Text>
            <Text style={styles.emptyText}>An admin needs to assign your account to a unit before requests can be submitted.</Text>
          </View>
        ) : tenantRequests.length > 0 ? (
          tenantRequests.map((req, index) => {
            const unitId = isDemo ? (req as any).unitId : (req as any).unit_id;
            const unit = allUnits.find(u => u.id === unitId);
            return (
              <RequestCard key={req.id} req={req} unit={unit} index={index} statusIcon={statusIcon} />
            );
          })
        ) : (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Wrench size={36} color={Colors.textTertiary} />
            </View>
            <Text style={styles.emptyTitle}>No Requests Yet</Text>
            <Text style={styles.emptyText}>Tap the button above to submit a maintenance request</Text>
          </View>
        )}
      </Animated.ScrollView>
    </View>
  );
}

interface RequestCardProps {
  req: MaintenanceRequest | typeof mockRequests[0];
  unit: any;
  index: number;
  statusIcon: (status: string) => React.ReactNode;
}

function RequestCard({ req, unit, index, statusIcon }: RequestCardProps) {
  const slideAnim = useRef(new Animated.Value(30)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, delay: index * 100, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 400, delay: index * 100, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <Animated.View style={[styles.card, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
      <View style={styles.cardTop}>
        <View style={styles.cardIconWrap}>
          {statusIcon(req.status)}
        </View>
        <View style={styles.cardInfo}>
          <Text style={styles.cardTitle}>{req.title}</Text>
          <Text style={styles.cardDate}>{new Date(req.date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</Text>
        </View>
        <StatusBadge status={req.priority} size="small" />
      </View>
      <Text style={styles.cardDesc} numberOfLines={2}>{req.description}</Text>
      <View style={styles.cardBottom}>
        {unit && <Text style={styles.cardUnit}>{unit.name}</Text>}
        <StatusBadge status={req.status} size="small" />
      </View>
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textTertiary,
    marginTop: 2,
  },
  newButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  newButtonText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.white,
  },
  newButtonDisabled: {
    opacity: 0.5,
  },
  loadingWrap: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  cardIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.inputBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  cardInfo: {
    flex: 1,
    marginRight: 10,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.textPrimary,
  },
  cardDate: {
    fontSize: 12,
    color: Colors.textTertiary,
    marginTop: 2,
  },
  cardDesc: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 18,
    marginBottom: 12,
  },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  cardUnit: {
    fontSize: 12,
    color: Colors.textTertiary,
    fontWeight: '500' as const,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: Colors.inputBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: Colors.textPrimary,
    marginBottom: 6,
  },
  emptyText: {
    fontSize: 14,
    color: Colors.textTertiary,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
});
