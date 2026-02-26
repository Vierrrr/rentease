export interface Unit {
  id: string;
  name: string;
  description: string;
  location: string;
  monthlyRent: number;
  status: 'available' | 'occupied';
  tenantName?: string;
  image: string;
  bedrooms: number;
  bathrooms: number;
  sqft: number;
  inclusions: string[];
}

export interface Tenant {
  id: string;
  name: string;
  email: string;
  phone: string;
  unitId: string;
  moveInDate: string;
  avatar: string;
}

export interface MaintenanceRequest {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'in_progress' | 'resolved';
  date: string;
  unitId: string;
  tenantId: string;
  priority: 'low' | 'medium' | 'high';
}

export interface PaymentRecord {
  id: string;
  amount: number;
  date: string;
  status: 'paid' | 'pending' | 'overdue';
  month: string;
}

export const units: Unit[] = [
  {
    id: '1',
    name: 'Unit A-101',
    description: 'Spacious studio apartment with modern finishes and plenty of natural light.',
    location: 'Building A, 1st Floor',
    monthlyRent: 1200,
    status: 'occupied',
    tenantName: 'Sarah Johnson',
    image: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=400&h=300&fit=crop',
    bedrooms: 1,
    bathrooms: 1,
    sqft: 650,
    inclusions: ['WiFi', 'Parking', 'Laundry'],
  },
  {
    id: '2',
    name: 'Unit A-202',
    description: 'Two-bedroom apartment with balcony overlooking the garden.',
    location: 'Building A, 2nd Floor',
    monthlyRent: 1800,
    status: 'available',
    image: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=400&h=300&fit=crop',
    bedrooms: 2,
    bathrooms: 1,
    sqft: 950,
    inclusions: ['WiFi', 'Parking', 'Gym', 'Pool'],
  },
  {
    id: '3',
    name: 'Unit B-103',
    description: 'Cozy one-bedroom unit with updated kitchen and bathroom.',
    location: 'Building B, 1st Floor',
    monthlyRent: 1400,
    status: 'occupied',
    tenantName: 'Mike Chen',
    image: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=400&h=300&fit=crop',
    bedrooms: 1,
    bathrooms: 1,
    sqft: 720,
    inclusions: ['WiFi', 'Laundry', 'Storage'],
  },
  {
    id: '4',
    name: 'Unit B-301',
    description: 'Premium penthouse with panoramic city views and rooftop access.',
    location: 'Building B, 3rd Floor',
    monthlyRent: 2500,
    status: 'available',
    image: 'https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=400&h=300&fit=crop',
    bedrooms: 3,
    bathrooms: 2,
    sqft: 1400,
    inclusions: ['WiFi', 'Parking', 'Gym', 'Pool', 'Rooftop', 'Concierge'],
  },
  {
    id: '5',
    name: 'Unit C-102',
    description: 'Modern loft-style apartment with high ceilings and open floor plan.',
    location: 'Building C, 1st Floor',
    monthlyRent: 1600,
    status: 'occupied',
    tenantName: 'Emily Davis',
    image: 'https://images.unsplash.com/photo-1536376072261-38c75010e6c9?w=400&h=300&fit=crop',
    bedrooms: 2,
    bathrooms: 1,
    sqft: 880,
    inclusions: ['WiFi', 'Parking', 'Laundry', 'Gym'],
  },
  {
    id: '6',
    name: 'Unit C-205',
    description: 'Bright corner unit with double exposure and hardwood floors.',
    location: 'Building C, 2nd Floor',
    monthlyRent: 1350,
    status: 'available',
    image: 'https://images.unsplash.com/photo-1554995207-c18c203602cb?w=400&h=300&fit=crop',
    bedrooms: 1,
    bathrooms: 1,
    sqft: 700,
    inclusions: ['WiFi', 'Storage', 'Laundry'],
  },
];

export const tenants: Tenant[] = [
  {
    id: '1',
    name: 'Sarah Johnson',
    email: 'sarah.j@email.com',
    phone: '+1 (555) 123-4567',
    unitId: '1',
    moveInDate: '2024-03-15',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop',
  },
  {
    id: '2',
    name: 'Mike Chen',
    email: 'mike.chen@email.com',
    phone: '+1 (555) 234-5678',
    unitId: '3',
    moveInDate: '2024-01-10',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop',
  },
  {
    id: '3',
    name: 'Emily Davis',
    email: 'emily.d@email.com',
    phone: '+1 (555) 345-6789',
    unitId: '5',
    moveInDate: '2024-06-01',
    avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&h=100&fit=crop',
  },
];

export const maintenanceRequests: MaintenanceRequest[] = [
  {
    id: '1',
    title: 'Leaky Kitchen Faucet',
    description: 'The kitchen faucet has been dripping consistently for the past week.',
    status: 'in_progress',
    date: '2025-02-20',
    unitId: '1',
    tenantId: '1',
    priority: 'medium',
  },
  {
    id: '2',
    title: 'AC Not Cooling',
    description: 'Air conditioning unit is running but not producing cold air.',
    status: 'pending',
    date: '2025-02-22',
    unitId: '3',
    tenantId: '2',
    priority: 'high',
  },
  {
    id: '3',
    title: 'Bathroom Light Flickering',
    description: 'The main bathroom light fixture has been flickering intermittently.',
    status: 'resolved',
    date: '2025-02-10',
    unitId: '5',
    tenantId: '3',
    priority: 'low',
  },
];

export const paymentHistory: PaymentRecord[] = [
  { id: '1', amount: 1200, date: '2025-02-01', status: 'paid', month: 'February 2025' },
  { id: '2', amount: 1200, date: '2025-01-01', status: 'paid', month: 'January 2025' },
  { id: '3', amount: 1200, date: '2024-12-01', status: 'paid', month: 'December 2024' },
  { id: '4', amount: 1200, date: '2025-03-01', status: 'pending', month: 'March 2025' },
];

export const adminStats = {
  totalUnits: units.length,
  occupiedUnits: units.filter(u => u.status === 'occupied').length,
  availableUnits: units.filter(u => u.status === 'available').length,
  monthlyRevenue: units.filter(u => u.status === 'occupied').reduce((sum, u) => sum + u.monthlyRent, 0),
  pendingMaintenance: maintenanceRequests.filter(r => r.status === 'pending').length,
  totalTenants: tenants.length,
};

export const currentTenantUnit = units[0];
export const currentTenant = tenants[0];
