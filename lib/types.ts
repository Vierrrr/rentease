export interface Unit {
  id: string;
  name: string;
  description: string;
  location: string;
  monthly_rent: number;
  status: 'available' | 'occupied';
  tenant_name?: string | null;
  image: string;
  bedrooms: number;
  bathrooms: number;
  sqft: number;
  inclusions: string[];
  created_at?: string;
}

export interface Tenant {
  id: string;
  name: string;
  email: string;
  phone: string;
  unit_id: string;
  move_in_date: string;
  avatar: string;
  user_id?: string | null;
  created_at?: string;
}

export interface MaintenanceRequest {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'in_progress' | 'resolved';
  date: string;
  unit_id: string;
  tenant_id: string;
  priority: 'low' | 'medium' | 'high';
  created_at?: string;
}

export interface PaymentRecord {
  id: string;
  amount: number;
  date: string;
  status: 'paid' | 'pending' | 'overdue';
  month: string;
  tenant_id: string;
  created_at?: string;
}

export interface Profile {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'tenant';
  avatar?: string | null;
  created_at?: string;
}
