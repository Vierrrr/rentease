import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Colors from '@/constants/colors';

interface StatusBadgeProps {
  status: string;
  size?: 'small' | 'medium';
}

const statusConfig: Record<string, { bg: string; text: string; label: string }> = {
  available: { bg: Colors.successFaded, text: Colors.success, label: 'Available' },
  occupied: { bg: Colors.accentFaded, text: Colors.accent, label: 'Occupied' },
  pending: { bg: Colors.warningFaded, text: Colors.warning, label: 'Pending' },
  in_progress: { bg: 'rgba(45, 106, 79, 0.1)', text: Colors.primary, label: 'In Progress' },
  resolved: { bg: Colors.successFaded, text: Colors.success, label: 'Resolved' },
  paid: { bg: Colors.successFaded, text: Colors.success, label: 'Paid' },
  overdue: { bg: Colors.dangerFaded, text: Colors.danger, label: 'Overdue' },
  low: { bg: Colors.successFaded, text: Colors.success, label: 'Low' },
  medium: { bg: Colors.warningFaded, text: Colors.warning, label: 'Medium' },
  high: { bg: Colors.dangerFaded, text: Colors.danger, label: 'High' },
};

export default function StatusBadge({ status, size = 'medium' }: StatusBadgeProps) {
  const config = statusConfig[status] ?? { bg: Colors.borderLight, text: Colors.textSecondary, label: status };

  return (
    <View style={[styles.badge, { backgroundColor: config.bg }, size === 'small' && styles.badgeSmall]}>
      <View style={[styles.dot, { backgroundColor: config.text }]} />
      <Text style={[styles.label, { color: config.text }, size === 'small' && styles.labelSmall]}>
        {config.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  badgeSmall: {
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '600' as const,
  },
  labelSmall: {
    fontSize: 10,
  },
});
