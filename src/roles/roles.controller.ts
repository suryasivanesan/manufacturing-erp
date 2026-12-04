import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Put,
  Request,
  UseGuards,
} from '@nestjs/common';
import { RolesService } from './roles.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { SuperAdminOnly } from '../auth/decorators/roles.decorator';
import { Role } from '../auth/constants/rbac.constants';

@Controller('roles')
@UseGuards(JwtAuthGuard, RolesGuard)
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  /**
   * Retrieve effective allowed modules for the logged-in user's role & companyId.
   * Only SUPER_ADMIN receives the full company role-permissions matrix.
   * GET /roles/permissions
   */
  @Get('permissions')
  async getPermissions(@Request() req: any) {
    return this.rolesService.getCompanyRolePermissions(req.user);
  }

  /**
   * Update module visibility & permissions for a specific role within companyId.
   * Strictly restricted to SUPER_ADMIN; non-SUPER_ADMIN rejected with 403 Forbidden.
   * PUT /roles/permissions/:role
   */
  @Put('permissions/:role')
  @SuperAdminOnly()
  async updateRolePermissionsPut(
    @Request() req: any,
    @Param('role') role: string,
    @Body() body: { allowedModules?: string[]; permissions?: string[] },
  ) {
    if (String(req?.user?.role || '').toUpperCase() !== Role.SUPER_ADMIN) {
      throw new ForbiddenException('Only SUPER_ADMIN can edit role permissions.');
    }
    const allowedModules = body?.allowedModules ?? body?.permissions ?? [];
    return this.rolesService.updateRolePermissions(req.user, role, allowedModules);
  }

  /**
   * PATCH /roles/permissions/:role
   */
  @Patch('permissions/:role')
  @SuperAdminOnly()
  async updateRolePermissionsPatch(
    @Request() req: any,
    @Param('role') role: string,
    @Body() body: { allowedModules?: string[]; permissions?: string[] },
  ) {
    if (String(req?.user?.role || '').toUpperCase() !== Role.SUPER_ADMIN) {
      throw new ForbiddenException('Only SUPER_ADMIN can edit role permissions.');
    }
    const allowedModules = body?.allowedModules ?? body?.permissions ?? [];
    return this.rolesService.updateRolePermissions(req.user, role, allowedModules);
  }

  /**
   * Bulk or single role permission update endpoint.
   * Strictly restricted to SUPER_ADMIN; non-SUPER_ADMIN rejected with 403 Forbidden.
   * PATCH /roles/permissions
   */
  @Patch('permissions')
  @SuperAdminOnly()
  async bulkUpdatePermissionsPatch(@Request() req: any, @Body() body: any) {
    if (String(req?.user?.role || '').toUpperCase() !== Role.SUPER_ADMIN) {
      throw new ForbiddenException('Only SUPER_ADMIN can edit role permissions.');
    }
    return this.rolesService.bulkUpdateRolePermissions(req.user, body);
  }

  /**
   * PUT /roles/permissions
   */
  @Put('permissions')
  @SuperAdminOnly()
  async bulkUpdatePermissionsPut(@Request() req: any, @Body() body: any) {
    if (String(req?.user?.role || '').toUpperCase() !== Role.SUPER_ADMIN) {
      throw new ForbiddenException('Only SUPER_ADMIN can edit role permissions.');
    }
    return this.rolesService.bulkUpdateRolePermissions(req.user, body);
  }
}
