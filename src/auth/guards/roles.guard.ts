import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Optional,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  ROLES_KEY,
  DEPARTMENTS_KEY,
  MIN_DESIGNATION_KEY,
  MODULE_KEY,
  SUPER_ADMIN_ONLY_KEY,
} from '../decorators/roles.decorator';
import {
  Department,
  Designation,
  DESIGNATION_HIERARCHY_WEIGHT,
  EXECUTIVE_ROLES,
  Role,
} from '../constants/rbac.constants';
import {
  ErpModuleKey,
  getDefaultAllowedModulesForRole,
} from '../constants/role-permissions.constants';
import { RolesService } from '../../roles/roles.service';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Optional() private readonly rolesService?: RolesService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const superAdminOnly = this.reflector.getAllAndOverride<boolean>(SUPER_ADMIN_ONLY_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const requiredModules = this.reflector.getAllAndOverride<ErpModuleKey[]>(MODULE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const requiredDepartments = this.reflector.getAllAndOverride<Department[]>(
      DEPARTMENTS_KEY,
      [context.getHandler(), context.getClass()],
    );

    const minDesignation = this.reflector.getAllAndOverride<Designation>(
      MIN_DESIGNATION_KEY,
      [context.getHandler(), context.getClass()],
    );

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    // Strict Multi-Tenancy Enforcement:
    // Every authenticated user MUST be bound to a specific companyId tenant.
    if (!user) {
      throw new ForbiddenException('Access denied: Authenticated user context is missing.');
    }

    if (!user.companyId) {
      throw new ForbiddenException(
        'Access denied: User is not linked to any registered company organization.',
      );
    }

    // Cross-Tenant Access Prevention:
    // If the request carries any companyId parameter (in route params, query string, or body),
    // it MUST match the authenticated user's companyId.
    const targetCompanyId =
      request.params?.companyId ||
      request.query?.companyId ||
      request.body?.companyId;

    if (targetCompanyId && targetCompanyId !== user.companyId) {
      throw new ForbiddenException(
        `Cross-tenant access strictly forbidden: You belong to company "${user.companyId}" and cannot access or manipulate resources of company "${targetCompanyId}".`,
      );
    }

    const userRole = user.role as Role;
    const userDepartment = user.department as Department;
    const userDesignation = user.designation as Designation;

    // Strict SUPER_ADMIN-only gate (rejects EXECUTIVE, CEO, MD, OWNER, etc.)
    if (superAdminOnly && userRole !== Role.SUPER_ADMIN) {
      throw new ForbiddenException(
        `Access denied: Only SUPER_ADMIN can perform this action. Your role is "${userRole}".`,
      );
    }

    // SUPER_ADMIN always holds full tenant authority strictly within their own companyId
    if (userRole === Role.SUPER_ADMIN) {
      return true;
    }

    // Dynamic RolePermission Module Enforcement (company-scoped matrix configured by SUPER_ADMIN)
    let hasExplicitModulePermission = false;
    if (requiredModules && requiredModules.length > 0) {
      const resolved = this.rolesService
        ? await this.rolesService.getEffectiveAllowedModules(
            user.companyId,
            String(userRole),
            String(userDepartment || ''),
          )
        : {
            allowedModules: getDefaultAllowedModulesForRole(
              String(userRole),
              String(userDepartment || ''),
            ),
            hasCustomRule: false,
          };

      const hasAnyModule = requiredModules.some((m) => resolved.allowedModules.includes(m));
      if (!hasAnyModule) {
        throw new ForbiddenException(
          `Access denied: Role "${userRole}" does not have permission to access module "${requiredModules.join(', ')}".`,
        );
      }

      hasExplicitModulePermission = resolved.hasCustomRule;
    }

    // If no RBAC constraints are placed on the route, allow access within tenant
    if (
      (!requiredRoles || requiredRoles.length === 0) &&
      (!requiredDepartments || requiredDepartments.length === 0) &&
      !minDesignation
    ) {
      return true;
    }

    // Top-level Executive leadership (CEO, MD, OWNER, EXECUTIVE) retains access to modules permitted by RolePermission
    if (EXECUTIVE_ROLES.includes(userRole)) {
      return true;
    }

    // If SUPER_ADMIN explicitly configured permissions granting this module to the user's role,
    // honor the company's dynamic RolePermission matrix (still respecting @MinManagementLevel if set)
    if (!hasExplicitModulePermission) {
      // Check explicit @Roles(...) constraint
      if (requiredRoles && requiredRoles.length > 0) {
        if (!requiredRoles.includes(userRole)) {
          throw new ForbiddenException(
            `Access denied: Role "${userRole}" lacks permission. Required role(s): ${requiredRoles.join(', ')}.`,
          );
        }
      }

      // Check @Departments(...) constraint
      if (requiredDepartments && requiredDepartments.length > 0) {
        if (!requiredDepartments.includes(userDepartment)) {
          throw new ForbiddenException(
            `Access denied: Restricted to department(s) [${requiredDepartments.join(', ')}].`,
          );
        }
      }
    }

    // Check @MinManagementLevel(...) hierarchical constraint
    if (minDesignation) {
      const userWeight = DESIGNATION_HIERARCHY_WEIGHT[userDesignation] ?? 0;
      const requiredWeight = DESIGNATION_HIERARCHY_WEIGHT[minDesignation] ?? 100;

      if (userWeight < requiredWeight) {
        throw new ForbiddenException(
          `Access denied: Requires ${minDesignation} level or higher within the department hierarchy.`,
        );
      }
    }

    return true;
  }
}
