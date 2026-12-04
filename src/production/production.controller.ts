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
import { ProductionService, ProductionUserContext } from './production.service';
import { CreateProductionOrderDto } from './dto/create-production-order.dto';
import {
  CompleteProductionDto,
  QuickCompleteProductDto,
} from './dto/complete-production.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../auth/constants/rbac.constants';

@Controller('production')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(
  Role.SUPER_ADMIN,
  Role.CEO,
  Role.MD,
  Role.OWNER,
  Role.EXECUTIVE,
  Role.INVENTORY,
  Role.INVENTORY_MANAGER,
  Role.INVENTORY_ASSISTANT_MANAGER,
  Role.INVENTORY_ASSOCIATE_MANAGER,
  Role.PRODUCTION,
  Role.PRODUCTION_MANAGER,
  Role.PRODUCTION_ASSISTANT_MANAGER,
  Role.PRODUCTION_ASSOCIATE_MANAGER,
)
export class ProductionController {
  constructor(private readonly productionService: ProductionService) {}

  private extractUser(req: any): ProductionUserContext {
    return {
      id: req?.user?.id || 'system-user',
      email: req?.user?.email || 'production@plant-enterprise.com',
      role: req?.user?.role || 'PRODUCTION',
      companyId: req?.user?.companyId,
      firstName: req?.user?.firstName,
    };
  }

  /**
   * Combined company-scoped Production Overview:
   * orders, products + BOMs, raw materials (live remaining stock), and stock movements
   * GET /production/overview
   */
  @Get('overview')
  getOverview(@Request() req: any) {
    return this.productionService.getProductionOverview(this.extractUser(req));
  }

  /**
   * List production orders/runs for authenticated companyId
   * GET /production
   */
  @Get()
  getOrders(@Request() req: any, @Query('status') status?: string) {
    return this.productionService.getProductionOrders(
      this.extractUser(req),
      status,
    );
  }

  /**
   * List granular StockMovement ledger (RAW_MATERIAL deductions & PRODUCT additions)
   * GET /production/movements
   */
  @Get('movements')
  getMovements(@Request() req: any, @Query('entityType') entityType?: string) {
    return this.productionService.getStockMovements(
      this.extractUser(req),
      entityType,
    );
  }

  /**
   * Create a new planned production order/run for a Product
   * POST /production
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  createOrder(@Request() req: any, @Body() dto: CreateProductionOrderDto) {
    return this.productionService.createProductionOrder(
      this.extractUser(req),
      dto,
    );
  }

  /**
   * Direct quick-complete production for a Product SKU (creates & completes inside a single transaction)
   * POST /production/complete-product
   */
  @Post('complete-product')
  @HttpCode(HttpStatus.OK)
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  quickCompleteProduct(
    @Request() req: any,
    @Body() dto: QuickCompleteProductDto,
  ) {
    return this.productionService.quickCompleteProductProduction(
      this.extractUser(req),
      dto,
    );
  }

  /**
   * Mark a production run as COMPLETED/READY inside a Prisma transaction:
   * - Validates and decrements consumed raw material stock
   * - Increments finished product stock
   * - Records StockMovement & AuditLog entries
   * POST /production/:id/complete
   */
  @Post(':id/complete')
  @HttpCode(HttpStatus.OK)
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  completeOrder(
    @Request() req: any,
    @Param('id') id: string,
    @Body() dto: CompleteProductionDto,
  ) {
    return this.productionService.completeProductionOrder(
      this.extractUser(req),
      id,
      dto,
    );
  }

  /**
   * Update production run status; triggers atomic stock deduction/addition when status is COMPLETED or READY
   * PATCH /production/:id/status
   */
  @Patch(':id/status')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  updateOrderStatus(
    @Request() req: any,
    @Param('id') id: string,
    @Body() dto: CompleteProductionDto,
  ) {
    return this.productionService.updateProductionOrderStatus(
      this.extractUser(req),
      id,
      dto,
    );
  }
}
