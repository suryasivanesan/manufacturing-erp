import { ALL_SPECIALIZED_ROLES_METADATA } from './rbac.constants';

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

export interface ErpModuleDefinition {
  key: ErpModuleKey;
  label: string;
  route: string;
  section: 'Core Administration' | 'Department Operations';
  description: string;
}

export const MODULE_DEFINITIONS: ErpModuleDefinition[] = [
  {
    key: 'dashboard',
    label: 'Plant Dashboard',
    route: '/dashboard',
    section: 'Core Administration',
    description: 'Plant overview KPIs and tenant summary',
  },
  {
    key: 'users',
    label: 'Workforce & Roles',
    route: '/dashboard/users',
    section: 'Core Administration',
    description: 'Employee directory, onboarding, and role assignment',
  },
  {
    key: 'roles',
    label: 'Specialized Operations',
    route: '/dashboard/roles',
    section: 'Core Administration',
    description: 'Sector-specific shop floor & manufacturing workflows',
  },
  {
    key: 'super-admin',
    label: 'Super Admin Portal',
    route: '/dashboard/super-admin',
    section: 'Core Administration',
    description: 'Rate governance, pricing, approvals, and enterprise controls',
  },
  {
    key: 'executive',
    label: 'Executive Portal',
    route: '/dashboard/executive',
    section: 'Core Administration',
    description: 'Executive KPIs and draft approval proposals',
  },
  {
    key: 'quality',
    label: 'Quality Department',
    route: '/dashboard/quality',
    section: 'Department Operations',
    description: 'QA/QC lot checks, inspection reports, and lab records',
  },
  {
    key: 'inventory',
    label: 'Inventory Department',
    route: '/dashboard/inventory',
    section: 'Department Operations',
    description: 'Warehouse storage, transfers, and stock thresholds',
  },
  {
    key: 'finance',
    label: 'Finance Department',
    route: '/dashboard/finance',
    section: 'Department Operations',
    description: 'P&L statements, cash/bank ledgers, payroll release, and tax records',
  },
  {
    key: 'hr',
    label: 'HR Department',
    route: '/dashboard/hr',
    section: 'Department Operations',
    description: 'Recruitment, attendance, compliance, safety, and employee relations',
  },
  {
    key: 'procurement',
    label: 'Procurement Dept',
    route: '/dashboard/procurement',
    section: 'Department Operations',
    description: 'Sourcing, purchase orders, material inward, and rate requests',
  },
  {
    key: 'sales',
    label: 'Sales Department',
    route: '/dashboard/sales',
    section: 'Department Operations',
    description: 'Leads, quotations, sales orders, dispatch, and billing',
  },
  {
    key: 'logistics',
    label: 'Logistics Department',
    route: '/dashboard/logistics',
    section: 'Department Operations',
    description: 'Inbound/outbound fleet dispatch, freight audit, and statutory docs',
  },
  {
    key: 'gate-security',
    label: 'Gate Security',
    route: '/dashboard/gate-security',
    section: 'Department Operations',
    description: 'Vehicle entries, visitor logs, gate material checks, and patrols',
  },
];

export const ALL_MODULE_KEYS: ErpModuleKey[] = MODULE_DEFINITIONS.map((m) => m.key);
export const VALID_MODULE_KEY_SET = new Set<string>(ALL_MODULE_KEYS);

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

