import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  ALL_SPECIALIZED_ROLES_METADATA,
  getSpecializedRolesForSubCategory,
  Role,
} from '../auth/constants/rbac.constants';
import {
  ALL_MODULE_KEYS,
  CORE_MODULE_DEFINITIONS,
  ErpModuleKey,
  getBaseRoleGroup,
  getDefaultAllowedModulesForRole,
  MODULE_DEFINITIONS,
  normalizeSavedModulesForRole,
  resolveSpecializedSector,
  sanitizeModuleKeys,
  SPECIALIZED_OPS_DEFINITIONS,
  STANDARD_BASE_ROLES,
  STANDARD_SUB_ROLES,
} from '../auth/constants/role-permissions.constants';

export interface RolePermissionActor {
  id?: string;
  email?: string;
  role: string;
  department?: string;
  companyId?: string | null;
  company?: {
    id?: string;
    subCategory?: string;
  } | null;
}

@Injectable()
export class RolesService {
  private readonly logger = new Logger(RolesService.name);
  private readonly inMemoryPermissions = new Map<string, Record<string, ErpModuleKey[]>>();

  constructor(private readonly prisma: PrismaService) {}

  private errMsg(err: unknown): string {
    return err instanceof Error ? err.message : String(err);
  }

  private async loadCompanySavedMap(companyId: string): Promise<Record<string, ErpModuleKey[]>> {
    const map: Record<string, ErpModuleKey[]> = {
      ...(this.inMemoryPermissions.get(companyId) || {}),
    };

    try {
      const rpModel = (this.prisma as any).rolePermission;
      if (rpModel) {
        const rows = await rpModel.findMany({
          where: { companyId },
        });
        for (const row of rows || []) {
          const roleKey = String(row.role || '').trim().toUpperCase();
          if (roleKey && Array.isArray(row.allowedModules)) {
            map[roleKey] = normalizeSavedModulesForRole(roleKey, row.allowedModules);
          }
        }
      }
    } catch (err: unknown) {
      this.logger.warn(`Prisma rolePermission load fallback for ${companyId}: ${this.errMsg(err)}`);
    }

    return map;
  }

  /**
   * Resolve effective module keys for a user within their companyId.
   */
  async getEffectiveAllowedModules(
    companyId: string | null | undefined,
    role: string,
    department?: string,
  ): Promise<{ allowedModules: ErpModuleKey[]; hasCustomRule: boolean }> {
    const upperRole = String(role || '').trim().toUpperCase();

    if (upperRole === Role.SUPER_ADMIN) {
      return {
        allowedModules: [...ALL_MODULE_KEYS],
        hasCustomRule: false,
      };
    }

    if (!companyId) {
      return {
        allowedModules: getDefaultAllowedModulesForRole(upperRole, department),
        hasCustomRule: false,
      };
    }

    const savedMap = await this.loadCompanySavedMap(companyId);

    // 1. Exact role override
    if (savedMap[upperRole]) {
      return {
        allowedModules: [...savedMap[upperRole]],
        hasCustomRule: true,
      };
    }

    // 2. Base role group override (e.g. QUALITY -> QUALITY_MANAGER)
    const baseGroup = getBaseRoleGroup(upperRole);
    if (baseGroup && savedMap[baseGroup]) {
      return {
        allowedModules: [...savedMap[baseGroup]],
        hasCustomRule: true,
      };
    }

    // 3. Default role-to-module mapping
    return {
      allowedModules: getDefaultAllowedModulesForRole(upperRole, department),
      hasCustomRule: false,
    };
  }

  /**
   * Return current user's effective allowedModules.
   * Only SUPER_ADMIN receives the full editable company permission matrix.
   */
  async getCompanyRolePermissions(user: RolePermissionActor) {
    if (!user?.companyId) {
      throw new ForbiddenException('Company association is required to access role permissions.');
    }

    const companyId = user.companyId;
    const upperRole = String(user.role || '').trim().toUpperCase();
    const isSuperAdmin = upperRole === Role.SUPER_ADMIN;

    const { allowedModules } = await this.getEffectiveAllowedModules(
      companyId,
      upperRole,
      user.department,
    );

    if (!isSuperAdmin) {
      return {
        companyId,
        currentUserRole: upperRole,
        isSuperAdmin: false,
        allowedModules,
        modules: MODULE_DEFINITIONS,
        permissions: {},
      };
    }

    // SUPER_ADMIN receives complete role-to-module matrix strictly scoped to this companyId
    const savedMap = await this.loadCompanySavedMap(companyId);

    let subCategory = user.company?.subCategory;
    let companyUserRoles: string[] = [];

    try {
      const company = await this.prisma.company.findUnique({
        where: { id: companyId },
        select: { subCategory: true },
      });
      if (company?.subCategory) {
        subCategory = company.subCategory;
      }

      const distinctUsers = await this.prisma.user.findMany({
        where: { companyId },
        select: { role: true },
      });
      companyUserRoles = distinctUsers.map((u) => String(u.role || '').trim().toUpperCase()).filter(Boolean);
    } catch (err: unknown) {
      this.logger.warn(`Could not load company roles for matrix: ${this.errMsg(err)}`);
    }

    const specializedMeta = getSpecializedRolesForSubCategory(subCategory);
    const specializedRoles =
      specializedMeta.length > 0
        ? specializedMeta.map((s) => String(s.role).toUpperCase())
        : ALL_SPECIALIZED_ROLES_METADATA.map((s) => String(s.role).toUpperCase());
    const sectorKey = resolveSpecializedSector(subCategory);

    const allRoleKeys = Array.from(
      new Set<string>([
        ...STANDARD_BASE_ROLES,
        ...STANDARD_SUB_ROLES,
        ...specializedRoles,
        ...companyUserRoles,
        ...Object.keys(savedMap),
      ]),
    ).filter((r) => r !== 'EXECUTIVE');

    const permissions: Record<string, ErpModuleKey[]> = {};
    for (const rk of allRoleKeys) {
      if (rk === Role.SUPER_ADMIN) {
        permissions[rk] = [...ALL_MODULE_KEYS];
      } else if (savedMap[rk]) {
        permissions[rk] = [...savedMap[rk]];
      } else {
        const base = getBaseRoleGroup(rk);
        if (base && savedMap[base]) {
          permissions[rk] = [...savedMap[base]];
        } else {
          permissions[rk] = getDefaultAllowedModulesForRole(rk);
        }
      }
    }

    return {
      companyId,
      companySubCategory: subCategory || null,
      sectorKey,
      currentUserRole: upperRole,
      isSuperAdmin: true,
      allowedModules,
      modules: MODULE_DEFINITIONS,
      coreModules: CORE_MODULE_DEFINITIONS,
      specializedOpsModules: SPECIALIZED_OPS_DEFINITIONS,
      permissions,
      baseRoles: STANDARD_BASE_ROLES,
      subRoles: STANDARD_SUB_ROLES,
      specializedRoles,
      customizedRoles: Object.keys(savedMap),
    };
  }

