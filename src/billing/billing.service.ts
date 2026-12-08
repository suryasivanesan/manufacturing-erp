import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { UpdateInvoiceStatusDto } from './dto/update-invoice-status.dto';

export interface BillingUserContext {
  id: string;
  email: string;
  role: string;
  companyId?: string | null;
  firstName?: string | null;
}

@Injectable()
export class BillingService {
  constructor(private readonly prisma: PrismaService) {}

  private roundMoney(val: number): number {
    return Math.round((Number(val || 0) + Number.EPSILON) * 100) / 100;
  }

  private roundQty(val: number): number {
    return Math.round((Number(val || 0) + Number.EPSILON) * 10000) / 10000;
  }

  private requireCompanyId(user: BillingUserContext): string {
    if (!user?.companyId) {
      throw new BadRequestException(
        'Company association required to access Billing module.',
      );
    }
    return user.companyId;
  }

  async getBillableProducts(user: BillingUserContext) {
    const companyId = this.requireCompanyId(user);
    const products = await this.prisma.product.findMany({
      where: { companyId },
      orderBy: [{ name: 'asc' }],
      select: {
        id: true,
        sku: true,
        name: true,
        category: true,
        costPrice: true,
        sellingPrice: true,
        unit: true,
        currentStock: true,
        minStockLevel: true,
        hsnCode: true,
        status: true,
      },
    });
    return products;
  }

  private parseBillDateInput(raw?: string): Date {
    const cleaned = String(raw || '').trim();
    if (!cleaned) return new Date();
    if (/^\d{4}-\d{2}-\d{2}$/.test(cleaned)) {
      const parsed = new Date(`${cleaned}T12:00:00.000Z`);
      if (isNaN(parsed.getTime())) {
        throw new BadRequestException('Invalid billDate provided.');
      }
      return parsed;
    }
    const parsed = new Date(cleaned);
    if (isNaN(parsed.getTime())) {
      throw new BadRequestException('Invalid billDate format.');
    }
    return parsed;
  }

  private parseDayBound(raw: string, endOfDay: boolean, label: string): Date {
    const cleaned = String(raw || '').trim();
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(cleaned);
    if (!match) {
      throw new BadRequestException(`Invalid ${label}; expected YYYY-MM-DD.`);
    }
    const y = parseInt(match[1], 10);
    const m = parseInt(match[2], 10);
    const d = parseInt(match[3], 10);
    const dt = endOfDay
      ? new Date(Date.UTC(y, m - 1, d, 23, 59, 59, 999))
      : new Date(Date.UTC(y, m - 1, d, 0, 0, 0, 0));
    if (
      dt.getUTCFullYear() !== y ||
      dt.getUTCMonth() !== m - 1 ||
      dt.getUTCDate() !== d
    ) {
      throw new BadRequestException(`Invalid calendar date for ${label}.`);
    }
    return dt;
  }

