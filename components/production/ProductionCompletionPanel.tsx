'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Play,
  CheckCircle2,
  Package,
  Boxes,
  AlertTriangle,
  AlertCircle,
  Loader2,
  Plus,
  X,
  ArrowDownRight,
  ArrowUpRight,
  RefreshCw,
  Factory,
  History,
} from 'lucide-react';

export interface BomComponent {
  id: string;
  rawMaterialId: string;
  name: string;
  materialCode: string;
  unit: string;
  availableStock: number;
  reorderLevel: number;
  rate: number;
  quantity: number;
  scrapFactor: number;
  lineCost: number;
}

export interface ProductionProduct {
  id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  currentStock: number;
  minStockLevel: number;
  costPrice: number;
  sellingPrice: number;
  bomComponents: BomComponent[];
}

export interface ProductionRawMaterial {
  id: string;
  materialCode: string;
  name: string;
  category: string;
  unit: string;
  currentStock: number;
  reorderLevel: number;
  rate: number;
}

export interface ProductionOrderItem {
  id: string;
  orderNumber: string;
  productId: string;
  plannedQuantity: number;
  completedQuantity: number;
  status: string;
  batchNumber?: string | null;
  lineId?: string | null;
  notes?: string | null;
  stockAdjusted: boolean;
  completedAt?: string | null;
  createdAt: string;
  product: ProductionProduct | null;
}

export interface StockMovementItem {
  id: string;
  entityType: 'RAW_MATERIAL' | 'PRODUCT';
  movementType: string;
  quantityDelta: number;
  previousStock: number;
  remainingStock: number;
  unit: string;
  referenceNumber?: string | null;
  notes?: string | null;
  createdAt: string;
  rawMaterial?: { name: string; materialCode: string } | null;
  product?: { name: string; sku: string } | null;
  productionOrder?: { orderNumber: string } | null;
}

interface CompletionResultSummary {
  message: string;
  product: {
    id: string;
    sku: string;
    name: string;
    unit: string;
    previousStock: number;
    addedQuantity: number;
    remainingStock: number;
  };
  rawMaterials: Array<{
    id: string;
    materialCode: string;
    name: string;
    unit: string;
    previousStock: number;
    deductedQuantity: number;
    remainingStock: number;
  }>;
}

interface ProductionCompletionPanelProps {
  companyName?: string;
  preselectedProductId?: string | null;
  onStockUpdated?: () => void;
}

