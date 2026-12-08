import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Request,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { BillingService, BillingUserContext } from './billing.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { UpdateInvoiceStatusDto } from './dto/update-invoice-status.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ModuleKey } from '../auth/decorators/roles.decorator';

@Controller('billing')
@UseGuards(JwtAuthGuard, RolesGuard)
@ModuleKey('billing')
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  private extractUser(req: any): BillingUserContext {
    return {
      id: req?.user?.id || 'usr-system',
      email: req?.user?.email || 'billing@plant-enterprise.com',
      role: req?.user?.role || 'BILLING',
      companyId: req?.user?.companyId,
      firstName: req?.user?.firstName,
    };
  }

  /**
   * List company finished products eligible for billing (sellingPrice & live stock)
   * GET /billing/products
   */
  @Get('products')
  getProducts(@Request() req: any) {
    return this.billingService.getBillableProducts(this.extractUser(req));
  }

  /**
   * List invoices + summary totals strictly scoped by companyId
   * GET /billing/invoices
   */
  @Get('invoices')
  listInvoices(
    @Request() req: any,
    @Query('search') search?: string,
    @Query('billNumber') billNumber?: string,
    @Query('customerName') customerName?: string,
    @Query('mobile') mobile?: string,
    @Query('customerPhone') customerPhone?: string,
    @Query('date') date?: string,
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string,
    @Query('status') status?: string,
  ) {
    return this.billingService.listInvoices(this.extractUser(req), {
      search,
      billNumber,
      customerName,
      mobile: mobile || customerPhone,
      date,
      fromDate,
      toDate,
      status,
    });
  }

  /**
   * Retrieve single invoice with line items & company header info
   * GET /billing/invoices/:id
   */
  @Get('invoices/:id')
  getInvoice(@Request() req: any, @Param('id') id: string) {
    return this.billingService.getInvoiceById(this.extractUser(req), id);
  }

  /**
   * Create invoice atomically inside Prisma transaction & decrement product stock
   * POST /billing/invoices
   */
  @Post('invoices')
  @HttpCode(HttpStatus.CREATED)
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  createInvoice(@Request() req: any, @Body() dto: CreateInvoiceDto) {
    return this.billingService.createInvoice(this.extractUser(req), dto);
  }

  /**
   * Update invoice payment / lifecycle status (PAID, PARTIAL, CANCELLED -> restores stock)
   * PATCH /billing/invoices/:id/status
   */
  @Patch('invoices/:id/status')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  updateStatus(
    @Request() req: any,
    @Param('id') id: string,
    @Body() dto: UpdateInvoiceStatusDto,
  ) {
    return this.billingService.updateInvoiceStatus(
      this.extractUser(req),
      id,
      dto,
    );
  }
}
