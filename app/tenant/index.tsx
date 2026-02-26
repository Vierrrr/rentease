import React, { useRef, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Animated, Pressable, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { useQuery } from '@tanstack/react-query';
import { MapPin, Bed, Bath, Maximize, CreditCard, CheckCircle, Clock, Wrench, Plus } from 'lucide-react-native';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import StatusBadge from '@/components/StatusBadge';
import { fetchTenantByUserId, fetchUnits, fetchPaymentsByTenant, fetchMaintenanceRequestsByTenant } from '@/services/database';
import { currentTenantUnit, currentTenant, paymentHistory, maintenanceRequests as mockRequests } from '@/mocks/data';

export default function TenantDashboard() {
  const { userName, userId, tenantId, isDemo } = useAuth();
  const router = useRouter();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  const tenantQuery = useQuery({
    queryKey: ['tenant', userId],
    queryFn: () => fetchTenantByUserId(userId!),
    enabled: !isDemo && !!userId,
  });

  const unitsQuery = useQuery({
    queryKey: ['units'],
    queryFn: fetchUnits,
    enabled: !isDemo,
  });

  const resolvedTenantId = isDemo ? 'demo-tenant-1' : (tenantQuery.data?.id ?? tenantId);

  const paymentsQuery = useQuery({
    queryKey: ['payments', resolvedTenantId],
    queryFn: () => fetchPaymentsByTenant(resolvedTenantId!),
    enabled: !isDemo && !!resolvedTenantId,
  });

  const requestsQuery = useQuery({
    queryKey: ['tenantRequests', resolvedTenantId],
    queryFn: () => fetchMaintenanceRequestsByTenant(resolvedTenantId!),
    enabled: !isDemo && !!resolvedTenantId,
  });

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
    ]).start();
  }, []);

  const isDataLoading = !isDemo && (tenantQuery.isLoading || unitsQuery.isLoading);
  const isPendingAssignment = !isDemo && !tenantQuery.isLoading && !tenantQuery.data;

  const tenant = isDemo ? currentTenant : tenantQuery.data;
  const allUnits = isDemo ? [currentTenantUnit] : (unitsQuery.data ?? []);
  const unitId = isDemo ? currentTenant.unitId : (tenant as any)?.unit_id;
  const tenantUnit = allUnits.find(u => u.id === unitId);
  const payments = isDemo ? paymentHistory : (paymentsQuery.data ?? []);
  const tenantRequests = isDemo
    ? mockRequests.filter(r => r.tenantId === currentTenant.id)
    : (requestsQuery.data ?? []);

  const unitMonthlyRent = tenantUnit ? (isDemo ? (tenantUnit as any).monthlyRent : (tenantUnit as any).monthly_rent) : 0;
  const unitBedrooms = tenantUnit?.bedrooms ?? 0;
  const unitBathrooms = tenantUnit?.bathrooms ?? 0;
  const unitSqft = tenantUnit?.sqft ?? 0;

  const pendingPayment = payments.find(p => p.status === 'pending');

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
        <View style={styles.greetSection}>
          <Text style={styles.greeting}>Welcome home,</Text>
          <Text style={styles.userName}>{userName} 🏠</Text>
        </View>

        {isDataLoading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : isPendingAssignment ? (
          <View style={styles.pendingCard}>
            <Text style={styles.pendingTitle}>Account Created</Text>
            <Text style={styles.pendingText}>
              Your tenant account is waiting for admin assignment to a unit.
            </Text>
          </View>
        ) : tenantUnit ? (
          <>
            <View style={styles.unitCard}>
              <Image source={{ uri: tenantUnit.image }} style={styles.unitImage} contentFit="cover" />
              <View style={styles.unitOverlay}>
                <View style={styles.unitBadge}>
                  <Text style={styles.unitBadgeText}>Current Unit</Text>
                </View>
              </View>
              <View style={styles.unitInfo}>
                <Text style={styles.unitName}>{tenantUnit.name}</Text>
                <View style={styles.locationRow}>
                  <MapPin size={13} color={Colors.textTertiary} />
                  <Text style={styles.locationText}>{tenantUnit.location}</Text>
                </View>
                <View style={styles.featuresRow}>
                  <View style={styles.feature}>
                    <Bed size={14} color={Colors.textSecondary} />
                    <Text style={styles.featureText}>{unitBedrooms} Bed</Text>
                  </View>
                  <View style={styles.dot} />
                  <View style={styles.feature}>
                    <Bath size={14} color={Colors.textSecondary} />
                    <Text style={styles.featureText}>{unitBathrooms} Bath</Text>
                  </View>
                  <View style={styles.dot} />
                  <View style={styles.feature}>
                    <Maximize size={14} color={Colors.textSecondary} />
                    <Text style={styles.featureText}>{unitSqft} sqft</Text>
                  </View>
                </View>
                <View style={styles.rentRow}>
                  <Text style={styles.rentLabel}>Monthly Rent</Text>
                  <Text style={styles.rentValue}>${unitMonthlyRent.toLocaleString()}<Text style={styles.rentPeriod}>/mo</Text></Text>
                </View>
              </View>
            </View>

            <Text style={styles.sectionTitle}>Payment Status</Text>
            <View style={styles.paymentCard}>
              {pendingPayment ? (
                <View style={styles.paymentAlert}>
                  <View style={[styles.paymentIconWrap, { backgroundColor: Colors.warningFaded }]}>
                    <Clock size={20} color={Colors.warning} />
                  </View>
                  <View style={styles.paymentInfo}>
                    <Text style={styles.paymentAlertTitle}>Payment Due</Text>
                    <Text style={styles.paymentAlertSub}>{pendingPayment.month}</Text>
                  </View>
                  <Text style={styles.paymentAmount}>${pendingPayment.amount.toLocaleString()}</Text>
                </View>
              ) : (
                <View style={styles.paymentAlert}>
                  <View style={[styles.paymentIconWrap, { backgroundColor: Colors.successFaded }]}>
                    <CheckCircle size={20} color={Colors.success} />
                  </View>
                  <View style={styles.paymentInfo}>
                    <Text style={styles.paymentAlertTitle}>All Caught Up!</Text>
                    <Text style={styles.paymentAlertSub}>No pending payments</Text>
                  </View>
                </View>
              )}
              <View style={styles.paymentDivider} />
              <Text style={styles.recentLabel}>Recent Payments</Text>
              {payments.slice(0, 3).map((payment) => (
                <View key={payment.id} style={styles.paymentRow}>
                  <View style={styles.paymentRowLeft}>
                    <CreditCard size={14} color={Colors.textTertiary} />
                    <Text style={styles.paymentMonth}>{payment.month}</Text>
                  </View>
                  <View style={styles.paymentRowRight}>
                    <Text style={styles.paymentRowAmount}>${payment.amount.toLocaleString()}</Text>
                    <StatusBadge status={payment.status} size="small" />
                  </View>
                </View>
              ))}
            </View>
          </>
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No unit assigned yet</Text>
          </View>
        )}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Maintenance</Text>
          <Pressable
            disabled={isPendingAssignment}
            onPress={() => router.push('/maintenance-request')}
            style={isPendingAssignment ? { opacity: 0.5 } : undefined}
          >
            <View style={styles.newRequestBtn}>
              <Plus size={14} color={Colors.white} />
              <Text style={styles.newRequestText}>New Request</Text>
            </View>
          </Pressable>
        </View>

        {tenantRequests.length > 0 ? (
          tenantRequests.map((req) => (
            <View key={req.id} style={styles.requestCard}>
              <View style={styles.requestTop}>
                <View style={styles.requestIconWrap}>
                  <Wrench size={16} color={Colors.textSecondary} />
                </View>
                <View style={styles.requestInfo}>
                  <Text style={styles.requestTitle}>{req.title}</Text>
                  <Text style={styles.requestDate}>{new Date(req.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</Text>
                </View>
                <StatusBadge status={req.status} size="small" />
              </View>
            </View>
          ))
        ) : (
          <View style={styles.emptyRequests}>
            <Wrench size={32} color={Colors.textTertiary} />
            <Text style={styles.emptyRequestText}>No maintenance requests</Text>
          </View>
        )}
      </Animated.View>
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
  loadingWrap: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  unitCard: {
    backgroundColor: Colors.white,
    borderRadius: 18,
    overflow: 'hidden',
    marginBottom: 28,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  unitImage: {
    width: '100%',
    height: 180,
  },
  unitOverlay: {
    position: 'absolute',
    top: 12,
    left: 12,
  },
  unitBadge: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
  },
  unitBadgeText: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: Colors.white,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
  unitInfo: {
    padding: 18,
  },
  unitName: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: Colors.textPrimary,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
    marginBottom: 14,
  },
  locationText: {
    fontSize: 13,
    color: Colors.textTertiary,
  },
  featuresRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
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
  dot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: Colors.border,
    marginHorizontal: 10,
  },
  rentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
  },
  rentLabel: {
    fontSize: 13,
    color: Colors.textTertiary,
    fontWeight: '500' as const,
  },
  rentValue: {
    fontSize: 22,
    fontWeight: '800' as const,
    color: Colors.primary,
  },
  rentPeriod: {
    fontSize: 13,
    fontWeight: '400' as const,
    color: Colors.textTertiary,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700' as const,
    color: Colors.textPrimary,
    marginBottom: 14,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  newRequestBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  newRequestText: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: Colors.white,
  },
  paymentCard: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 16,
    marginBottom: 28,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  paymentAlert: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  paymentIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  paymentInfo: {
    flex: 1,
  },
  paymentAlertTitle: {
    fontSize: 15,
    fontWeight: '700' as const,
    color: Colors.textPrimary,
  },
  paymentAlertSub: {
    fontSize: 12,
    color: Colors.textTertiary,
    marginTop: 2,
  },
  paymentAmount: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: Colors.warning,
  },
  paymentDivider: {
    height: 1,
    backgroundColor: Colors.borderLight,
    marginVertical: 14,
  },
  recentLabel: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
    marginBottom: 10,
  },
  paymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  paymentRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  paymentMonth: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  paymentRowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  paymentRowAmount: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.textPrimary,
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
  requestIconWrap: {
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
  requestDate: {
    fontSize: 12,
    color: Colors.textTertiary,
    marginTop: 2,
  },
  emptyRequests: {
    backgroundColor: Colors.white,
    borderRadius: 14,
    padding: 32,
    alignItems: 'center',
    gap: 8,
  },
  emptyRequestText: {
    fontSize: 14,
    color: Colors.textTertiary,
  },
  emptyCard: {
    backgroundColor: Colors.white,
    borderRadius: 14,
    padding: 32,
    alignItems: 'center',
    marginBottom: 28,
  },
  emptyText: {
    fontSize: 14,
    color: Colors.textTertiary,
  },
  pendingCard: {
    backgroundColor: Colors.white,
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
    marginBottom: 28,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  pendingTitle: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: Colors.textPrimary,
    marginBottom: 6,
  },
  pendingText: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});
