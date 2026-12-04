import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductionOrderDto } from './dto/create-production-order.dto';
import {
  CompleteProductionDto,
  QuickCompleteProductDto,
} from './dto/complete-production.dto';

export interface ProductionUserContext {
  id: string;
  email: string;
  role: string;
  companyId?: string | null;
  firstName?: string | null;
}

@Injectable()
export class ProductionService {
  constructor(private readonly prisma: PrismaService) {}

  private roundQty(value: number): number {
    return Math.round((Number(value) + Number.EPSILON) * 10000) / 10000;
  }

  private mapProductWithBom(product: any) {
    const costPrice = Number(product.costPrice || 0);
    const sellingPrice = Number(product.sellingPrice || 0);
    const profitMarginAmount = Number((sellingPrice - costPrice).toFixed(2));
    const profitMarginPercentage =
      costPrice > 0
        ? Number((((sellingPrice - costPrice) / costPrice) * 100).toFixed(2))
        : 0;

    return {
      ...product,
      costPrice,
      sellingPrice,
      currentStock: Number(product.currentStock || 0),
      minStockLevel: Number(product.minStockLevel || 0),
      profitMarginAmount,
      profitMarginPercentage,
      bomComponents: (product.rawMaterials || []).map((m: any) => {
        const rate = Number(
          m.rawMaterial?.rate ??
            m.rawMaterial?.unitPrice ??
            m.rawMaterial?.costPrice ??
            0,
        );
        return {
          id: m.id,
          rawMaterialId: m.rawMaterialId,
          name: m.rawMaterial?.name || 'Raw Material',
          materialCode: m.rawMaterial?.materialCode || '',
          unit: m.rawMaterial?.unit || 'unit',
          availableStock: Number(m.rawMaterial?.currentStock || 0),
          reorderLevel: Number(m.rawMaterial?.reorderLevel || 0),
          rate,
          quantity: Number(m.quantity || 0),
          scrapFactor: Number(m.scrapFactor || 0),
          lineCost: Number(
            (rate * Number(m.quantity || 0) * (1 + Number(m.scrapFactor || 0))).toFixed(2),
          ),
        };
      }),
    };
  }