  async listInvoices(
    user: BillingUserContext,
    filters?: {
      search?: string;
      billNumber?: string;
      customerName?: string;
      mobile?: string;
      date?: string;
      fromDate?: string;
      toDate?: string;
      status?: string;
    },
  ) {
    const companyId = this.requireCompanyId(user);

    const andConditions: any[] = [{ companyId }];

    const statusFilter = filters?.status?.trim().toUpperCase();
    if (statusFilter && statusFilter !== 'ALL') {
      andConditions.push({ status: statusFilter });
    }

    const q = filters?.search?.trim();
    if (q) {
      andConditions.push({
        OR: [
          { invoiceNumber: { contains: q, mode: 'insensitive' } },
          { customerName: { contains: q, mode: 'insensitive' } },
          { customerPhone: { contains: q, mode: 'insensitive' } },
          { customerEmail: { contains: q, mode: 'insensitive' } },
        ],
      });
    }

    const billNum = filters?.billNumber?.trim();
    if (billNum) {
      andConditions.push({
        invoiceNumber: { contains: billNum, mode: 'insensitive' },
      });
    }

    const custName = filters?.customerName?.trim();
    if (custName) {
      andConditions.push({
        customerName: { contains: custName, mode: 'insensitive' },
      });
    }

    const mobile = filters?.mobile?.trim();
    if (mobile) {
      andConditions.push({
        customerPhone: { contains: mobile, mode: 'insensitive' },
      });
    }

    const exactDate = filters?.date?.trim();
    const fromDate = filters?.fromDate?.trim();
    const toDate = filters?.toDate?.trim();

    if (exactDate) {
      const start = this.parseDayBound(exactDate, false, 'date');
      const end = this.parseDayBound(exactDate, true, 'date');
      andConditions.push({ billDate: { gte: start, lte: end } });
    } else if (fromDate || toDate) {
      const range: any = {};
      if (fromDate) {
        range.gte = this.parseDayBound(fromDate, false, 'fromDate');
      }
      if (toDate) {
        range.lte = this.parseDayBound(toDate, true, 'toDate');
      }
      if (range.gte && range.lte && range.lte.getTime() < range.gte.getTime()) {
        throw new BadRequestException('toDate must be on or after fromDate.');
      }
      andConditions.push({ billDate: range });
    }

    const where = andConditions.length === 1 ? andConditions[0] : { AND: andConditions };

    const [invoices, allCompanyInvoices] = await Promise.all([
      this.prisma.invoice.findMany({
        where,
        include: {
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  sku: true,
                  name: true,
                  unit: true,
                  currentStock: true,
                  sellingPrice: true,
                },
              },
            },
            orderBy: { createdAt: 'asc' },
          },
        },
        orderBy: [{ billDate: 'desc' }, { createdAt: 'desc' }],
      }),
      this.prisma.invoice.findMany({
        where: { companyId },
        select: {
          status: true,
          totalAmount: true,
          paidAmount: true,
        },
      }),
    ]);

    let totalBilled = 0;
    let totalPaid = 0;
    let totalPending = 0;

    for (const inv of allCompanyInvoices) {
      if (inv.status === 'CANCELLED' || inv.status === 'DRAFT') continue;
      const tot = Number(inv.totalAmount || 0);
      const paid = Math.min(tot, Number(inv.paidAmount || 0));
      totalBilled += tot;
      totalPaid += paid;
      totalPending += Math.max(0, tot - paid);
    }

    return {
      invoices,
      summary: {
        totalCount: allCompanyInvoices.length,
        totalBilled: this.roundMoney(totalBilled),
        totalPaid: this.roundMoney(totalPaid),
        totalPending: this.roundMoney(totalPending),
        paidCount: allCompanyInvoices.filter((i) => i.status === 'PAID').length,
        pendingCount: allCompanyInvoices.filter(
          (i) => i.status === 'ISSUED' || i.status === 'PARTIAL',
        ).length,
      },
    };
  }

  async getInvoiceById(user: BillingUserContext, id: string) {
    const companyId = this.requireCompanyId(user);
    const invoice = await this.prisma.invoice.findFirst({
      where: { id, companyId },
      include: {
        company: {
          select: {
            id: true,
            name: true,
            companyName: true,
            code: true,
            gstNumber: true,
            address: true,
            city: true,
            phone: true,
            email: true,
          },
        },
        items: {
          include: {
            product: {
              select: {
                id: true,
                sku: true,
                name: true,
                unit: true,
                currentStock: true,
              },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!invoice) {
      throw new NotFoundException(`Invoice ${id} not found for this company.`);
    }
    return invoice;
  }

  async createInvoice(user: BillingUserContext, dto: CreateInvoiceDto) {
    const companyId = this.requireCompanyId(user);
    const targetStatus = (dto.status || 'ISSUED').toUpperCase() as
      | 'DRAFT'
      | 'ISSUED'
      | 'PAID'
      | 'PARTIAL';
    const shouldDeductStock = targetStatus !== 'DRAFT';

    return this.prisma.$transaction(async (tx) => {
      // Aggregate demand by productId to enforce cumulative stock availability
      const qtyByProduct = new Map<string, number>();
      for (const line of dto.items) {
        const qty = this.roundQty(line.quantity);
        if (qty <= 0) {
          throw new BadRequestException('Item quantity must be greater than 0.');
        }
        qtyByProduct.set(
          line.productId,
          this.roundQty((qtyByProduct.get(line.productId) || 0) + qty),
        );
      }

      const productIds = Array.from(qtyByProduct.keys());
      const products = await tx.product.findMany({
        where: { companyId, id: { in: productIds } },
      });

      const productMap = new Map(products.map((p) => [p.id, p]));
      for (const pid of productIds) {
        const prod = productMap.get(pid);
        if (!prod) {
          throw new BadRequestException(
            `Product ${pid} does not exist in your company catalog.`,
          );
        }
        const totalNeeded = qtyByProduct.get(pid) || 0;
        if (shouldDeductStock && Number(prod.currentStock || 0) < totalNeeded) {
          throw new BadRequestException(
            `Insufficient stock for "${prod.name}" (${prod.sku}). Available: ${prod.currentStock} ${prod.unit}, Requested: ${totalNeeded} ${prod.unit}.`,
          );
        }
      }

      // Generate sequential invoice number strictly scoped by companyId
      const year = new Date().getFullYear();
      const prefix = `INV-${year}-`;
      const lastInv = await tx.invoice.findFirst({
        where: { companyId, invoiceNumber: { startsWith: prefix } },
        orderBy: { createdAt: 'desc' },
        select: { invoiceNumber: true },
      });

      let nextSeq = 1;
      if (lastInv?.invoiceNumber) {
        const tail = lastInv.invoiceNumber.replace(prefix, '');
        const parsed = parseInt(tail, 10);
        if (!isNaN(parsed) && parsed >= 1) {
          nextSeq = parsed + 1;
        } else {
          const count = await tx.invoice.count({ where: { companyId } });
          nextSeq = count + 1;
        }
      }
      const invoiceNumber = `${prefix}${String(nextSeq).padStart(4, '0')}`;

      // Build line items & subtotal
      let subtotal = 0;
      const preparedItems: Array<{
        companyId: string;
        productId: string;
        productName: string;
        productSku: string;
        unit: string;
        quantity: number;
        unitPrice: number;
        costPrice: number;
        lineTotal: number;
      }> = [];

      for (const line of dto.items) {
        const prod = productMap.get(line.productId)!;
        const qty = this.roundQty(line.quantity);
        const unitPrice =
          line.unitPrice !== undefined && line.unitPrice !== null
            ? this.roundMoney(line.unitPrice)
            : this.roundMoney(Number(prod.sellingPrice || 0));
        if (unitPrice < 0) {
          throw new BadRequestException('Unit price cannot be negative.');
        }
        const lineTotal = this.roundMoney(qty * unitPrice);
        subtotal = this.roundMoney(subtotal + lineTotal);

        preparedItems.push({
          companyId,
          productId: prod.id,
          productName: prod.name,
          productSku: prod.sku,
          unit: prod.unit || 'Unit',
          quantity: qty,
          unitPrice,
          costPrice: this.roundMoney(Number(prod.costPrice || 0)),
          lineTotal,
        });
      }

      const discountAmount = this.roundMoney(dto.discountAmount ?? 0);
      if (discountAmount > subtotal) {
        throw new BadRequestException(
          'Discount amount cannot exceed invoice subtotal.',
        );
      }

      const taxPercent = this.roundMoney(dto.taxPercent ?? 0);
      const taxableAmount = this.roundMoney(Math.max(0, subtotal - discountAmount));
      const taxAmount = this.roundMoney(taxableAmount * (taxPercent / 100));
      const totalAmount = this.roundMoney(taxableAmount + taxAmount);

      let paidAmount = 0;
      if (targetStatus === 'PAID') {
        paidAmount = totalAmount;
      } else if (targetStatus === 'PARTIAL') {
        paidAmount = this.roundMoney(dto.paidAmount ?? 0);
        if (paidAmount <= 0 || paidAmount >= totalAmount) {
          throw new BadRequestException(
            'For PARTIAL status, paidAmount must be greater than 0 and less than totalAmount.',
          );
        }
      }

      // Atomically decrement finished product stock when issued/paid/partial
      if (shouldDeductStock) {
        for (const [pid, deductQty] of qtyByProduct.entries()) {
          const prod = productMap.get(pid)!;
          const prevStock = Number(prod.currentStock || 0);
          const newStock = this.roundQty(prevStock - deductQty);

          await tx.product.update({
            where: { id: pid },
            data: { currentStock: newStock },
          });

          await tx.stockMovement.create({
            data: {
              companyId,
              entityType: 'PRODUCT',
              movementType: 'OUTWARD',
              quantityDelta: -deductQty,
              previousStock: prevStock,
              remainingStock: newStock,
              unit: prod.unit || 'Unit',
              referenceNumber: invoiceNumber,
              notes: `Billed to ${dto.customerName.trim()} via ${invoiceNumber}`,
              createdByUserId: user.id,
              productId: prod.id,
            },
          });
        }
      }

      const now = new Date();
      const resolvedBillDate = this.parseBillDateInput(dto.billDate);
      const created = await tx.invoice.create({
        data: {
          companyId,
          invoiceNumber,
          customerName: dto.customerName.trim(),
          customerPhone: dto.customerPhone?.trim() || null,
          customerEmail: dto.customerEmail?.trim() || null,
          customerAddress: dto.customerAddress?.trim() || null,
          customerGstin: dto.customerGstin?.trim() || null,
          status: targetStatus,
          stockAdjusted: shouldDeductStock,
          subtotal,
          taxPercent,
          taxAmount,
          discountAmount,
          totalAmount,
          paidAmount,
          notes: dto.notes?.trim() || null,
          createdByUserId: user.id,
          billDate: resolvedBillDate,
          issuedAt: shouldDeductStock ? resolvedBillDate : null,
          paidAt: targetStatus === 'PAID' ? now : null,
          items: {
            create: preparedItems,
          },
        },
        include: {
          items: true,
        },
      });

      await tx.auditLog.create({
        data: {
          action: 'INVOICE_CREATED',
          module: 'BILLING',
          details: `Created invoice ${created.invoiceNumber} for ${created.customerName} [${created.status}] — Total: INR ${created.totalAmount}${
            shouldDeductStock ? ' (Finished product stock decremented)' : ''
          }`,
          movementType: shouldDeductStock ? 'OUTWARD' : 'STATUS_CHANGE',
          performedByRole: user.role || 'BILLING',
          userId: user.id || null,
          companyId,
        },
      });

      return created;
    });
  }

  async updateInvoiceStatus(
    user: BillingUserContext,
    id: string,
    dto: UpdateInvoiceStatusDto,
  ) {
    const companyId = this.requireCompanyId(user);
    const nextStatus = dto.status;

    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.invoice.findFirst({
        where: { id, companyId },
        include: { items: true },
      });

      if (!existing) {
        throw new NotFoundException(`Invoice ${id} not found for this company.`);
      }

      if (existing.status === 'CANCELLED' && nextStatus !== 'CANCELLED') {
        throw new BadRequestException(
          'Cancelled invoices cannot be reopened. Create a new invoice instead.',
        );
      }

      const now = new Date();
      let nextStockAdjusted = existing.stockAdjusted;

      // Restore stock atomically if transitioning from stock-deducted state to CANCELLED
      if (nextStatus === 'CANCELLED' && existing.stockAdjusted) {
        const claimed = await tx.invoice.updateMany({
          where: { id: existing.id, companyId, stockAdjusted: true },
          data: { stockAdjusted: false },
        });
        if (claimed.count === 0) {
          throw new BadRequestException(
            'Invoice stock was already restored by another operation.',
          );
        }

        const restoreByProd = new Map<string, number>();
        for (const item of existing.items) {
          restoreByProd.set(
            item.productId,
            this.roundQty((restoreByProd.get(item.productId) || 0) + item.quantity),
          );
        }

        for (const [pid, restoreQty] of restoreByProd.entries()) {
          const prod = await tx.product.findFirst({
            where: { id: pid, companyId },
          });
          if (!prod) continue;
          const prevStock = Number(prod.currentStock || 0);
          const newStock = this.roundQty(prevStock + restoreQty);

          await tx.product.update({
            where: { id: pid },
            data: { currentStock: newStock },
          });

          await tx.stockMovement.create({
            data: {
              companyId,
              entityType: 'PRODUCT',
              movementType: 'INWARD',
              quantityDelta: restoreQty,
              previousStock: prevStock,
              remainingStock: newStock,
              unit: prod.unit || 'Unit',
              referenceNumber: existing.invoiceNumber,
              notes: `Stock restored upon cancellation of ${existing.invoiceNumber}`,
              createdByUserId: user.id,
              productId: prod.id,
            },
          });
        }
        nextStockAdjusted = false;
      }

      // Deduct stock if DRAFT invoice transitions to ISSUED / PAID / PARTIAL
      if (
        nextStatus !== 'DRAFT' &&
        nextStatus !== 'CANCELLED' &&
        !existing.stockAdjusted
      ) {
        const deductByProd = new Map<string, number>();
        for (const item of existing.items) {
          deductByProd.set(
            item.productId,
            this.roundQty((deductByProd.get(item.productId) || 0) + item.quantity),
          );
        }

        for (const [pid, deductQty] of deductByProd.entries()) {
          const prod = await tx.product.findFirst({
            where: { id: pid, companyId },
          });
          if (!prod) {
            throw new BadRequestException(`Linked product ${pid} not found.`);
          }
          if (Number(prod.currentStock || 0) < deductQty) {
            throw new BadRequestException(
              `Insufficient stock for "${prod.name}" (${prod.sku}). Available: ${prod.currentStock} ${prod.unit}, Needed: ${deductQty} ${prod.unit}.`,
            );
          }

          const prevStock = Number(prod.currentStock || 0);
          const newStock = this.roundQty(prevStock - deductQty);

          await tx.product.update({
            where: { id: pid },
            data: { currentStock: newStock },
          });

          await tx.stockMovement.create({
            data: {
              companyId,
              entityType: 'PRODUCT',
              movementType: 'OUTWARD',
              quantityDelta: -deductQty,
              previousStock: prevStock,
              remainingStock: newStock,
              unit: prod.unit || 'Unit',
              referenceNumber: existing.invoiceNumber,
              notes: `Stock deducted upon issuing ${existing.invoiceNumber}`,
              createdByUserId: user.id,
              productId: prod.id,
            },
          });
        }
        nextStockAdjusted = true;
      }

      const totalAmount = Number(existing.totalAmount || 0);
      let nextPaidAmount = Number(existing.paidAmount || 0);

      if (nextStatus === 'PAID') {
        nextPaidAmount = totalAmount;
      } else if (nextStatus === 'PARTIAL') {
        nextPaidAmount = this.roundMoney(dto.paidAmount ?? existing.paidAmount ?? 0);
        if (nextPaidAmount <= 0 || nextPaidAmount >= totalAmount) {
          throw new BadRequestException(
            'Partial payment amount must be greater than 0 and less than totalAmount.',
          );
        }
      } else if (nextStatus === 'CANCELLED' || nextStatus === 'DRAFT') {
        nextPaidAmount = 0;
      } else if (dto.paidAmount !== undefined) {
        nextPaidAmount = this.roundMoney(
          Math.min(totalAmount, Math.max(0, dto.paidAmount)),
        );
      }

      const updated = await tx.invoice.update({
        where: { id: existing.id },
        data: {
          status: nextStatus,
          stockAdjusted: nextStockAdjusted,
          paidAmount: nextPaidAmount,
          notes:
            dto.notes !== undefined ? dto.notes.trim() || null : existing.notes,
          issuedAt:
            nextStatus !== 'DRAFT' && !existing.issuedAt
              ? now
              : existing.issuedAt,
          paidAt: nextStatus === 'PAID' ? now : existing.paidAt,
          cancelledAt: nextStatus === 'CANCELLED' ? now : existing.cancelledAt,
        },
        include: { items: true },
      });

      await tx.auditLog.create({
        data: {
          action: 'INVOICE_STATUS_UPDATED',
          module: 'BILLING',
          details: `Updated invoice ${updated.invoiceNumber} status: ${existing.status} -> ${updated.status} (Paid: INR ${updated.paidAmount}/${updated.totalAmount})`,
          movementType:
            nextStatus === 'CANCELLED' ? 'INWARD' : 'STATUS_CHANGE',
          performedByRole: user.role || 'BILLING',
          userId: user.id || null,
          companyId,
        },
      });

      return updated;
    });
  }
}
