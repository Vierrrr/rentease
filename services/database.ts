import { supabase } from '@/lib/supabase';
import { Unit, Tenant, MaintenanceRequest, PaymentRecord, Profile } from '@/lib/types';

export async function fetchProfile(userId: string): Promise<Profile | null> {
  console.log('[DB] Fetching profile for user:', userId);
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) {
    console.log('[DB] Profile fetch error:', error.message);
    return null;
  }
  return data;
}

export async function fetchUnits(): Promise<Unit[]> {
  console.log('[DB] Fetching units');
  const { data, error } = await supabase
    .from('units')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.log('[DB] Units fetch error:', error.message);
    throw new Error(error.message);
  }
  return data ?? [];
}

export async function fetchUnit(id: string): Promise<Unit | null> {
  console.log('[DB] Fetching unit:', id);
  const { data, error } = await supabase
    .from('units')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    console.log('[DB] Unit fetch error:', error.message);
    return null;
  }
  return data;
}

export async function createUnit(unit: Omit<Unit, 'id' | 'created_at'>): Promise<Unit> {
  console.log('[DB] Creating unit:', unit.name);
  const { data, error } = await supabase
    .from('units')
    .insert(unit)
    .select()
    .single();

  if (error) {
    console.log('[DB] Unit create error:', error.message);
    throw new Error(error.message);
  }
  return data;
}

export async function fetchTenants(): Promise<Tenant[]> {
  console.log('[DB] Fetching tenants');
  const { data, error } = await supabase
    .from('tenants')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.log('[DB] Tenants fetch error:', error.message);
    throw new Error(error.message);
  }
  return data ?? [];
}

export async function fetchPendingTenantProfiles(): Promise<Profile[]> {
  console.log('[DB] Fetching pending tenant profiles');

  const { data: profiles, error: profilesError } = await supabase
    .from('profiles')
    .select('*')
    .eq('role', 'tenant')
    .order('created_at', { ascending: false });

  if (profilesError) {
    throw new Error(profilesError.message);
  }

  const { data: linkedTenants, error: linkedError } = await supabase
    .from('tenants')
    .select('user_id')
    .not('user_id', 'is', null);

  if (linkedError) {
    throw new Error(linkedError.message);
  }

  const linkedUserIds = new Set((linkedTenants ?? []).map(t => t.user_id).filter(Boolean));
  return (profiles ?? []).filter((p: Profile) => !linkedUserIds.has(p.id));
}

export async function fetchTenantByUserId(userId: string): Promise<Tenant | null> {
  console.log('[DB] Fetching tenant by user_id:', userId);
  const { data, error } = await supabase
    .from('tenants')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (error) {
    console.log('[DB] Tenant fetch error:', error.message);
    return null;
  }
  return data;
}

export async function fetchTenantByUnitId(unitId: string): Promise<Tenant | null> {
  console.log('[DB] Fetching tenant by unit_id:', unitId);
  const { data, error } = await supabase
    .from('tenants')
    .select('*')
    .eq('unit_id', unitId)
    .single();

  if (error) {
    console.log('[DB] Tenant by unit fetch error:', error.message);
    return null;
  }
  return data;
}

export async function createTenant(tenant: Omit<Tenant, 'id' | 'created_at' | 'user_id'>): Promise<Tenant> {
  console.log('[DB] Creating tenant:', tenant.email);

  const { data, error } = await supabase
    .from('tenants')
    .insert(tenant)
    .select('*')
    .single();

  if (error) {
    console.log('[DB] Tenant create error:', error.message);
    throw new Error(error.message);
  }

  const { error: occupyUnitError } = await supabase
    .from('units')
    .update({
      status: 'occupied',
      tenant_name: tenant.name,
    })
    .eq('id', tenant.unit_id);

  if (occupyUnitError) {
    throw new Error(occupyUnitError.message);
  }

  return data as Tenant;
}

export async function fetchMaintenanceRequests(): Promise<MaintenanceRequest[]> {
  console.log('[DB] Fetching maintenance requests');
  const { data, error } = await supabase
    .from('maintenance_requests')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.log('[DB] Maintenance requests fetch error:', error.message);
    throw new Error(error.message);
  }
  return data ?? [];
}