  /**
   * Update allowedModules for a single role within the SUPER_ADMIN's companyId.
   * Rejects non-SUPER_ADMIN callers with 403 Forbidden.
   */
  async updateRolePermissions(
    actor: RolePermissionActor,
    targetRole: string,
    allowedModulesInput: string[],
  ) {
    if (!actor?.companyId) {
      throw new ForbiddenException('Company association is required.');
    }

    const actorRole = String(actor.role || '').trim().toUpperCase();
    if (actorRole !== Role.SUPER_ADMIN) {
      throw new ForbiddenException(
        'Access denied: Only SUPER_ADMIN can configure or modify role visibility permissions.',
      );
    }

    const normalizedRole = String(targetRole || '').trim().toUpperCase();
    if (!normalizedRole) {
      throw new BadRequestException('Target role identifier is required.');
    }

    if (!Array.isArray(allowedModulesInput)) {
      throw new BadRequestException('allowedModules must be an array of valid module keys.');
    }

    const sanitized = sanitizeModuleKeys(allowedModulesInput);
    const companyId = actor.companyId;

    // SUPER_ADMIN always keeps full visibility so they cannot lock themselves out
    const finalModules: ErpModuleKey[] =
      normalizedRole === Role.SUPER_ADMIN ? [...ALL_MODULE_KEYS] : sanitized;

    // Persist to in-memory tenant cache
    const currentMem = this.inMemoryPermissions.get(companyId) || {};
    currentMem[normalizedRole] = finalModules;
    this.inMemoryPermissions.set(companyId, currentMem);

    // Persist to Prisma PostgreSQL RolePermission table
    try {
      const rpModel = (this.prisma as any).rolePermission;
      if (rpModel) {
        await rpModel.upsert({
          where: {
            companyId_role: {
              companyId,
              role: normalizedRole,
            },
          },
          update: {
            allowedModules: finalModules,
            updatedBy: actor.id || actor.email || 'SUPER_ADMIN',
          },
          create: {
            companyId,
            role: normalizedRole,
            allowedModules: finalModules,
            updatedBy: actor.id || actor.email || 'SUPER_ADMIN',
          },
        });
      }

      if ((this.prisma as any).auditLog) {
        await (this.prisma as any).auditLog.create({
          data: {
            action: 'ROLE_PERMISSIONS_UPDATED',
            module: 'RBAC',
            details: `SUPER_ADMIN ${actor.email || actor.id} set modules for role ${normalizedRole} -> [${finalModules.join(', ')}]`,
            movementType: 'RBAC_CHANGE',
            performedByRole: Role.SUPER_ADMIN,
            userId: actor.id || null,
            companyId,
          },
        });
      }
    } catch (err: unknown) {
      this.logger.warn(`Prisma rolePermission upsert fallback for ${companyId}/${normalizedRole}: ${this.errMsg(err)}`);
    }

    this.logger.log(
      `Company ${companyId}: SUPER_ADMIN updated RolePermission for ${normalizedRole} -> [${finalModules.join(', ')}]`,
    );

    return {
      success: true,
      companyId,
      role: normalizedRole,
      allowedModules: finalModules,
      message: `Updated module access permissions for ${normalizedRole}.`,
    };
  }

  /**
   * Bulk update or single update via PATCH /roles/permissions
   */
  async bulkUpdateRolePermissions(
    actor: RolePermissionActor,
    payload: {
      role?: string;
      allowedModules?: string[];
      updates?: Array<{ role: string; allowedModules: string[] }>;
    },
  ) {
    const actorRole = String(actor?.role || '').trim().toUpperCase();
    if (actorRole !== Role.SUPER_ADMIN) {
      throw new ForbiddenException(
        'Access denied: Only SUPER_ADMIN can configure or modify role visibility permissions.',
      );
    }

    const items: Array<{ role: string; allowedModules: string[] }> = [];
    if (Array.isArray(payload?.updates)) {
      items.push(...payload.updates);
    } else if (payload?.role && Array.isArray(payload?.allowedModules)) {
      items.push({ role: payload.role, allowedModules: payload.allowedModules });
    } else {
      throw new BadRequestException(
        'Provide either { role, allowedModules } or { updates: [{ role, allowedModules }] }.',
      );
    }

    const results = [];
    for (const item of items) {
      results.push(await this.updateRolePermissions(actor, item.role, item.allowedModules));
    }

    return {
      success: true,
      companyId: actor.companyId,
      updatedCount: results.length,
      results,
    };
  }
}
