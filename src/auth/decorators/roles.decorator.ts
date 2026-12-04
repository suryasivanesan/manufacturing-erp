import { SetMetadata } from '@nestjs/common';
import { Department, Designation, Role } from '../constants/rbac.constants';
import { ErpModuleKey } from '../constants/role-permissions.constants';

export const ROLES_KEY = 'rbac_roles';
export const DEPARTMENTS_KEY = 'rbac_departments';
export const MIN_DESIGNATION_KEY = 'rbac_min_designation';
export const MODULE_KEY = 'rbac_module_key';
export const SUPER_ADMIN_ONLY_KEY = 'rbac_super_admin_only';

/**
 * Restrict endpoint access to specific Role enum values.
 * Executive roles (CEO, MD, OWNER, EXECUTIVE) are governed by company RolePermission rules when @ModuleKey is active.
 */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

/**
 * Bind controller or handler to one or more canonical ERP Module Keys enforced against company RolePermissions.
 */
export const ModuleKey = (...moduleKeys: ErpModuleKey[]) =>
  SetMetadata(MODULE_KEY, moduleKeys);

/**
 * Strictly restrict endpoint access to Role.SUPER_ADMIN only (rejects EXECUTIVE, CEO, MD, OWNER, etc.).
 */
export const SuperAdminOnly = () => SetMetadata(SUPER_ADMIN_ONLY_KEY, true);

/**
 * Restrict endpoint access to specific Manufacturing Departments.
 */
export const Departments = (...departments: Department[]) =>
  SetMetadata(DEPARTMENTS_KEY, departments);

/**
 * Restrict endpoint access to a minimum management hierarchy level
 * (e.g., Designation.MANAGER includes MANAGER, CEO, MD, OWNER).
 */
export const MinManagementLevel = (designation: Designation) =>
  SetMetadata(MIN_DESIGNATION_KEY, designation);