export async function fetchMaintenanceRequestsByTenant(tenantId: string): Promise<MaintenanceRequest[]> {
  console.log('[DB] Fetching maintenance requests for tenant:', tenantId);
  const { data, error } = await supabase
    .from('maintenance_requests')
    .select('*')
    .eq('tenant_id', tenantId)
    .order('created_at', { ascending: false });

  if (error) {
    console.log('[DB] Tenant maintenance fetch error:', error.message);
    throw new Error(error.message);
  }
  return data ?? [];
}

export async function createMaintenanceRequest(
  request: Omit<MaintenanceRequest, 'id' | 'created_at'>
): Promise<MaintenanceRequest> {
  console.log('[DB] Creating maintenance request:', request.title);
  const { data, error } = await supabase
    .from('maintenance_requests')
    .insert(request)
    .select()
    .single();

  if (error) {
    console.log('[DB] Maintenance create error:', error.message);
    throw new Error(error.message);
  }
  return data;
}

export async function fetchPaymentsByTenant(tenantId: string): Promise<PaymentRecord[]> {
  console.log('[DB] Fetching payments for tenant:', tenantId);
  const { data, error } = await supabase
    .from('payments')
    .select('*')
    .eq('tenant_id', tenantId)
    .order('date', { ascending: false });

  if (error) {
    console.log('[DB] Payments fetch error:', error.message);
    throw new Error(error.message);
  }
  return data ?? [];
}

export async function fetchAdminStats() {
  console.log('[DB] Fetching admin stats');
  const [unitsRes, tenantsRes, requestsRes] = await Promise.all([
    supabase.from('units').select('*'),
    supabase.from('tenants').select('id'),
    supabase.from('maintenance_requests').select('*').eq('status', 'pending'),
  ]);

  const units = unitsRes.data ?? [];
  const occupiedUnits = units.filter((u: Unit) => u.status === 'occupied');

  return {
    totalUnits: units.length,
    occupiedUnits: occupiedUnits.length,
    availableUnits: units.filter((u: Unit) => u.status === 'available').length,
    monthlyRevenue: occupiedUnits.reduce((sum: number, u: Unit) => sum + u.monthly_rent, 0),
    pendingMaintenance: requestsRes.data?.length ?? 0,
    totalTenants: tenantsRes.data?.length ?? 0,
  };
}

