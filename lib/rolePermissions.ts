export type ErpModuleKey =
  | 'dashboard'
  | 'users'
  | 'roles'
  | 'super-admin'
  | 'executive'
  | 'quality'
  | 'inventory'
  | 'finance'
  | 'hr'
  | 'procurement'
  | 'sales'
  | 'logistics'
  | 'gate-security';

export interface ErpModuleMeta {
  key: ErpModuleKey;
  label: string;
  shortLabel: string;
  route: string;
  section: 'Core Administration' | 'Department Operations';
  description: string;
}

export const ERP_MODULES: ErpModuleMeta[] = [
  {
    key: 'dashboard',
    label: 'Plant Dashboard',
    shortLabel: 'Dashboard',
    route: '/dashboard',
    section: 'Core Administration',
    description: 'Plant overview KPIs and tenant summary',
  },
  {
    key: 'users',
    label: 'Workforce & Roles',
    shortLabel: 'Workforce',
    route: '/dashboard/users',
    section: 'Core Administration',
    description: 'Employee directory, onboarding, and role assignment',
  },
  {
    key: 'roles',
    label: 'Specialized Operations',
    shortLabel: 'Ops Hub',
    route: '/dashboard/roles',
    section: 'Core Administration',
    description: 'Sector-specific shop floor & manufacturing workflows',
  },
  {
    key: 'super-admin',
    label: 'Super Admin Portal',
    shortLabel: 'Super Admin',
    route: '/dashboard/super-admin',
    section: 'Core Administration',
    description: 'Rate governance, pricing, approvals, and enterprise controls',
  },
  {
    key: 'executive',
    label: 'Executive Portal',
    shortLabel: 'Executive',
    route: '/dashboard/executive',
    section: 'Core Administration',
    description: 'Executive KPIs and draft approval proposals',
  },
  {
    key: 'quality',
    label: 'Quality Department',
    shortLabel: 'Quality',
    route: '/dashboard/quality',
    section: 'Department Operations',
    description: 'QA/QC lot checks, inspection reports, and lab records',
  },
  {
    key: 'inventory',
    label: 'Inventory Department',
    shortLabel: 'Inventory',
    route: '/dashboard/inventory',
    section: 'Department Operations',
    description: 'Warehouse storage, transfers, and stock thresholds',
  },
  {
    key: 'finance',
    label: 'Finance Department',
    shortLabel: 'Finance',
    route: '/dashboard/finance',
    section: 'Department Operations',
    description: 'P&L statements, cash/bank ledgers, payroll release, and tax records',
  },
  {
    key: 'hr',
    label: 'HR Department',
    shortLabel: 'HR',
    route: '/dashboard/hr',
    section: 'Department Operations',
    description: 'Recruitment, attendance, compliance, safety, and employee relations',
  },
  {
    key: 'procurement',
    label: 'Procurement Dept',
    shortLabel: 'Procurement',
    route: '/dashboard/procurement',
    section: 'Department Operations',
    description: 'Sourcing, purchase orders, material inward, and rate requests',
  },
  {
    key: 'sales',
    label: 'Sales Department',
    shortLabel: 'Sales',
    route: '/dashboard/sales',
    section: 'Department Operations',
    description: 'Leads, quotations, sales orders, dispatch, and billing',
  },
  {
    key: 'logistics',
    label: 'Logistics Department',
    shortLabel: 'Logistics',
    route: '/dashboard/logistics',
    section: 'Department Operations',
    description: 'Inbound/outbound fleet dispatch, freight audit, and statutory docs',
  },
  {
    key: 'gate-security',
    label: 'Gate Security',
    shortLabel: 'Security',
    route: '/dashboard/gate-security',
    section: 'Department Operations',
    description: 'Vehicle entries, visitor logs, gate material checks, and patrols',
  },
];

export const ALL_ERP_MODULE_KEYS: ErpModuleKey[] = ERP_MODULES.map((m) => m.key);

export const STANDARD_BASE_ROLES: string[] = [
  'SUPER_ADMIN',
  'EXECUTIVE',
  'CEO',
  'MD',
  'OWNER',
  'QUALITY',
  'INVENTORY',
  'FINANCE',
  'HR',
  'PROCUREMENT',
  'SALES',
  'LOGISTICS',
  'GATE_SECURITY',
  'PRODUCTION',
  'PACKING',
  'SECURITY',
  'MACHINE_MAINTENANCE',
];

