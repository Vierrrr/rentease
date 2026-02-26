import React from 'react';
import { Tabs } from 'expo-router';
import { LayoutDashboard, Building, Users, LogOut } from 'lucide-react-native';
import { Pressable } from 'react-native';
import { Image } from 'expo-image';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'expo-router';

export default function AdminLayout() {
  const { logout } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.replace('/');
  };

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textTertiary,
        tabBarStyle: {
          backgroundColor: Colors.white,
          borderTopWidth: 0,
          position: 'absolute',
          left: 16,
          right: 16,
          bottom: 16,
          borderRadius: 18,
          height: 62,
          paddingTop: 6,
          shadowColor: Colors.black,
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.12,
          shadowRadius: 16,
          elevation: 10,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600' as const,
        },
        headerStyle: {
          backgroundColor: Colors.background,
        },
        headerTitleStyle: {
          fontWeight: '700' as const,
          fontSize: 18,
          color: Colors.textPrimary,
        },
        headerTitleAlign: 'center',
        headerTitle: '',
        headerShadowVisible: false,
        headerLeft: () => (
          <Image
            source={require('@/assets/images/rentease-logo-transparent.png')}
            style={{ width: 110, height: 110, marginLeft: 16 }}
            contentFit="contain"
          />
        ),
        headerRight: () => (
          <Pressable onPress={handleLogout} style={{ marginRight: 16 }}>
            <LogOut size={20} color={Colors.textTertiary} />
          </Pressable>
        ),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: '',
          tabBarLabel: 'Dashboard',
          tabBarIcon: ({ color, size }) => <LayoutDashboard size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="units"
        options={{
          title: '',
          tabBarLabel: 'Units',
          tabBarIcon: ({ color, size }) => <Building size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="tenants"
        options={{
          title: '',
          tabBarLabel: 'Tenants',
          tabBarIcon: ({ color, size }) => <Users size={size} color={color} />,
        }}
      />
    </Tabs>
  );
}