export async function assignTenantAccountToUnit(tenantId: string, unitId: string): Promise<Tenant> {
  console.log('[DB] Assigning tenant account to unit:', tenantId, unitId);

  const { data: tenant, error: tenantError } = await supabase
    .from('tenants')
    .select('id, name, email, unit_id')
    .eq('id', tenantId)
    .single();

  if (tenantError || !tenant) {
    throw new Error(tenantError?.message ?? 'Tenant not found');
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id')
    .eq('email', tenant.email)
    .eq('role', 'tenant')
    .maybeSingle();

  if (profileError) {
    throw new Error(profileError.message);
  }

  if (!profile?.id) {
    throw new Error('Tenant account not found. Ask this tenant to sign up first using the same email.');
  }

  const { data: updatedTenant, error: updateTenantError } = await supabase
    .from('tenants')
    .update({
      unit_id: unitId,
      user_id: profile.id,
    })
    .eq('id', tenantId)
    .select('*')
    .single();

  if (updateTenantError) {
    throw new Error(updateTenantError.message);
  }

  if (tenant.unit_id && tenant.unit_id !== unitId) {
    const { error: clearOldUnitError } = await supabase
      .from('units')
      .update({
        status: 'available',
        tenant_name: null,
      })
      .eq('id', tenant.unit_id);

    if (clearOldUnitError) {
      throw new Error(clearOldUnitError.message);
    }
  }

  const { error: occupyUnitError } = await supabase
    .from('units')
    .update({
      status: 'occupied',
      tenant_name: tenant.name,
    })
    .eq('id', unitId);

  if (occupyUnitError) {
    throw new Error(occupyUnitError.message);
  }

  return updatedTenant as Tenant;
}

export async function approveTenantSignup(
  profileId: string,
  unitId: string,
  input?: { phone?: string; moveInDate?: string }
): Promise<Tenant> {
  console.log('[DB] Approving tenant signup:', profileId, unitId);

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', profileId)
    .eq('role', 'tenant')
    .single();

  if (profileError || !profile) {
    throw new Error(profileError?.message ?? 'Tenant profile not found');
  }

  const { data: existingByUser } = await supabase
    .from('tenants')
    .select('id')
    .eq('user_id', profileId)
    .maybeSingle();

  if (existingByUser?.id) {
    throw new Error('This tenant is already approved.');
  }

  const { data: existingByEmail } = await supabase
    .from('tenants')
    .select('*')
    .eq('email', profile.email)
    .maybeSingle();

  const moveInDate = input?.moveInDate?.trim() || new Date().toISOString().split('T')[0];
  const phone = input?.phone?.trim() || existingByEmail?.phone || 'Not provided';
  const avatar = profile.avatar || existingByEmail?.avatar || `https://api.dicebear.com/9.x/adventurer/png?seed=${encodeURIComponent(profile.name)}`;

  let tenantId: string;
  let previousUnitId: string | null = null;

  if (existingByEmail?.id) {
    previousUnitId = existingByEmail.unit_id;
    const { data: updatedTenant, error: updateError } = await supabase
      .from('tenants')
      .update({
        name: profile.name,
        email: profile.email,
        user_id: profile.id,
        unit_id: unitId,
        phone,
        move_in_date: moveInDate,
        avatar,
      })
      .eq('id', existingByEmail.id)
      .select('*')
      .single();

    if (updateError || !updatedTenant) {
      throw new Error(updateError?.message ?? 'Could not update tenant');
    }

    tenantId = updatedTenant.id;
  } else {
    const { data: createdTenant, error: createError } = await supabase
      .from('tenants')
      .insert({
        name: profile.name,
        email: profile.email,
        phone,
        unit_id: unitId,
        move_in_date: moveInDate,
        avatar,
        user_id: profile.id,
      })
      .select('*')
      .single();

    if (createError || !createdTenant) {
      throw new Error(createError?.message ?? 'Could not create tenant');
    }

    tenantId = createdTenant.id;
  }

  if (previousUnitId && previousUnitId !== unitId) {
    const { error: clearOldUnitError } = await supabase
      .from('units')
      .update({
        status: 'available',
        tenant_name: null,
      })
      .eq('id', previousUnitId);

    if (clearOldUnitError) {
      throw new Error(clearOldUnitError.message);
    }
  }

  const { error: occupyUnitError } = await supabase
    .from('units')
    .update({
      status: 'occupied',
      tenant_name: profile.name,
    })
    .eq('id', unitId);

  if (occupyUnitError) {
    throw new Error(occupyUnitError.message);
  }

  const { data: tenant, error: tenantError } = await supabase
    .from('tenants')
    .select('*')
    .eq('id', tenantId)
    .single();

  if (tenantError || !tenant) {
    throw new Error(tenantError?.message ?? 'Could not load approved tenant');
  }

  return tenant as Tenant;
}

export async function unassignTenantAccount(tenantId: string): Promise<Tenant> {
  console.log('[DB] Unassigning tenant account:', tenantId);

  const { data: tenant, error: tenantError } = await supabase
    .from('tenants')
    .select('id, unit_id')
    .eq('id', tenantId)
    .single();

  if (tenantError || !tenant) {
    throw new Error(tenantError?.message ?? 'Tenant not found');
  }

  const { data: updatedTenant, error: updateTenantError } = await supabase
    .from('tenants')
    .update({
      user_id: null,
    })
    .eq('id', tenantId)
    .select('*')
    .single();

  if (updateTenantError) {
    throw new Error(updateTenantError.message);
  }

  const { error: releaseUnitError } = await supabase
    .from('units')
    .update({
      status: 'available',
      tenant_name: null,
    })
    .eq('id', tenant.unit_id);

  if (releaseUnitError) {
    throw new Error(releaseUnitError.message);
  }

  return updatedTenant as Tenant;
}