const DEFAULT_ROLE_MAP: Record<string, ErpModuleKey[]> = {
  SUPER_ADMIN: [...ALL_ERP_MODULE_KEYS],
  CEO: [
    'dashboard',
    'executive',
    'users',
    'roles',
    'quality',
    'inventory',
    'finance',
    'hr',
    'procurement',
    'sales',
    'logistics',
    'gate-security',
  ],
  MD: [
    'dashboard',
    'executive',
    'users',
    'roles',
    'quality',
    'inventory',
    'finance',
    'hr',
    'procurement',
    'sales',
    'logistics',
    'gate-security',
  ],
  OWNER: [
    'dashboard',
    'executive',
    'users',
    'roles',
    'quality',
    'inventory',
    'finance',
    'hr',
    'procurement',
    'sales',
    'logistics',
    'gate-security',
  ],
  EXECUTIVE: [
    'dashboard',
    'executive',
    'users',
    'roles',
    'quality',
    'inventory',
    'finance',
    'hr',
    'procurement',
    'sales',
    'logistics',
    'gate-security',
  ],
  QUALITY: ['dashboard', 'quality'],
  INVENTORY: ['dashboard', 'inventory'],
  FINANCE: ['dashboard', 'finance'],
  HR: ['dashboard', 'hr', 'users'],
  PROCUREMENT: ['dashboard', 'procurement'],
  PURCHASING_SOURCING: ['dashboard', 'procurement'],
  SALES: ['dashboard', 'sales'],
  LOGISTICS: ['dashboard', 'logistics'],
  GATE_SECURITY: ['dashboard', 'gate-security'],
  SECURITY: ['dashboard', 'gate-security'],
  PRODUCTION: ['dashboard', 'roles'],
  PACKING: ['dashboard', 'roles'],
  MACHINE_MAINTENANCE: ['dashboard', 'roles'],
};

export function getBaseRoleGroupClient(role?: string | null): string | null {
  const upper = String(role || '').trim().toUpperCase();
  if (!upper) return null;

  if (['SUPER_ADMIN', 'CEO', 'MD', 'OWNER', 'EXECUTIVE'].includes(upper)) return upper;
  if (upper.startsWith('QUALITY')) return 'QUALITY';
  if (upper.startsWith('INVENTORY')) return 'INVENTORY';
  if (upper.startsWith('FINANCE')) return 'FINANCE';
  if (upper === 'HR' || upper.startsWith('HR_')) return 'HR';
  if (upper.startsWith('PROCUREMENT') || upper.startsWith('PURCHASING_SOURCING')) return 'PROCUREMENT';
  if (upper.startsWith('SALES')) return 'SALES';
  if (upper.startsWith('LOGISTICS')) return 'LOGISTICS';
  if (upper.startsWith('GATE_SECURITY') || upper === 'SECURITY' || upper.startsWith('SECURITY_')) {
    return 'GATE_SECURITY';
  }
  if (
    upper.startsWith('PRODUCTION') ||
    upper.startsWith('PACKING') ||
    upper.startsWith('MACHINE_MAINTENANCE')
  ) {
    return 'PRODUCTION';
  }
  return null;
}

export function getDefaultAllowedModulesClient(
  role?: string | null,
  department?: string | null,
): ErpModuleKey[] {
  const upper = String(role || '').trim().toUpperCase();
  if (DEFAULT_ROLE_MAP[upper]) {
    return [...DEFAULT_ROLE_MAP[upper]];
  }
  const base = getBaseRoleGroupClient(upper);
  if (base && DEFAULT_ROLE_MAP[base]) {
    return [...DEFAULT_ROLE_MAP[base]];
  }
  if (department) {
    const upperDept = String(department).trim().toUpperCase();
    const deptBase = getBaseRoleGroupClient(upperDept);
    if (deptBase && DEFAULT_ROLE_MAP[deptBase]) {
      return [...DEFAULT_ROLE_MAP[deptBase]];
    }
  }
  return ['dashboard', 'roles'];
}

export function getRouteModuleKey(pathname: string): ErpModuleKey | null {
  if (!pathname) return null;
  if (pathname === '/dashboard') return 'dashboard';
  if (pathname.startsWith('/dashboard/users')) return 'users';
  if (pathname.startsWith('/dashboard/roles')) return 'roles';
  if (pathname.startsWith('/dashboard/super-admin')) return 'super-admin';
  if (pathname.startsWith('/dashboard/executive')) return 'executive';
  if (pathname.startsWith('/dashboard/quality')) return 'quality';
  if (pathname.startsWith('/dashboard/inventory')) return 'inventory';
  if (pathname.startsWith('/dashboard/finance')) return 'finance';
  if (pathname.startsWith('/dashboard/hr')) return 'hr';
  if (pathname.startsWith('/dashboard/procurement')) return 'procurement';
  if (pathname.startsWith('/dashboard/sales')) return 'sales';
  if (pathname.startsWith('/dashboard/logistics')) return 'logistics';
  if (pathname.startsWith('/dashboard/gate-security')) return 'gate-security';
  return null;
}
