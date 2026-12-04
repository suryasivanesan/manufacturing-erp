import { Module } from '@nestjs/common';
import { SuperAdminController } from './super-admin.controller';
import { RawMaterialsController } from './raw-materials.controller';
import { DepartmentReportsController } from './department-reports.controller';
import { SuperAdminService } from './super-admin.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [
    SuperAdminController,
    RawMaterialsController,
    DepartmentReportsController,
  ],
  providers: [SuperAdminService],
  exports: [SuperAdminService],
})
export class SuperAdminModule {}
