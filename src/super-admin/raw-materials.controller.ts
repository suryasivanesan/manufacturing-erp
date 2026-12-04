import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Request,
  UseGuards,
} from '@nestjs/common';
import { SuperAdminService, UserContext } from './super-admin.service';
import { CreateRawMaterialDto } from './dto/create-raw-material.dto';
import { UpdateRawMaterialDto } from './dto/update-raw-material.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ModuleKey, Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../auth/constants/rbac.constants';

@Controller('raw-materials')
@UseGuards(JwtAuthGuard, RolesGuard)
@ModuleKey('super-admin', 'inventory')
@Roles(
  Role.SUPER_ADMIN,
  Role.CEO,
  Role.MD,
  Role.OWNER,
  Role.EXECUTIVE,
  Role.INVENTORY,
  Role.INVENTORY_MANAGER,
  Role.INVENTORY_ASSISTANT_MANAGER,
)
export class RawMaterialsController {
  constructor(private readonly superAdminService: SuperAdminService) {}

  private extractUser(req: any): UserContext {
    return {
      id: req?.user?.id || 'usr-system',
      email: req?.user?.email || 'user@plant-enterprise.com',
      role: req?.user?.role || 'SUPER_ADMIN',
      companyId: req?.user?.companyId,
      firstName: req?.user?.firstName || 'Authorized User',
    };
  }

  @Get()
  async findAll(@Request() req: any) {
    return this.superAdminService.getRawMaterials(this.extractUser(req));
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Request() req: any, @Body() dto: CreateRawMaterialDto) {
    return this.superAdminService.createRawMaterial(this.extractUser(req), dto);
  }

  @Patch(':id')
  async patchUpdate(
    @Request() req: any,
    @Param('id') id: string,
    @Body() dto: UpdateRawMaterialDto,
  ) {
    return this.superAdminService.updateRawMaterial(this.extractUser(req), id, dto);
  }

  @Put(':id')
  async putUpdate(
    @Request() req: any,
    @Param('id') id: string,
    @Body() dto: UpdateRawMaterialDto,
  ) {
    return this.superAdminService.updateRawMaterial(this.extractUser(req), id, dto);
  }

  @Patch(':id/rate')
  async updateRate(
    @Request() req: any,
    @Param('id') id: string,
    @Body('rate') rate: number,
    @Body('reason') reason?: string,
  ) {
    return this.superAdminService.updateRawMaterialRate(this.extractUser(req), id, rate, reason);
  }

  @Delete(':id')
  async remove(@Request() req: any, @Param('id') id: string) {
    return this.superAdminService.deleteRawMaterial(this.extractUser(req), id);
  }
}