export default function ProductionCompletionPanel({
  companyName = 'Manufacturing Enterprise',
  preselectedProductId = null,
  onStockUpdated,
}: ProductionCompletionPanelProps) {
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<ProductionOrderItem[]>([]);
  const [products, setProducts] = useState<ProductionProduct[]>([]);
  const [rawMaterials, setRawMaterials] = useState<ProductionRawMaterial[]>([]);
  const [movements, setMovements] = useState<StockMovementItem[]>([]);

  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [completionSummary, setCompletionSummary] = useState<CompletionResultSummary | null>(null);

  // Create Production Run Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newOrderProductId, setNewOrderProductId] = useState('');
  const [newOrderQty, setNewOrderQty] = useState('10');
  const [newOrderBatch, setNewOrderBatch] = useState('');
  const [newOrderLine, setNewOrderLine] = useState('Main Production Line');
  const [newOrderNotes, setNewOrderNotes] = useState('');
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);

  // Complete Production Modal (supports existing order OR direct quick-complete for a product)
  const [completingOrder, setCompletingOrder] = useState<ProductionOrderItem | null>(null);
  const [completingProduct, setCompletingProduct] = useState<ProductionProduct | null>(null);
  const [completedQtyInput, setCompletedQtyInput] = useState('1');
  const [targetReadyStatus, setTargetReadyStatus] = useState<'COMPLETED' | 'READY'>('COMPLETED');
  const [allowNegativeStock, setAllowNegativeStock] = useState(false);
  const [completionBatch, setCompletionBatch] = useState('');
  const [completionLine, setCompletionLine] = useState('');
  const [completionNotes, setCompletionNotes] = useState('');
  const [customConsumptions, setCustomConsumptions] = useState<Record<string, string>>({});
  const [isCompleting, setIsCompleting] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setFeedbackError(null);
    const token = localStorage.getItem('access_token');
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

    try {
      const res = await fetch(`${apiUrl}/production/overview`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Unable to load production overview.');
      }
      const data = await res.json();
      setOrders(Array.isArray(data.orders) ? data.orders : []);
      const prodList = Array.isArray(data.products) ? data.products : [];
      setProducts(prodList);
      setRawMaterials(Array.isArray(data.rawMaterials) ? data.rawMaterials : []);
      setMovements(Array.isArray(data.movements) ? data.movements : []);

      if (!newOrderProductId && prodList.length > 0) {
        setNewOrderProductId(prodList[0].id);
      }
    } catch (err: any) {
      setFeedbackError(err.message || 'Network error loading production runs.');
    } finally {
      setLoading(false);
    }
  }, [newOrderProductId]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const recalcConsumptionsForQty = (product: ProductionProduct | null, qtyStr: string) => {
    const qty = Math.max(0, parseFloat(qtyStr) || 0);
    const next: Record<string, string> = {};
    if (product?.bomComponents) {
      for (const comp of product.bomComponents) {
        const needed = Number(
          (comp.quantity * (1 + (comp.scrapFactor || 0)) * qty).toFixed(4),
        );
        next[comp.rawMaterialId] = String(needed);
      }
    }
    setCustomConsumptions(next);
  };

  const openCompleteOrderModal = (order: ProductionOrderItem) => {
    setCompletingOrder(order);
    setCompletingProduct(order.product);
    const initialQty = String(order.plannedQuantity || 1);
    setCompletedQtyInput(initialQty);
    setTargetReadyStatus('COMPLETED');
    setAllowNegativeStock(false);
    setCompletionBatch(order.batchNumber || '');
    setCompletionLine(order.lineId || 'Main Production Line');
    setCompletionNotes('');
    recalcConsumptionsForQty(order.product, initialQty);
    setFeedbackError(null);
  };

  const openDirectCompleteModal = useCallback((product: ProductionProduct) => {
    setCompletingOrder(null);
    setCompletingProduct(product);
    const initialQty = '1';
    setCompletedQtyInput(initialQty);
    setTargetReadyStatus('COMPLETED');
    setAllowNegativeStock(false);
    setCompletionBatch(`BATCH-${Date.now().toString().slice(-5)}`);
    setCompletionLine('Main Production Line');
    setCompletionNotes('');
    recalcConsumptionsForQty(product, initialQty);
    setFeedbackError(null);
  }, []);

  useEffect(() => {
    if (preselectedProductId && products.length > 0) {
      const target = products.find((p) => p.id === preselectedProductId);
      if (target) {
        openDirectCompleteModal(target);
      }
    }
  }, [preselectedProductId, products, openDirectCompleteModal]);

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrderProductId) return;
    const qty = parseFloat(newOrderQty);
    if (isNaN(qty) || qty <= 0) {
      setFeedbackError('Planned quantity must be greater than 0.');
      return;
    }

    setIsCreatingOrder(true);
    setFeedbackError(null);
    const token = localStorage.getItem('access_token');
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

    try {
      const res = await fetch(`${apiUrl}/production`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          productId: newOrderProductId,
          plannedQuantity: qty,
          batchNumber: newOrderBatch.trim() || undefined,
          lineId: newOrderLine.trim() || undefined,
          notes: newOrderNotes.trim() || undefined,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to create production order.');
      }
      setIsCreateModalOpen(false);
      setNewOrderQty('10');
      setNewOrderBatch('');
      setNewOrderNotes('');
      await loadOverview();
      onStockUpdated?.();
    } catch (err: any) {
      setFeedbackError(err.message || 'Error creating production run.');
    } finally {
      setIsCreatingOrder(false);
    }
  };

  const handleSubmitCompletion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!completingProduct && !completingOrder) return;

    const completedQty = parseFloat(completedQtyInput);
    if (isNaN(completedQty) || completedQty <= 0) {
      setFeedbackError('Completed quantity must be greater than 0.');
      return;
    }

    const activeProduct = completingOrder?.product || completingProduct;
    const consumptions = (activeProduct?.bomComponents || []).map((c) => ({
      rawMaterialId: c.rawMaterialId,
      quantity: Math.max(0, parseFloat(customConsumptions[c.rawMaterialId] || '0') || 0),
    }));

    setIsCompleting(true);
    setFeedbackError(null);
    const token = localStorage.getItem('access_token');
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

    try {
      const endpoint = completingOrder
        ? `${apiUrl}/production/${completingOrder.id}/complete`
        : `${apiUrl}/production/complete-product`;

      const payload = completingOrder
        ? {
            completedQuantity: completedQty,
            status: targetReadyStatus,
            allowNegativeStock,
            consumptions: consumptions.length > 0 ? consumptions : undefined,
            batchNumber: completionBatch.trim() || undefined,
            lineId: completionLine.trim() || undefined,
            notes: completionNotes.trim() || undefined,
          }
        : {
            productId: completingProduct!.id,
            completedQuantity: completedQty,
            allowNegativeStock,
            consumptions: consumptions.length > 0 ? consumptions : undefined,
            batchNumber: completionBatch.trim() || undefined,
            lineId: completionLine.trim() || undefined,
            notes: completionNotes.trim() || undefined,
          };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          Array.isArray(data.message) ? data.message.join(', ') : data.message || 'Failed to complete production.',
        );
      }

      setCompletionSummary({
        message: data.message,
        product: data.product,
        rawMaterials: data.rawMaterials || [],
      });
      setCompletingOrder(null);
      setCompletingProduct(null);
      await loadOverview();
      onStockUpdated?.();
    } catch (err: any) {
      setFeedbackError(err.message || 'Error completing production run.');
    } finally {
      setIsCompleting(false);
    }
  };

  const activeModalProduct = completingOrder?.product || completingProduct;
  const rawMaterialStockMap = useMemo(() => {
    const map = new Map<string, ProductionRawMaterial>();
    for (const rm of rawMaterials) {
      map.set(rm.id, rm);
    }
    return map;
  }, [rawMaterials]);

  const modalShortageCount = useMemo(() => {
    if (!activeModalProduct) return 0;
    let shortages = 0;
    for (const comp of activeModalProduct.bomComponents || []) {
      const rmLive = rawMaterialStockMap.get(comp.rawMaterialId);
      const avail = rmLive ? rmLive.currentStock : comp.availableStock;
      const used = parseFloat(customConsumptions[comp.rawMaterialId] || '0') || 0;
      if (avail < used) shortages++;
    }
    return shortages;
  }, [activeModalProduct, rawMaterialStockMap, customConsumptions]);

  const recentlyAdjustedRmIds = useMemo(
    () => new Set((completionSummary?.rawMaterials || []).map((r) => r.id)),
    [completionSummary],
  );

  return (
    <div className="space-y-4">
      {/* Header & Primary Actions */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Factory className="w-4 h-4 text-emerald-600" />
            <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
              Production Runs &amp; Automated Stock Adjustment
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Marking a product&apos;s production run as <strong>Completed / Ready</strong> atomically deducts consumed BOM raw materials and adds finished units to product stock for <strong>{companyName}</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadOverview}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            disabled={products.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Production Run</span>
          </button>
        </div>
      </div>

      {/* Feedback & Completion Receipt Banner */}
      {feedbackError && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-300 flex items-center justify-between text-xs font-semibold">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{feedbackError}</span>
          </div>
          <button type="button" onClick={() => setFeedbackError(null)} className="font-bold hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {completionSummary && (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-bold text-xs sm:text-sm">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{completionSummary.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setCompletionSummary(null)}
              className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-900/60">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-600 mb-1">
                Finished Product Added (+)
              </div>
              <div className="flex items-center justify-between font-bold text-slate-900 dark:text-white">
                <span>
                  {completionSummary.product.name} ({completionSummary.product.sku})
                </span>
                <span className="font-mono text-emerald-600">
                  +{completionSummary.product.addedQuantity} {completionSummary.product.unit}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mt-1 font-mono">
                Previous: {completionSummary.product.previousStock} &rarr;{' '}
                <strong className="text-slate-900 dark:text-white">
                  Updated Stock: {completionSummary.product.remainingStock} {completionSummary.product.unit}
                </strong>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/60">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-600 mb-1">
                Raw Materials Deducted (-) &amp; Remaining Balance
              </div>
              {completionSummary.rawMaterials.length === 0 ? (
                <div className="text-slate-500">No BOM raw materials linked to this product.</div>
              ) : (
                <div className="space-y-1">
                  {completionSummary.rawMaterials.map((rm) => (
                    <div key={rm.id} className="flex items-center justify-between gap-2 font-mono text-[11px]">
                      <span className="font-sans font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {rm.name}
                      </span>
                      <span className="shrink-0">
                        <span className="text-rose-600 font-bold">-{rm.deductedQuantity}</span>{' '}
                        <span className="text-slate-400">
                          (Rem:{' '}
                          <strong className="text-slate-900 dark:text-white">
                            {rm.remainingStock} {rm.unit}
                          </strong>
                          )
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Section 1: Production Orders / Runs Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
        <div className="p-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Production Orders &amp; Quick Product Completion
          </h3>
          <span className="text-[11px] font-semibold text-slate-500">
            {orders.length} Run(s) &bull; {products.length} Product SKU(s)
          </span>
        </div>

        {loading ? (
          <div className="p-6 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
            <span>Loading production schedule and stock balances...</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-2.5 px-3">Run # / Batch</th>
                  <th className="py-2.5 px-3">Product SKU</th>
                  <th className="py-2.5 px-3">BOM Inputs (Per Unit)</th>
                  <th className="py-2.5 px-3 text-right">Planned / Completed</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-5 px-3 text-center text-slate-500">
                      No queued production runs yet. Click <strong>&quot;New Production Run&quot;</strong> above or complete directly on a product below.
                    </td>
                  </tr>
                ) : (
                  orders.map((order) => {
                    const isSettled =
                      order.stockAdjusted ||
                      order.status === 'COMPLETED' ||
                      order.status === 'READY';
                    return (
                      <tr key={order.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                        <td className="py-2.5 px-3">
                          <div className="font-mono font-bold text-blue-600">{order.orderNumber}</div>
                          <div className="text-[11px] text-slate-400">
                            {order.batchNumber || 'Batch'} &bull; {order.lineId || 'Line 1'}
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {order.product?.name || 'Product'}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            {order.product?.sku} &bull; Stock: {order.product?.currentStock ?? 0}{' '}
                            {order.product?.unit}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-[11px] text-slate-600 dark:text-slate-300">
                          {order.product?.bomComponents && order.product.bomComponents.length > 0 ? (
                            <div className="space-y-0.5">
                              {order.product.bomComponents.map((b) => (
                                <div key={b.id || b.rawMaterialId}>
                                  {b.name}: <strong>{b.quantity}</strong> {b.unit}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span className="text-slate-400">No BOM links</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold">
                          <div>
                            {order.plannedQuantity} {order.product?.unit}
                          </div>
                          {isSettled && (
                            <div className="text-emerald-600 text-[11px]">
                              Completed: {order.completedQuantity} {order.product?.unit}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                              isSettled
                                ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                                : 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
                            }`}
                          >
                            {order.status}
                          </span>
                          {order.stockAdjusted && (
                            <div className="text-[10px] text-emerald-600 font-semibold mt-0.5">
                              Stock Settled
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          {isSettled ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Settled</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openCompleteOrderModal(order)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm"
                            >
                              <Play className="w-3 h-3" />
                              <span>Mark Ready / Complete</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Section 2: Live Remaining Balances Side-by-Side (Raw Materials vs Finished Products) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Raw Materials Remaining Balance */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
          <div className="p-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Boxes className="w-4 h-4 text-amber-600" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Raw Materials Remaining Balance
              </h3>
            </div>
            <span className="text-[11px] font-semibold text-slate-400">
              {rawMaterials.length} item(s)
            </span>
          </div>
          <div className="overflow-x-auto max-h-72 overflow-y-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[10px] font-extrabold uppercase text-slate-500">
                <tr>
                  <th className="py-2 px-3">Material</th>
                  <th className="py-2 px-3 text-right">Remaining Stock</th>
                  <th className="py-2 px-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {rawMaterials.map((rm) => {
                  const isLow = rm.currentStock < rm.reorderLevel;
                  const wasJustAdjusted = recentlyAdjustedRmIds.has(rm.id);
                  return (
                    <tr
                      key={rm.id}
                      className={
                        wasJustAdjusted
                          ? 'bg-amber-50/70 dark:bg-amber-950/20'
                          : 'hover:bg-slate-50/50 dark:hover:bg-slate-800/40'
                      }
                    >
                      <td className="py-2 px-3">
                        <div className="font-bold text-slate-900 dark:text-white">{rm.name}</div>
                        <div className="text-[10px] font-mono text-slate-400">{rm.materialCode}</div>
                      </td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                        {rm.currentStock.toLocaleString()} {rm.unit}
                      </td>
                      <td className="py-2 px-3 text-right">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isLow
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                              : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                          }`}
                        >
                          {isLow ? 'LOW_STOCK' : 'IN_STOCK'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Finished Products Updated Stock Balance */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
          <div className="p-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Finished Products Stock Balance
              </h3>
            </div>
            <span className="text-[11px] font-semibold text-slate-400">
              {products.length} SKU(s)
            </span>
          </div>
          <div className="overflow-x-auto max-h-72 overflow-y-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[10px] font-extrabold uppercase text-slate-500">
                <tr>
                  <th className="py-2 px-3">Product SKU</th>
                  <th className="py-2 px-3 text-right">Updated Stock</th>
                  <th className="py-2 px-3 text-right">Quick Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {products.map((prod) => {
                  const wasJustUpdated = completionSummary?.product?.id === prod.id;
                  return (
                    <tr
                      key={prod.id}
                      className={
                        wasJustUpdated
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/20'
                          : 'hover:bg-slate-50/50 dark:hover:bg-slate-800/40'
                      }
                    >
                      <td className="py-2 px-3">
                        <div className="font-bold text-slate-900 dark:text-white">{prod.name}</div>
                        <div className="text-[10px] font-mono text-slate-400">
                          {prod.sku} &bull; {prod.bomComponents?.length || 0} BOM item(s)
                        </div>
                      </td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        {prod.currentStock.toLocaleString()} {prod.unit}
                      </td>
                      <td className="py-2 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => openDirectCompleteModal(prod)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 text-emerald-800 dark:text-emerald-300 font-bold text-[11px]"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Complete Run</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Section 3: Stock Movement Ledger (Consumption & Output History) */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
        <div className="p-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Raw Material Consumption &amp; Production Output Ledger
            </h3>
          </div>
          <span className="text-[11px] font-semibold text-slate-400">
            Latest {movements.length} movement(s)
          </span>
        </div>

        <div className="overflow-x-auto max-h-72 overflow-y-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[10px] font-extrabold uppercase text-slate-500">
              <tr>
                <th className="py-2 px-3">Type</th>
                <th className="py-2 px-3">Item</th>
                <th className="py-2 px-3">Run Ref</th>
                <th className="py-2 px-3 text-right">Delta</th>
                <th className="py-2 px-3 text-right">Previous &rarr; Remaining</th>
                <th className="py-2 px-3 text-right">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {movements.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-5 px-3 text-center text-slate-500">
                    No production stock movements recorded yet. Complete a production run to log raw material deductions and finished goods additions.
                  </td>
                </tr>
              ) : (
                movements.map((mv) => {
                  const isAddition = mv.quantityDelta > 0;
                  const itemLabel =
                    mv.entityType === 'PRODUCT'
                      ? `${mv.product?.name || 'Product'} (${mv.product?.sku || ''})`
                      : `${mv.rawMaterial?.name || 'Raw Material'} (${mv.rawMaterial?.materialCode || ''})`;
                  return (
                    <tr key={mv.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                      <td className="py-2 px-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                            isAddition
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                          }`}
                        >
                          {isAddition ? (
                            <ArrowUpRight className="w-3 h-3" />
                          ) : (
                            <ArrowDownRight className="w-3 h-3" />
                          )}
                          <span>{mv.entityType === 'PRODUCT' ? 'FG ADDED' : 'RM USED'}</span>
                        </span>
                      </td>
                      <td className="py-2 px-3 font-semibold text-slate-900 dark:text-white">
                        {itemLabel}
                      </td>
                      <td className="py-2 px-3 font-mono text-slate-500">
                        {mv.referenceNumber || mv.productionOrder?.orderNumber || '-'}
                      </td>
                      <td
                        className={`py-2 px-3 text-right font-mono font-bold ${
                          isAddition ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {isAddition ? `+${mv.quantityDelta}` : mv.quantityDelta} {mv.unit}
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-slate-600 dark:text-slate-300">
                        {mv.previousStock} &rarr;{' '}
                        <strong className="text-slate-900 dark:text-white">
                          {mv.remainingStock} {mv.unit}
                        </strong>
                      </td>
                      <td className="py-2 px-3 text-right text-slate-400">
                        {new Date(mv.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal 1: Create Planned Production Order */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xl p-4 space-y-3.5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Plus className="w-4 h-4 text-blue-600" />
                <h3 className="text-base font-bold">New Production Order / Run</h3>
              </div>
              <button type="button" onClick={() => setIsCreateModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            <form onSubmit={handleCreateOrder} className="space-y-3">
              <div>
                <label className="block text-xs font-bold mb-1">Finished Product *</label>
                <select
                  value={newOrderProductId}
                  onChange={(e) => setNewOrderProductId(e.target.value)}
                  required
                  className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-semibold"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku}) — Stock: {p.currentStock} {p.unit}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">Planned Quantity *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={newOrderQty}
                    onChange={(e) => setNewOrderQty(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Batch Number</label>
                  <input
                    type="text"
                    value={newOrderBatch}
                    onChange={(e) => setNewOrderBatch(e.target.value)}
                    placeholder="Auto-generated if blank"
                    className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Production Line</label>
                <input
                  type="text"
                  value={newOrderLine}
                  onChange={(e) => setNewOrderLine(e.target.value)}
                  className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Notes</label>
                <input
                  type="text"
                  value={newOrderNotes}
                  onChange={(e) => setNewOrderNotes(e.target.value)}
                  placeholder="Shift instruction or customer order reference"
                  className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg border text-xs font-bold text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingOrder}
                  className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-bold"
                >
                  {isCreatingOrder ? 'Creating...' : 'Schedule Run'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Mark Ready / Complete Production & Stock Preview */}
      {activeModalProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xl p-4 space-y-3.5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <div>
                  <h3 className="text-base font-bold">
                    Mark Ready / Complete Production — {activeModalProduct.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {completingOrder
                      ? `Run Run ${completingOrder.orderNumber} (${activeModalProduct.sku})`
                      : `Direct Completion for SKU ${activeModalProduct.sku}`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCompletingOrder(null);
                  setCompletingProduct(null);
                }}
              >
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            <form onSubmit={handleSubmitCompletion} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">
                    Completed Quantity ({activeModalProduct.unit}) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={completedQtyInput}
                    onChange={(e) => {
                      setCompletedQtyInput(e.target.value);
                      recalcConsumptionsForQty(activeModalProduct, e.target.value);
                    }}
                    className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Completion Status</label>
                  <select
                    value={targetReadyStatus}
                    onChange={(e) => setTargetReadyStatus(e.target.value as 'COMPLETED' | 'READY')}
                    className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-bold"
                  >
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="READY">READY</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Projected Product Stock (+)</label>
                  <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-mono font-bold text-emerald-700 dark:text-emerald-300">
                    {activeModalProduct.currentStock} + {parseFloat(completedQtyInput) || 0} ={' '}
                    {(activeModalProduct.currentStock + (parseFloat(completedQtyInput) || 0)).toLocaleString()}{' '}
                    {activeModalProduct.unit}
                  </div>
                </div>
              </div>

              {/* Raw Materials Deduction Breakdown Preview */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="p-2.5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs font-bold">
                  <span>Raw Materials to Deduct (-)</span>
                  <span className="text-[11px] text-slate-500">BOM Qty &times; (1 + Scrap) &times; Completed Qty</span>
                </div>
                {(!activeModalProduct.bomComponents || activeModalProduct.bomComponents.length === 0) ? (
                  <div className="p-3 text-xs text-slate-500">
                    No BOM raw materials are linked to this product yet. Completing this run will add{' '}
                    <strong>{parseFloat(completedQtyInput) || 0} {activeModalProduct.unit}</strong> directly to product stock without raw material deductions.
                  </div>
                ) : (
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50/70 dark:bg-slate-800/30 text-[10px] uppercase text-slate-500 font-bold">
                      <tr>
                        <th className="py-2 px-2.5">Raw Material</th>
                        <th className="py-2 px-2.5 text-right">Available</th>
                        <th className="py-2 px-2.5 text-right">Deduct Qty</th>
                        <th className="py-2 px-2.5 text-right">Remaining After</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {activeModalProduct.bomComponents.map((comp) => {
                        const liveRm = rawMaterialStockMap.get(comp.rawMaterialId);
                        const avail = liveRm ? liveRm.currentStock : comp.availableStock;
                        const deductVal = parseFloat(customConsumptions[comp.rawMaterialId] || '0') || 0;
                        const projectedRemaining = Number((avail - deductVal).toFixed(4));
                        const isShort = projectedRemaining < 0;
                        return (
                          <tr key={comp.rawMaterialId} className={isShort ? 'bg-rose-50/60 dark:bg-rose-950/20' : ''}>
                            <td className="py-2 px-2.5">
                              <div className="font-bold text-slate-900 dark:text-white">{comp.name}</div>
                              <div className="text-[10px] font-mono text-slate-400">
                                {comp.materialCode} &bull; {comp.quantity} {comp.unit}/unit
                              </div>
                            </td>
                            <td className="py-2 px-2.5 text-right font-mono">
                              {avail} {comp.unit}
                            </td>
                            <td className="py-2 px-2.5 text-right">
                              <input
                                type="number"
                                step="0.0001"
                                min="0"
                                value={customConsumptions[comp.rawMaterialId] ?? '0'}
                                onChange={(e) =>
                                  setCustomConsumptions((prev) => ({
                                    ...prev,
                                    [comp.rawMaterialId]: e.target.value,
                                  }))
                                }
                                className="w-24 p-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-right font-mono text-xs font-bold"
                              />
                            </td>
                            <td
                              className={`py-2 px-2.5 text-right font-mono font-bold ${
                                isShort ? 'text-rose-600' : 'text-emerald-600'
                              }`}
                            >
                              {projectedRemaining} {comp.unit}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>

              {modalShortageCount > 0 && (
                <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 space-y-2">
                  <div className="flex items-center gap-2 font-bold">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>
                      {modalShortageCount} raw material(s) have insufficient stock for this quantity.
                    </span>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={allowNegativeStock}
                      onChange={(e) => setAllowNegativeStock(e.target.checked)}
                      className="rounded border-rose-300"
                    />
                    <span>Allow negative raw material stock override (not recommended unless emergency dispatch)</span>
                  </label>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">Batch Number</label>
                  <input
                    type="text"
                    value={completionBatch}
                    onChange={(e) => setCompletionBatch(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Notes</label>
                  <input
                    type="text"
                    value={completionNotes}
                    onChange={(e) => setCompletionNotes(e.target.value)}
                    placeholder="Completion / quality clearance note"
                    className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setCompletingOrder(null);
                    setCompletingProduct(null);
                  }}
                  className="px-3 py-1.5 rounded-lg border text-xs font-bold text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCompleting}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold shadow"
                >
                  {isCompleting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  <span>{isCompleting ? 'Processing Transaction...' : 'Confirm Ready & Update Stock'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