  async getProductionOverview(user: ProductionUserContext) {
    if (!user?.companyId) {
      throw new BadRequestException('Company association required.');
    }
    const companyId = user.companyId;

    const [orders, products, rawMaterials, movements] = await Promise.all([
      this.prisma.productionOrder.findMany({
        where: { companyId },
        include: {
          product: {
            include: {
              rawMaterials: {
                include: { rawMaterial: true },
              },
            },
          },
          stockMovements: {
            include: {
              rawMaterial: true,
              product: true,
            },
            orderBy: { createdAt: 'desc' },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.product.findMany({
        where: { companyId },
        include: {
          rawMaterials: {
            include: { rawMaterial: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.rawMaterial.findMany({
        where: { companyId },
        orderBy: { name: 'asc' },
      }),
      this.prisma.stockMovement.findMany({
        where: { companyId },
        include: {
          rawMaterial: true,
          product: true,
          productionOrder: true,
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
    ]);

    return {
      orders: orders.map((order) => ({
        ...order,
        product: order.product ? this.mapProductWithBom(order.product) : null,
      })),
      products: products.map((p) => this.mapProductWithBom(p)),
      rawMaterials: rawMaterials.map((rm) => ({
        ...rm,
        currentStock: Number(rm.currentStock || 0),
        reorderLevel: Number(rm.reorderLevel || 0),
        rate: Number(rm.rate ?? rm.unitPrice ?? rm.costPrice ?? 0),
      })),
      movements,
    };
  }

  async getProductionOrders(user: ProductionUserContext, status?: string) {
    if (!user?.companyId) return [];
    const companyId = user.companyId;
    const where: any = { companyId };
    if (status && status !== 'ALL') {
      where.status = status.toUpperCase();
    }

    const orders = await this.prisma.productionOrder.findMany({
      where,
      include: {
        product: {
          include: {
            rawMaterials: {
              include: { rawMaterial: true },
            },
          },
        },
        stockMovements: {
          include: {
            rawMaterial: true,
            product: true,
          },
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return orders.map((order) => ({
      ...order,
      product: order.product ? this.mapProductWithBom(order.product) : null,
    }));
  }

  async getStockMovements(user: ProductionUserContext, entityType?: string) {
    if (!user?.companyId) return [];
    const companyId = user.companyId;
    const where: any = { companyId };
    if (entityType && entityType !== 'ALL') {
      where.entityType = entityType.toUpperCase();
    }

    return this.prisma.stockMovement.findMany({
      where,
      include: {
        rawMaterial: true,
        product: true,
        productionOrder: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 150,
    });
  }

  async createProductionOrder(
    user: ProductionUserContext,
    dto: CreateProductionOrderDto,
  ) {
    if (!user?.companyId) {
      throw new BadRequestException('Company association required.');
    }
    const companyId = user.companyId;

    const product = await this.prisma.product.findFirst({
      where: { id: dto.productId, companyId },
      include: {
        rawMaterials: {
          include: { rawMaterial: true },
        },
      },
    });
    if (!product) {
      throw new NotFoundException(
        `Product ${dto.productId} not found in your company.`,
      );
    }

    const plannedQuantity = this.roundQty(dto.plannedQuantity);
    if (plannedQuantity <= 0) {
      throw new BadRequestException('Planned quantity must be greater than 0.');
    }

    const orderNumber = `PRD-RUN-${new Date().getFullYear()}-${Math.floor(
      10000 + Math.random() * 90000,
    )}`;

    const created = await this.prisma.productionOrder.create({
      data: {
        orderNumber,
        companyId,
        productId: product.id,
        plannedQuantity,
        completedQuantity: 0,
        status: 'PLANNED',
        batchNumber:
          dto.batchNumber?.trim() || `BATCH-${Date.now().toString().slice(-5)}`,
        lineId: dto.lineId?.trim() || 'Main Production Line',
        notes: dto.notes?.trim() || null,
        stockAdjusted: false,
        createdByUserId: user.id || null,
      },
      include: {
        product: {
          include: {
            rawMaterials: {
              include: { rawMaterial: true },
            },
          },
        },
        stockMovements: true,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        action: 'PRODUCTION_ORDER_CREATED',
        module: 'PRODUCTION',
        details: `Created production run ${orderNumber} for ${product.name} (${plannedQuantity} ${product.unit})`,
        movementType: 'STATUS_CHANGE',
        performedByRole: user.role || 'PRODUCTION',
        userId: user.id || null,
        companyId,
      },
    });

    return {
      ...created,
      product: this.mapProductWithBom(created.product),
    };
  }

  private async executeCompletionInTx(
    tx: any,
    user: ProductionUserContext,
    order: any,
    dto: CompleteProductionDto,
    targetStatus: 'COMPLETED' | 'READY',
  ) {
    const companyId = order.companyId;
    const completedQty = this.roundQty(
      dto.completedQuantity ?? order.plannedQuantity ?? 0,
    );
    if (!Number.isFinite(completedQty) || completedQty <= 0) {
      throw new BadRequestException(
        'completedQuantity must be greater than zero.',
      );
    }

    // 1. Atomic idempotency guard: ensure stock can never be adjusted twice
    const claim = await tx.productionOrder.updateMany({
      where: {
        id: order.id,
        companyId,
        stockAdjusted: false,
      },
      data: {
        stockAdjusted: true,
      },
    });
    if (claim.count !== 1) {
      throw new BadRequestException(
        `Production run "${order.orderNumber}" has already been completed and stock has already been updated.`,
      );
    }

    // 2. Build raw material consumption requirements (custom overrides or BOM * completedQty)
    const consumptionMap = new Map<string, number>();
    if (Array.isArray(dto.consumptions) && dto.consumptions.length > 0) {
      for (const item of dto.consumptions) {
        const q = this.roundQty(item.quantity);
        if (q < 0 || !Number.isFinite(q)) {
          throw new BadRequestException(
            'Raw material consumption quantities must be non-negative.',
          );
        }
        if (q > 0) {
          consumptionMap.set(
            item.rawMaterialId,
            this.roundQty((consumptionMap.get(item.rawMaterialId) || 0) + q),
          );
        }
      }
    } else {
      const bomList = order.product?.rawMaterials || [];
      for (const bom of bomList) {
        const perUnit =
          Number(bom.quantity || 0) * (1 + Number(bom.scrapFactor || 0));
        const totalNeeded = this.roundQty(perUnit * completedQty);
        if (totalNeeded > 0) {
          consumptionMap.set(
            bom.rawMaterialId,
            this.roundQty(
              (consumptionMap.get(bom.rawMaterialId) || 0) + totalNeeded,
            ),
          );
        }
      }
    }

    const allowNegativeStock = Boolean(dto.allowNegativeStock);
    const updatedRawMaterials: Array<{
      id: string;
      materialCode: string;
      name: string;
      unit: string;
      previousStock: number;
      deductedQuantity: number;
      remainingStock: number;
    }> = [];
    const createdMovements: any[] = [];

    // 3. Validate stock availability and decrement each consumed raw material
    for (const [rawMaterialId, usedQty] of consumptionMap.entries()) {
      const rm = await tx.rawMaterial.findFirst({
        where: { id: rawMaterialId, companyId },
      });
      if (!rm) {
        throw new BadRequestException(
          `Raw material "${rawMaterialId}" does not exist in your company.`,
        );
      }

      const prevStock = Number(rm.currentStock || 0);
      if (prevStock < usedQty && !allowNegativeStock) {
        throw new BadRequestException(
          `Insufficient stock for raw material "${rm.name}" (${rm.materialCode}): required ${usedQty} ${rm.unit}, available ${prevStock} ${rm.unit}.`,
        );
      }

      const updatedRm = await tx.rawMaterial.update({
        where: { id: rm.id },
        data: {
          currentStock: { decrement: usedQty },
          updatedByRole: user.role || 'PRODUCTION',
          updatedAt: new Date(),
        },
      });

      const remainingRmStock = this.roundQty(Number(updatedRm.currentStock || 0));

      const rmMovement = await tx.stockMovement.create({
        data: {
          companyId,
          productionOrderId: order.id,
          entityType: 'RAW_MATERIAL',
          rawMaterialId: rm.id,
          movementType: 'PRODUCTION_CONSUMPTION',
          quantityDelta: -usedQty,
          previousStock: prevStock,
          remainingStock: remainingRmStock,
          unit: rm.unit,
          referenceNumber: order.orderNumber,
          notes:
            dto.notes?.trim() ||
            `Consumed in production run ${order.orderNumber} (${completedQty} ${order.product?.unit || 'units'} of ${order.product?.name})`,
          createdByUserId: user.id || null,
        },
      });
      createdMovements.push(rmMovement);

      // Keep matching warehouse storage slot and production transfer ledger synchronized if present
      const matchingRmStorage = await tx.warehouseStorage.findFirst({
        where: {
          companyId,
          itemCode: rm.materialCode,
          type: 'RAW_MATERIAL',
        },
      });
      if (matchingRmStorage) {
        const nextWarehouseQty = Math.max(
          0,
          this.roundQty(Number(matchingRmStorage.quantity || 0) - usedQty),
        );
        await tx.warehouseStorage.update({
          where: { id: matchingRmStorage.id },
          data: {
            quantity: nextWarehouseQty,
            totalValue: nextWarehouseQty * Number(matchingRmStorage.unitValue || 0),
            status:
              nextWarehouseQty < Number(matchingRmStorage.minLevel || 0)
                ? 'LOW_STOCK'
                : 'OPTIMAL',
          },
        });
      }

      const unitRate = Number(rm.rate ?? rm.unitPrice ?? rm.costPrice ?? 0);
      await tx.productionTransfer.create({
        data: {
          transferNumber: `TRF-ISS-${Date.now().toString().slice(-6)}-${Math.floor(
            100 + Math.random() * 900,
          )}`,
          transferType: 'ISSUE_TO_PRODUCTION',
          lineId: dto.lineId?.trim() || order.lineId || 'Main Production Line',
          itemCode: rm.materialCode,
          itemName: rm.name,
          rawMaterialIssuedQty: usedQty,
          finishedGoodsReceivedQty: 0,
          unit: rm.unit,
          unitValue: unitRate,
          totalValue: Number((usedQty * unitRate).toFixed(2)),
          batchNumber: dto.batchNumber?.trim() || order.batchNumber || order.orderNumber,
          handlerId: user.id || null,
          handlerName: user.firstName || user.email || user.role,
          status: 'COMPLETED',
          companyId,
        },
      });

      updatedRawMaterials.push({
        id: rm.id,
        materialCode: rm.materialCode,
        name: rm.name,
        unit: rm.unit,
        previousStock: prevStock,
        deductedQuantity: usedQty,
        remainingStock: remainingRmStock,
      });
    }

    // 4. Increment finished product stock by completedQty
    const product = await tx.product.findFirst({
      where: { id: order.productId, companyId },
    });
    if (!product) {
      throw new NotFoundException('Product not found in company catalog.');
    }

    const prevProdStock = Number(product.currentStock || 0);
    const updatedProduct = await tx.product.update({
      where: { id: product.id },
      data: {
        currentStock: { increment: completedQty },
        updatedAt: new Date(),
      },
    });
    const remainingProdStock = this.roundQty(
      Number(updatedProduct.currentStock || 0),
    );

    const productMovement = await tx.stockMovement.create({
      data: {
        companyId,
        productionOrderId: order.id,
        entityType: 'PRODUCT',
        productId: product.id,
        movementType: 'PRODUCTION_OUTPUT',
        quantityDelta: completedQty,
        previousStock: prevProdStock,
        remainingStock: remainingProdStock,
        unit: product.unit,
        referenceNumber: order.orderNumber,
        notes:
          dto.notes?.trim() ||
          `Completed production output for run ${order.orderNumber}`,
        createdByUserId: user.id || null,
      },
    });
    createdMovements.push(productMovement);

    const matchingFgStorage = await tx.warehouseStorage.findFirst({
      where: {
        companyId,
        itemCode: product.sku,
        type: 'FINISHED_GOODS',
      },
    });
    if (matchingFgStorage) {
      const nextFgQty = this.roundQty(
        Number(matchingFgStorage.quantity || 0) + completedQty,
      );
      await tx.warehouseStorage.update({
        where: { id: matchingFgStorage.id },
        data: {
          quantity: nextFgQty,
          totalValue: nextFgQty * Number(matchingFgStorage.unitValue || 0),
          status:
            nextFgQty < Number(matchingFgStorage.minLevel || 0)
              ? 'LOW_STOCK'
              : 'OPTIMAL',
        },
      });
    }

    const prodUnitVal = Number(product.sellingPrice || product.costPrice || 0);
    await tx.productionTransfer.create({
      data: {
        transferNumber: `TRF-RCP-${Date.now().toString().slice(-6)}-${Math.floor(
          100 + Math.random() * 900,
        )}`,
        transferType: 'RECEIPT_FROM_PRODUCTION',
        lineId: dto.lineId?.trim() || order.lineId || 'Main Production Line',
        itemCode: product.sku,
        itemName: product.name,
        rawMaterialIssuedQty: 0,
        finishedGoodsReceivedQty: completedQty,
        unit: product.unit,
        unitValue: prodUnitVal,
        totalValue: Number((completedQty * prodUnitVal).toFixed(2)),
        batchNumber: dto.batchNumber?.trim() || order.batchNumber || order.orderNumber,
        handlerId: user.id || null,
        handlerName: user.firstName || user.email || user.role,
        status: 'COMPLETED',
        companyId,
      },
    });

    // 5. Finalize ProductionOrder status and metadata
    const finalizedOrder = await tx.productionOrder.update({
      where: { id: order.id },
      data: {
        status: targetStatus,
        completedQuantity: completedQty,
        allowNegativeStock,
        completedAt: new Date(),
        completedByUserId: user.id || null,
        batchNumber: dto.batchNumber?.trim() || order.batchNumber,
        lineId: dto.lineId?.trim() || order.lineId,
        notes: dto.notes?.trim() || order.notes,
      },
      include: {
        product: {
          include: {
            rawMaterials: {
              include: { rawMaterial: true },
            },
          },
        },
        stockMovements: {
          include: {
            rawMaterial: true,
            product: true,
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    // 6. Write immutable AuditLog trail
    const rmAuditSummary =
      updatedRawMaterials.length > 0
        ? updatedRawMaterials
            .map(
              (r) =>
                `${r.name}: -${r.deductedQuantity} ${r.unit} (Rem: ${r.remainingStock} ${r.unit})`,
            )
            .join('; ')
        : 'No BOM raw materials linked';

    await tx.auditLog.create({
      data: {
        action: 'PRODUCTION_COMPLETED',
        module: 'PRODUCTION',
        details: `Run ${order.orderNumber} -> ${targetStatus} for ${product.name}: +${completedQty} ${product.unit} (New Stock: ${remainingProdStock} ${product.unit}). Deducted: [${rmAuditSummary}]`,
        movementType: 'TRANSFER',
        performedByRole: user.role || 'PRODUCTION',
        userId: user.id || null,
        companyId,
      },
    });

    return {
      success: true,
      message: `Production completed for ${product.name} (+${completedQty} ${product.unit}). Stock updated cleanly.`,
      order: {
        ...finalizedOrder,
        product: this.mapProductWithBom(finalizedOrder.product),
      },
      product: {
        id: product.id,
        sku: product.sku,
        name: product.name,
        unit: product.unit,
        previousStock: prevProdStock,
        addedQuantity: completedQty,
        remainingStock: remainingProdStock,
      },
      rawMaterials: updatedRawMaterials,
      movements: createdMovements,
    };
  }

  async completeProductionOrder(
    user: ProductionUserContext,
    orderId: string,
    dto: CompleteProductionDto,
  ) {
    if (!user?.companyId) {
      throw new BadRequestException('Company association required.');
    }
    const companyId = user.companyId;
    const requestedStatus = String(dto.status || 'COMPLETED').trim().toUpperCase();
    const targetStatus: 'COMPLETED' | 'READY' =
      requestedStatus === 'READY' ? 'READY' : 'COMPLETED';

    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.productionOrder.findFirst({
        where: { id: orderId, companyId },
        include: {
          product: {
            include: {
              rawMaterials: {
                include: { rawMaterial: true },
              },
            },
          },
        },
      });

      if (!existing) {
        throw new NotFoundException(
          `Production run "${orderId}" not found in your company.`,
        );
      }

      if (
        existing.stockAdjusted ||
        existing.status === 'COMPLETED' ||
        existing.status === 'READY'
      ) {
        throw new BadRequestException(
          `Production run "${existing.orderNumber}" is already marked ${existing.status} and stock has already been adjusted.`,
        );
      }

      return this.executeCompletionInTx(tx, user, existing, dto, targetStatus);
    });
  }

  async updateProductionOrderStatus(
    user: ProductionUserContext,
    orderId: string,
    dto: CompleteProductionDto,
  ) {
    if (!user?.companyId) {
      throw new BadRequestException('Company association required.');
    }
    const companyId = user.companyId;
    const nextStatus = String(dto.status || '').trim().toUpperCase();

    if (!nextStatus) {
      throw new BadRequestException('Status is required.');
    }

    if (nextStatus === 'COMPLETED' || nextStatus === 'READY') {
      return this.completeProductionOrder(user, orderId, dto);
    }

    const existing = await this.prisma.productionOrder.findFirst({
      where: { id: orderId, companyId },
    });
    if (!existing) {
      throw new NotFoundException(`Production run "${orderId}" not found.`);
    }
    if (existing.stockAdjusted) {
      throw new BadRequestException(
        `Cannot revert "${existing.orderNumber}" after stock has already been adjusted.`,
      );
    }

    const updated = await this.prisma.productionOrder.update({
      where: { id: existing.id },
      data: {
        status: nextStatus,
        notes: dto.notes?.trim() || existing.notes,
        updatedAt: new Date(),
      },
      include: {
        product: {
          include: {
            rawMaterials: {
              include: { rawMaterial: true },
            },
          },
        },
        stockMovements: true,
      },
    });

    return {
      success: true,
      order: {
        ...updated,
        product: this.mapProductWithBom(updated.product),
      },
    };
  }

  async quickCompleteProductProduction(
    user: ProductionUserContext,
    dto: QuickCompleteProductDto,
  ) {
    if (!user?.companyId) {
      throw new BadRequestException('Company association required.');
    }
    const companyId = user.companyId;

    return this.prisma.$transaction(async (tx) => {
      const product = await tx.product.findFirst({
        where: { id: dto.productId, companyId },
        include: {
          rawMaterials: {
            include: { rawMaterial: true },
          },
        },
      });
      if (!product) {
        throw new NotFoundException(
          `Product "${dto.productId}" not found in your company.`,
        );
      }

      const qty = this.roundQty(dto.completedQuantity);
      if (qty <= 0) {
        throw new BadRequestException('completedQuantity must be greater than 0.');
      }

      const orderNumber = `PRD-RUN-${new Date().getFullYear()}-${Math.floor(
        10000 + Math.random() * 90000,
      )}`;

      const createdOrder = await tx.productionOrder.create({
        data: {
          orderNumber,
          companyId,
          productId: product.id,
          plannedQuantity: qty,
          completedQuantity: 0,
          status: 'IN_PROGRESS',
          batchNumber:
            dto.batchNumber?.trim() || `BATCH-${Date.now().toString().slice(-5)}`,
          lineId: dto.lineId?.trim() || 'Direct Production Completion',
          notes: dto.notes?.trim() || null,
          stockAdjusted: false,
          createdByUserId: user.id || null,
        },
        include: {
          product: {
            include: {
              rawMaterials: {
                include: { rawMaterial: true },
              },
            },
          },
        },
      });

      return this.executeCompletionInTx(
        tx,
        user,
        createdOrder,
        {
          completedQuantity: qty,
          status: 'COMPLETED',
          allowNegativeStock: dto.allowNegativeStock,
          consumptions: dto.consumptions,
          batchNumber: dto.batchNumber,
          lineId: dto.lineId,
          notes: dto.notes,
        },
        'COMPLETED',
      );
    });
  }
}