export const STANDARD_SUB_ROLES: string[] = [
  'QUALITY_MANAGER',
  'QUALITY_ASSISTANT_MANAGER',
  'QUALITY_ASSOCIATE_MANAGER',
  'INVENTORY_MANAGER',
  'INVENTORY_ASSISTANT_MANAGER',
  'INVENTORY_ASSOCIATE_MANAGER',
  'FINANCE_MANAGER',
  'FINANCE_ASSISTANT_MANAGER',
  'FINANCE_ASSOCIATE_MANAGER',
  'HR_MANAGER',
  'HR_ASSISTANT_MANAGER',
  'HR_ASSOCIATE_MANAGER',
  'PROCUREMENT_MANAGER',
  'PROCUREMENT_ASSISTANT_MANAGER',
  'PROCUREMENT_ASSOCIATE_MANAGER',
  'PURCHASING_SOURCING_MANAGER',
  'PURCHASING_SOURCING_ASSISTANT_MANAGER',
  'PURCHASING_SOURCING_ASSOCIATE_MANAGER',
  'SALES_MANAGER',
  'SALES_ASSISTANT_MANAGER',
  'SALES_ASSOCIATE_MANAGER',
  'LOGISTICS_MANAGER',
  'LOGISTICS_ASSISTANT_MANAGER',
  'LOGISTICS_ASSOCIATE_MANAGER',
  'GATE_SECURITY_MANAGER',
  'GATE_SECURITY_ASSISTANT_MANAGER',
  'GATE_SECURITY_ASSOCIATE_MANAGER',
  'SECURITY_MANAGER',
  'SECURITY_ASSISTANT_MANAGER',
  'SECURITY_ASSOCIATE_MANAGER',
  'PRODUCTION_MANAGER',
  'PRODUCTION_ASSISTANT_MANAGER',
  'PRODUCTION_ASSOCIATE_MANAGER',
  'PACKING_MANAGER',
  'PACKING_ASSISTANT_MANAGER',
  'PACKING_ASSOCIATE_MANAGER',
  'MACHINE_MAINTENANCE_MANAGER',
  'MACHINE_MAINTENANCE_ASSISTANT_MANAGER',
  'MACHINE_MAINTENANCE_ASSOCIATE_MANAGER',
];

const BASE_ROLE_DEFAULTS: Record<string, ErpModuleKey[]> = {
  SUPER_ADMIN: [...ALL_MODULE_KEYS],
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

const SPECIALIZED_ROLE_SET = new Set<string>(
  ALL_SPECIALIZED_ROLES_METADATA.map((r) => String(r.role).toUpperCase()),
);

export function getBaseRoleGroup(role: string): string | null {
  const upper = String(role || '').trim().toUpperCase();
  if (!upper) return null;

  if (['SUPER_ADMIN', 'CEO', 'MD', 'OWNER', 'EXECUTIVE'].includes(upper)) {
    return upper;
  }
  if (upper.startsWith('QUALITY')) return 'QUALITY';
  if (upper.startsWith('INVENTORY')) return 'INVENTORY';
  if (upper.startsWith('FINANCE')) return 'FINANCE';
  if (upper === 'HR' || upper.startsWith('HR_')) return 'HR';
  if (upper.startsWith('PROCUREMENT') || upper.startsWith('PURCHASING_SOURCING')) {
    return 'PROCUREMENT';
  }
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

export function getDefaultAllowedModulesForRole(
  role: string,
  department?: string,
): ErpModuleKey[] {
  const upperRole = String(role || '').trim().toUpperCase();
  if (BASE_ROLE_DEFAULTS[upperRole]) {
    return [...BASE_ROLE_DEFAULTS[upperRole]];
  }

  const baseGroup = getBaseRoleGroup(upperRole);
  if (baseGroup && BASE_ROLE_DEFAULTS[baseGroup]) {
    return [...BASE_ROLE_DEFAULTS[baseGroup]];
  }

  if (SPECIALIZED_ROLE_SET.has(upperRole)) {
    return ['dashboard', 'roles'];
  }

  if (department) {
    const upperDept = String(department).trim().toUpperCase();
    const deptGroup = getBaseRoleGroup(upperDept);
    if (deptGroup && BASE_ROLE_DEFAULTS[deptGroup]) {
      return [...BASE_ROLE_DEFAULTS[deptGroup]];
    }
  }

  return ['dashboard'];
}

export function sanitizeModuleKeys(modules: string[]): ErpModuleKey[] {
  const unique = new Set<ErpModuleKey>();
  for (const m of modules || []) {
    const key = String(m || '').trim() as ErpModuleKey;
    if (VALID_MODULE_KEY_SET.has(key)) {
      unique.add(key);
    }
  }
  return Array.from(unique);
}
