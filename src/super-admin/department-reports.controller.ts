import {
  Controller,
  Get,
  HttpStatus,
  Query,
  Request,
  Response,
  UseGuards,
} from '@nestjs/common';
import { SuperAdminService, UserContext } from './super-admin.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

@Controller('reports/department')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DepartmentReportsController {
  constructor(private readonly superAdminService: SuperAdminService) {}

  private extractUser(req: any): UserContext {
    return {
      id: req?.user?.id || 'usr-system',
      email: req?.user?.email || 'user@plant-enterprise.com',
      role: req?.user?.role || 'PRODUCTION',
      department: req?.user?.department || null,
      companyId: req?.user?.companyId,
      firstName: req?.user?.firstName || 'User',
    };
  }

  /**
   * Preview department export summary counts & totals before download
   * GET /reports/department/preview
   */
  @Get('preview')
  async previewReport(
    @Request() req: any,
    @Query('department') department?: string,
    @Query('mode') mode?: string,
    @Query('date') date?: string,
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string,
    @Query('month') month?: string,
    @Query('year') year?: string,
  ) {
    return this.superAdminService.getDepartmentReportPreview(
      this.extractUser(req),
      { department, mode, date, fromDate, toDate, month, year },
    );
  }

  /**
   * Download genuine .xlsx Department Excel Report filtered by companyId,
   * department permissions, and time mode (single-day | date-range | monthly | yearly)
   * GET /reports/department/excel
   */
  @Get('excel')
  async downloadExcel(
    @Request() req: any,
    @Response() res: any,
    @Query('department') department?: string,
    @Query('mode') mode?: string,
    @Query('date') date?: string,
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string,
    @Query('month') month?: string,
    @Query('year') year?: string,
  ) {
    const result = await this.superAdminService.exportDepartmentReportXlsx(
      this.extractUser(req),
      { department, mode, date, fromDate, toDate, month, year },
    );

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${result.fileName}"`,
    );
    res.setHeader('Content-Length', String(result.buffer.length));
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
    res.status(HttpStatus.OK).send(result.buffer);
  }
}
