'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Receipt,
  Plus,
  Search,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  X,
  Trash2,
  Printer,
  Eye,
  CreditCard,
  Ban,
  Package,
  DollarSign,
  Clock,
  FileText,
} from 'lucide-react';
import { UserPayload } from '../../../types/auth';

interface BillableProduct {
  id: string;
  sku: string;
  name: string;
  category: string;
  costPrice: number;
  sellingPrice: number;
  unit: string;
  currentStock: number;
  minStockLevel: number;
  hsnCode?: string | null;
  status: string;
}

interface InvoiceItemRow {
  id: string;
  productId: string;
  productName: string;
  productSku: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  costPrice: number;
  lineTotal: number;
}

interface InvoiceRecord {
  id: string;
  companyId: string;
  invoiceNumber: string;
  customerName: string;
  customerPhone?: string | null;
  customerEmail?: string | null;
  customerAddress?: string | null;
  customerGstin?: string | null;
  status: 'DRAFT' | 'ISSUED' | 'PAID' | 'PARTIAL' | 'CANCELLED' | string;
  stockAdjusted: boolean;
  subtotal: number;
  taxPercent: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  paidAmount: number;
  notes?: string | null;
  billDate?: string | null;
  issuedAt?: string | null;
  paidAt?: string | null;
  cancelledAt?: string | null;
  createdAt: string;
  items: InvoiceItemRow[];
}

interface BillingSummary {
  totalCount: number;
  totalBilled: number;
  totalPaid: number;
  totalPending: number;
  paidCount: number;
  pendingCount: number;
}

interface DraftLine {
  productId: string;
  quantity: string;
  unitPrice: string;
}

const STATUS_BADGE: Record<string, string> = {
  DRAFT: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  ISSUED: 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300',
  PARTIAL: 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300',
  PAID: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300',
  CANCELLED: 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300',
};

export default function BillingPage() {
  const [currentUser, setCurrentUser] = useState<UserPayload | null>(null);
  const [products, setProducts] = useState<BillableProduct[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [summary, setSummary] = useState<BillingSummary>({
    totalCount: 0,
    totalBilled: 0,
    totalPaid: 0,
    totalPending: 0,
    paidCount: 0,
    pendingCount: 0,
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [billNumberFilter, setBillNumberFilter] = useState<string>('');
  const [customerNameFilter, setCustomerNameFilter] = useState<string>('');
  const [mobileFilter, setMobileFilter] = useState<string>('');
  const [billDateFilter, setBillDateFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  // Create Bill / Invoice Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [billDateInput, setBillDateInput] = useState<string>(
    () => new Date().toISOString().slice(0, 10),
  );
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [customerEmail, setCustomerEmail] = useState<string>('');
  const [customerGstin, setCustomerGstin] = useState<string>('');
  const [customerAddress, setCustomerAddress] = useState<string>('');
  const [taxPercentInput, setTaxPercentInput] = useState<string>('18');
  const [discountInput, setDiscountInput] = useState<string>('0');
  const [initialStatus, setInitialStatus] = useState<'DRAFT' | 'ISSUED' | 'PAID' | 'PARTIAL'>('ISSUED');
  const [initialPaidInput, setInitialPaidInput] = useState<string>('0');
  const [invoiceNotes, setInvoiceNotes] = useState<string>('');
  const [draftLines, setDraftLines] = useState<DraftLine[]>([
    { productId: '', quantity: '1', unitPrice: '0' },
  ]);
  const [isSubmittingInvoice, setIsSubmittingInvoice] = useState<boolean>(false);

  // View Receipt / Print Modal State
  const [viewingInvoice, setViewingInvoice] = useState<InvoiceRecord | null>(null);

  // Partial Payment / Status Modal State
  const [statusModalInvoice, setStatusModalInvoice] = useState<InvoiceRecord | null>(null);
  const [targetModalStatus, setTargetModalStatus] = useState<'PAID' | 'PARTIAL' | 'ISSUED' | 'CANCELLED'>('PAID');
  const [partialPayInput, setPartialPayInput] = useState<string>('');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<boolean>(false);

  useEffect(() => {
    const raw = localStorage.getItem('auth_user');
    if (raw) {
      try {
        setCurrentUser(JSON.parse(raw));
      } catch {
        setCurrentUser(null);
      }
    }
  }, []);

  const fetchBillingData = useCallback(async () => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      setIsLoading(false);
      return;
    }

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      if (billNumberFilter.trim()) params.set('billNumber', billNumberFilter.trim());
      if (customerNameFilter.trim()) params.set('customerName', customerNameFilter.trim());
      if (mobileFilter.trim()) params.set('mobile', mobileFilter.trim());
      if (billDateFilter.trim()) params.set('date', billDateFilter.trim());

      const [invRes, prodRes] = await Promise.all([
        fetch(`${apiUrl}/billing/invoices?${params.toString()}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${apiUrl}/billing/products`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (invRes.ok) {
        const data = await invRes.json();
        setInvoices(Array.isArray(data?.invoices) ? data.invoices : []);
        if (data?.summary) setSummary(data.summary);
      } else {
        const err = await invRes.json().catch(() => ({}));
        setFeedbackError(err.message || 'Unable to load billing invoices.');
      }

      if (prodRes.ok) {
        const prods = await prodRes.json();
        setProducts(Array.isArray(prods) ? prods : []);
      }
    } catch {
      setFeedbackError('Network error loading billing workspace.');
    } finally {
      setIsLoading(false);
    }
  }, [
    statusFilter,
    billNumberFilter,
    customerNameFilter,
    mobileFilter,
    billDateFilter,
  ]);

  const handleClearFilters = () => {
    setBillNumberFilter('');
    setCustomerNameFilter('');
    setMobileFilter('');
    setBillDateFilter('');
    setStatusFilter('ALL');
  };

  const hasActiveFilters = Boolean(
    billNumberFilter.trim() ||
      customerNameFilter.trim() ||
      mobileFilter.trim() ||
      billDateFilter.trim() ||
      statusFilter !== 'ALL',
  );

  const groupedInvoicesByDate = useMemo(() => {
    const groups = new Map<
      string,
      { dateKey: string; dateLabel: string; items: InvoiceRecord[]; dayTotal: number }
    >();

    for (const inv of invoices) {
      const rawDate = inv.billDate || inv.issuedAt || inv.createdAt;
      const dt = new Date(rawDate);
      const dateKey = !isNaN(dt.getTime())
        ? dt.toISOString().slice(0, 10)
        : 'Unknown';
      const dateLabel = !isNaN(dt.getTime())
        ? dt.toLocaleDateString('en-US', {
            weekday: 'short',
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            timeZone: 'UTC',
          })
        : 'Unknown Date';

      if (!groups.has(dateKey)) {
        groups.set(dateKey, { dateKey, dateLabel, items: [], dayTotal: 0 });
      }
      const g = groups.get(dateKey)!;
      g.items.push(inv);
      if (inv.status !== 'CANCELLED' && inv.status !== 'DRAFT') {
        g.dayTotal += Number(inv.totalAmount || 0);
      }
    }

    return Array.from(groups.values());
  }, [invoices]);

  useEffect(() => {
    fetchBillingData();
  }, [fetchBillingData]);

  const productMap = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products],
  );

  // Live totals calculation for Create Invoice modal
  const liveTotals = useMemo(() => {
    let subtotal = 0;
    const qtyByProd = new Map<string, number>();

    for (const line of draftLines) {
      const qty = Math.max(0, parseFloat(line.quantity || '0') || 0);
      const price = Math.max(0, parseFloat(line.unitPrice || '0') || 0);
      subtotal += qty * price;
      if (line.productId) {
        qtyByProd.set(line.productId, (qtyByProd.get(line.productId) || 0) + qty);
      }
    }

    subtotal = Math.round(subtotal * 100) / 100;
    const discount = Math.max(0, parseFloat(discountInput || '0') || 0);
    const taxable = Math.max(0, subtotal - discount);
    const taxPct = Math.max(0, Math.min(100, parseFloat(taxPercentInput || '0') || 0));
    const taxAmt = Math.round(taxable * (taxPct / 100) * 100) / 100;
    const grandTotal = Math.round((taxable + taxAmt) * 100) / 100;

    const stockErrors: string[] = [];
    if (initialStatus !== 'DRAFT') {
      for (const [pid, reqQty] of qtyByProd.entries()) {
        const prod = productMap.get(pid);
        if (prod && reqQty > Number(prod.currentStock || 0)) {
          stockErrors.push(
            `${prod.name} (${prod.sku}): requested ${reqQty} ${prod.unit}, available ${prod.currentStock} ${prod.unit}`,
          );
        }
      }
    }

    return {
      subtotal,
      discount,
      taxable,
      taxPct,
      taxAmt,
      grandTotal,
      stockErrors,
    };
  }, [draftLines, discountInput, taxPercentInput, initialStatus, productMap]);

  const openCreateModal = () => {
    const firstProd = products[0];
    setBillDateInput(new Date().toISOString().slice(0, 10));
    setCustomerName('');
    setCustomerPhone('');
    setCustomerEmail('');
    setCustomerGstin('');
    setCustomerAddress('');
    setTaxPercentInput('18');
    setDiscountInput('0');
    setInitialStatus('ISSUED');
    setInitialPaidInput('0');
    setInvoiceNotes('');
    setDraftLines([
      {
        productId: firstProd?.id || '',
        quantity: '1',
        unitPrice: firstProd ? String(Number(firstProd.sellingPrice || 0)) : '0',
      },
    ]);
    setFeedbackError(null);
    setIsCreateModalOpen(true);
  };

  const handleSelectProductForLine = (index: number, productId: string) => {
    const prod = productMap.get(productId);
    setDraftLines((prev) =>
      prev.map((line, i) =>
        i === index
          ? {
              ...line,
              productId,
              unitPrice: prod ? String(Number(prod.sellingPrice || 0)) : '0',
            }
          : line,
      ),
    );
  };

  const handleAddLine = () => {
    const firstProd = products[0];
    setDraftLines((prev) => [
      ...prev,
      {
        productId: firstProd?.id || '',
        quantity: '1',
        unitPrice: firstProd ? String(Number(firstProd.sellingPrice || 0)) : '0',
      },
    ]);
  };

  const handleRemoveLine = (index: number) => {
    if (draftLines.length <= 1) return;
    setDraftLines((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      setFeedbackError('Customer Name is required.');
      return;
    }

    const validItems = draftLines
      .filter((l) => l.productId && (parseFloat(l.quantity) || 0) > 0)
      .map((l) => ({
        productId: l.productId,
        quantity: parseFloat(l.quantity),
        unitPrice: parseFloat(l.unitPrice || '0'),
      }));

    if (validItems.length === 0) {
      setFeedbackError('Add at least one valid product line item with quantity > 0.');
      return;
    }

    if (liveTotals.stockErrors.length > 0) {
      setFeedbackError(`Insufficient stock: ${liveTotals.stockErrors[0]}`);
      return;
    }

    if (liveTotals.discount > liveTotals.subtotal) {
      setFeedbackError('Discount amount cannot exceed subtotal.');
      return;
    }

    const token = localStorage.getItem('access_token');
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
    setIsSubmittingInvoice(true);
    setFeedbackError(null);

    try {
      const payload: Record<string, any> = {
        billDate: billDateInput || undefined,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim() || undefined,
        customerEmail: customerEmail.trim() || undefined,
        customerGstin: customerGstin.trim() || undefined,
        customerAddress: customerAddress.trim() || undefined,
        taxPercent: liveTotals.taxPct,
        discountAmount: liveTotals.discount,
        status: initialStatus,
        notes: invoiceNotes.trim() || undefined,
        items: validItems,
      };
      if (initialStatus === 'PARTIAL') {
        payload.paidAmount = parseFloat(initialPaidInput || '0');
      }

      const res = await fetch(`${apiUrl}/billing/invoices`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setFeedbackError(err.message || 'Failed to create invoice.');
        return;
      }

      const created: InvoiceRecord = await res.json();
      setFeedbackSuccess(
        `Invoice ${created.invoiceNumber} created for ${created.customerName} (₹${Number(created.totalAmount).toLocaleString()}).${
          created.stockAdjusted ? ' Finished product stock updated.' : ''
        }`,
      );
      setIsCreateModalOpen(false);
      setViewingInvoice(created);
      fetchBillingData();
    } catch {
      setFeedbackError('Network error saving invoice.');
    } finally {
      setIsSubmittingInvoice(false);
    }
  };

  const openStatusActionModal = (
    inv: InvoiceRecord,
    nextStatus: 'PAID' | 'PARTIAL' | 'ISSUED' | 'CANCELLED',
  ) => {
    setStatusModalInvoice(inv);
    setTargetModalStatus(nextStatus);
    setPartialPayInput(
      nextStatus === 'PARTIAL'
        ? String(inv.paidAmount > 0 ? inv.paidAmount : Math.round(inv.totalAmount / 2))
        : '',
    );
    setFeedbackError(null);
  };

  const handleConfirmStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusModalInvoice) return;

    const token = localStorage.getItem('access_token');
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
    setIsUpdatingStatus(true);
    setFeedbackError(null);

    try {
      const payload: Record<string, any> = {
        status: targetModalStatus,
      };
      if (targetModalStatus === 'PARTIAL') {
        payload.paidAmount = parseFloat(partialPayInput || '0');
      }

      const res = await fetch(
        `${apiUrl}/billing/invoices/${statusModalInvoice.id}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        },
      );

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setFeedbackError(err.message || 'Failed to update invoice status.');
        return;
      }

      const updated: InvoiceRecord = await res.json();
      setFeedbackSuccess(
        `Invoice ${updated.invoiceNumber} marked as ${updated.status}.${
          updated.status === 'CANCELLED' ? ' Stock restored to inventory.' : ''
        }`,
      );
      setStatusModalInvoice(null);
      if (viewingInvoice?.id === updated.id) {
        setViewingInvoice(updated);
      }
      fetchBillingData();
    } catch {
      setFeedbackError('Network error updating invoice status.');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const companyName = currentUser?.company?.name || 'Manufacturing Enterprise';
  const tenantCode = currentUser?.company?.code || 'TENANT';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Compact Header */}
      <header className="sticky top-0 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 lg:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 border border-sky-200 dark:border-sky-800">
            <Receipt className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                Billing &amp; Invoicing
              </h1>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                {companyName} &bull; #{tenantCode}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Generate customer invoices with automatic finished-goods stock deduction and payment reconciliation.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchBillingData}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold hover:bg-slate-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Bill / Invoice</span>
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 lg:px-6 py-4 space-y-4">
        {/* Feedback Banners */}
        {feedbackSuccess && (
          <div className="p-3 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-xs text-emerald-800 dark:text-emerald-300 flex items-center justify-between gap-2 font-semibold">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{feedbackSuccess}</span>
            </div>
            <button type="button" onClick={() => setFeedbackSuccess(null)}>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {feedbackError && (
          <div className="p-3 rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300 flex items-center justify-between gap-2 font-semibold">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{feedbackError}</span>
            </div>
            <button type="button" onClick={() => setFeedbackError(null)}>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
            <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
              <span>Total Billed Amount</span>
              <DollarSign className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-lg font-black font-mono text-slate-900 dark:text-white mt-1">
              ₹{Number(summary.totalBilled || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              {summary.totalCount} total invoice(s) generated
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
            <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
              <span>Paid Collections</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-lg font-black font-mono text-emerald-600 mt-1">
              ₹{Number(summary.totalPaid || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              {summary.paidCount} fully paid invoice(s)
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
            <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
              <span>Pending / Partial Balance</span>
              <Clock className="w-4 h-4 text-amber-600" />
            </div>
            <div className="text-lg font-black font-mono text-amber-600 mt-1">
              ₹{Number(summary.totalPending || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              {summary.pendingCount} invoice(s) awaiting full settlement
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
            <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
              <span>Billable Products</span>
              <Package className="w-4 h-4 text-indigo-600" />
            </div>
            <div className="text-lg font-black font-mono text-slate-900 dark:text-white mt-1">
              {products.length} SKUs
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              {products.filter((p) => Number(p.currentStock || 0) > 0).length} ready with positive stock
            </div>
          </div>
        </div>

        {/* Multi-Field Search & Date-Wise Filter Bar */}
        <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 items-end">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                Bill Number
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="e.g. INV-2026-0001"
                  value={billNumberFilter}
                  onChange={(e) => setBillNumberFilter(e.target.value)}
                  className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                Customer Name
              </label>
              <input
                type="text"
                placeholder="Search customer..."
                value={customerNameFilter}
                onChange={(e) => setCustomerNameFilter(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                Mobile Number
              </label>
              <input
                type="text"
                placeholder="Search mobile digits..."
                value={mobileFilter}
                onChange={(e) => setMobileFilter(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                Bill Date
              </label>
              <input
                type="date"
                value={billDateFilter}
                onChange={(e) => setBillDateFilter(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleClearFilters}
                disabled={!hasActiveFilters}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 disabled:opacity-45 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors"
              >
                Clear Filters
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-1.5">
              {['ALL', 'ISSUED', 'PAID', 'PARTIAL', 'DRAFT', 'CANCELLED'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                    statusFilter === st
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <div className="text-[11px] font-semibold text-slate-500">
              Showing {invoices.length} saved bill(s) across {groupedInvoicesByDate.length} date(s)
            </div>
          </div>
        </div>

        {/* Date-Wise Saved Bills History */}
        {groupedInvoicesByDate.length === 0 ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-10 text-center text-xs text-slate-500 shadow-sm">
            {isLoading
              ? 'Loading saved company bills...'
              : 'No saved bills found matching your filters. Click "Create Bill / Invoice" to bill finished goods.'}
          </div>
        ) : (
          <div className="space-y-3">
            {groupedInvoicesByDate.map((group) => (
              <div
                key={group.dateKey}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm"
              >
                <div className="px-3.5 py-2 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-slate-900 dark:text-white">
                      {group.dateLabel}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
                      {group.items.length} bill(s)
                    </span>
                  </div>
                  <div className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300">
                    Day Total: ₹{group.dayTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-50/50 dark:bg-slate-800/30 border-b border-slate-200 dark:border-slate-800 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="py-2 px-3">Bill Number</th>
                        <th className="py-2 px-3">Customer Name</th>
                        <th className="py-2 px-3">Mobile Number</th>
                        <th className="py-2 px-3">Items</th>
                        <th className="py-2 px-3 text-right">Total Amount</th>
                        <th className="py-2 px-3 text-right">Paid / Balance</th>
                        <th className="py-2 px-3">Status</th>
                        <th className="py-2 px-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {group.items.map((inv) => {
                        const total = Number(inv.totalAmount || 0);
                        const paid = Number(inv.paidAmount || 0);
                        const balance = Math.max(0, total - paid);
                        const isCancelled = inv.status === 'CANCELLED';
                        const isPaid = inv.status === 'PAID';

                        return (
                          <tr key={inv.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                            <td className="py-2.5 px-3">
                              <div className="font-mono font-bold text-blue-600">{inv.invoiceNumber}</div>
                              <div className="text-[11px] text-slate-400">
                                {new Date(inv.billDate || inv.issuedAt || inv.createdAt).toLocaleDateString('en-US', { timeZone: 'UTC' })}
                              </div>
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="font-bold text-slate-900 dark:text-white">{inv.customerName}</div>
                              {inv.customerGstin && (
                                <div className="text-[11px] font-mono text-slate-400">
                                  GSTIN: {inv.customerGstin}
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-slate-700 dark:text-slate-300">
                              {inv.customerPhone || '—'}
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="font-semibold text-slate-700 dark:text-slate-300">
                                {inv.items?.length || 0} item(s)
                              </div>
                              <div className="text-[11px] text-slate-400 truncate max-w-[180px]">
                                {inv.items?.map((i) => `${i.productName} ×${i.quantity}`).join(', ')}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-black text-slate-900 dark:text-white">
                              ₹{total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono">
                              <div className="text-emerald-600 font-bold">
                                Paid: ₹{paid.toLocaleString()}
                              </div>
                              {!isCancelled && balance > 0 && (
                                <div className="text-[11px] text-amber-600 font-semibold">
                                  Due: ₹{balance.toLocaleString()}
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-3">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
                                  STATUS_BADGE[inv.status] || STATUS_BADGE.ISSUED
                                }`}
                              >
                                {inv.status}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => setViewingInvoice(inv)}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 text-[11px] font-bold"
                                  title="View / Print Bill"
                                >
                                  <Eye className="w-3 h-3 text-blue-600" />
                                  <span>View / Print</span>
                                </button>

                                {!isCancelled && !isPaid && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => openStatusActionModal(inv, 'PAID')}
                                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold"
                                      title="Mark Fully Paid"
                                    >
                                      <CheckCircle2 className="w-3 h-3" />
                                      <span>Paid</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openStatusActionModal(inv, 'PARTIAL')}
                                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold"
                                      title="Record Partial Payment"
                                    >
                                      <CreditCard className="w-3 h-3" />
                                      <span>Partial</span>
                                    </button>
                                  </>
                                )}

                                {!isCancelled && (
                                  <button
                                    type="button"
                                    onClick={() => openStatusActionModal(inv, 'CANCELLED')}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                                    title="Cancel Invoice & Restore Stock"
                                  >
                                    <Ban className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* MODAL 1: CREATE BILL / INVOICE */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xl p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-600" />
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    Create Customer Bill / Invoice
                  </h3>
                  <p className="text-xs text-slate-500">
                    Issuing an invoice automatically deducts billed quantities from finished product stock.
                  </p>
                </div>
              </div>
              <button type="button" onClick={() => setIsCreateModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            <form onSubmit={handleCreateInvoice} className="space-y-4">
              {/* Customer Details & Bill Date */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Bill Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={billDateInput}
                    onChange={(e) => setBillDateInput(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Customer Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Apex Construction Ltd."
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Mobile Number
                  </label>
                  <input
                    type="text"
                    placeholder="+91 98765 43210"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Customer Email
                  </label>
                  <input
                    type="email"
                    placeholder="accounts@customer.com"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Customer GSTIN (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="27AABCU9603R1ZM"
                    value={customerGstin}
                    onChange={(e) => setCustomerGstin(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Customer Address
                  </label>
                  <input
                    type="text"
                    placeholder="Industrial Area Phase II"
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                  />
                </div>
              </div>

              {/* Finished Products Line Items */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Finished Products to Bill
                  </span>
                  <button
                    type="button"
                    onClick={handleAddLine}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 text-white text-[11px] font-bold"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Line Item</span>
                  </button>
                </div>

                {draftLines.map((line, idx) => {
                  const selectedProd = productMap.get(line.productId);
                  const qtyNum = parseFloat(line.quantity || '0') || 0;
                  const priceNum = parseFloat(line.unitPrice || '0') || 0;
                  const lineTotal = Math.round(qtyNum * priceNum * 100) / 100;
                  const stockLow =
                    initialStatus !== 'DRAFT' &&
                    selectedProd &&
                    qtyNum > Number(selectedProd.currentStock || 0);

                  return (
                    <div
                      key={idx}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                    >
                      <div className="sm:col-span-5">
                        <label className="block text-[11px] font-bold text-slate-500 mb-1">
                          Product SKU {selectedProd ? `(Stock: ${selectedProd.currentStock} ${selectedProd.unit})` : ''}
                        </label>
                        <select
                          required
                          value={line.productId}
                          onChange={(e) => handleSelectProductForLine(idx, e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
                        >
                          <option value="">Select finished product...</option>
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({p.sku}) — ₹{Number(p.sellingPrice || 0).toFixed(2)} | Stock: {p.currentStock} {p.unit}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-bold text-slate-500 mb-1">
                          Qty {selectedProd ? `(${selectedProd.unit})` : ''}
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          required
                          value={line.quantity}
                          onChange={(e) =>
                            setDraftLines((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, quantity: e.target.value } : item,
                              ),
                            )
                          }
                          className={`w-full p-2 rounded-lg border bg-transparent text-xs font-mono font-bold ${
                            stockLow
                              ? 'border-red-500 text-red-600'
                              : 'border-slate-300 dark:border-slate-700'
                          }`}
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-bold text-slate-500 mb-1">
                          Unit Price (₹)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          required
                          value={line.unitPrice}
                          onChange={(e) =>
                            setDraftLines((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, unitPrice: e.target.value } : item,
                              ),
                            )
                          }
                          className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-mono font-bold"
                        />
                      </div>

                      <div className="sm:col-span-2 text-right">
                        <span className="block text-[11px] text-slate-400">Line Total</span>
                        <span className="font-mono font-black text-xs text-slate-900 dark:text-white">
                          ₹{lineTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>

                      <div className="sm:col-span-1 text-right">
                        <button
                          type="button"
                          disabled={draftLines.length <= 1}
                          onClick={() => handleRemoveLine(idx)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 disabled:opacity-30"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}

                {liveTotals.stockErrors.length > 0 && (
                  <div className="p-2 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-[11px] text-red-700 dark:text-red-300 font-bold">
                    Insufficient stock: {liveTotals.stockErrors.join(' | ')}
                  </div>
                )}
              </div>

              {/* Tax, Discount & Payment Status */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Tax / GST (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    value={taxPercentInput}
                    onChange={(e) => setTaxPercentInput(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Discount (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={discountInput}
                    onChange={(e) => setDiscountInput(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Invoice Status
                  </label>
                  <select
                    value={initialStatus}
                    onChange={(e) =>
                      setInitialStatus(
                        e.target.value as 'DRAFT' | 'ISSUED' | 'PAID' | 'PARTIAL',
                      )
                    }
                    className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
                  >
                    <option value="ISSUED">ISSUED (Deduct Stock)</option>
                    <option value="PAID">PAID (Deduct Stock &amp; Settle)</option>
                    <option value="PARTIAL">PARTIAL Payment</option>
                    <option value="DRAFT">DRAFT (Hold Stock)</option>
                  </select>
                </div>

                {initialStatus === 'PARTIAL' ? (
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                      Amount Paid Now (₹) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={initialPaidInput}
                      onChange={(e) => setInitialPaidInput(e.target.value)}
                      className="w-full p-2 rounded-xl border border-amber-400 bg-transparent text-xs font-mono font-bold"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                      Notes (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="Dispatch / payment terms"
                      value={invoiceNotes}
                      onChange={(e) => setInvoiceNotes(e.target.value)}
                      className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                    />
                  </div>
                )}
              </div>

              {/* Live Invoice Calculation Box */}
              <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="text-slate-500 block">Subtotal</span>
                  <span className="font-mono font-bold">₹{liveTotals.subtotal.toFixed(2)}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Discount</span>
                  <span className="font-mono font-bold text-red-500">-₹{liveTotals.discount.toFixed(2)}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Tax ({liveTotals.taxPct}%)</span>
                  <span className="font-mono font-bold">+₹{liveTotals.taxAmt.toFixed(2)}</span>
                </div>
                <div className="text-right">
                  <span className="text-emerald-700 dark:text-emerald-300 font-bold block">Grand Total</span>
                  <span className="font-mono font-black text-base text-emerald-700 dark:text-emerald-300">
                    ₹{liveTotals.grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingInvoice || liveTotals.stockErrors.length > 0}
                  className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold shadow"
                >
                  {isSubmittingInvoice ? 'Saving Invoice...' : 'Generate Invoice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: STATUS / PARTIAL PAYMENT / CANCEL CONFIRMATION */}
      {statusModalInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xl p-4 space-y-3.5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-black">
                {targetModalStatus === 'CANCELLED'
                  ? 'Cancel Invoice & Restore Stock'
                  : targetModalStatus === 'PARTIAL'
                    ? 'Record Partial Payment'
                    : 'Confirm Full Payment'}
              </h3>
              <button type="button" onClick={() => setStatusModalInvoice(null)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            <form onSubmit={handleConfirmStatusUpdate} className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                <div className="font-mono font-bold text-blue-600">{statusModalInvoice.invoiceNumber}</div>
                <div className="font-bold text-slate-900 dark:text-white">{statusModalInvoice.customerName}</div>
                <div className="font-mono">
                  Total: ₹{Number(statusModalInvoice.totalAmount).toLocaleString()} &bull; Paid: ₹
                  {Number(statusModalInvoice.paidAmount).toLocaleString()}
                </div>
              </div>

              {targetModalStatus === 'PARTIAL' && (
                <div>
                  <label className="block font-bold mb-1">
                    Cumulative Paid Amount (₹) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={Math.max(0.01, statusModalInvoice.totalAmount - 0.01)}
                    required
                    value={partialPayInput}
                    onChange={(e) => setPartialPayInput(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent font-mono font-bold"
                  />
                </div>
              )}

              {targetModalStatus === 'CANCELLED' && (
                <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 font-semibold">
                  Cancelling this invoice will mark it CANCELLED and restore all deducted product quantities back to company inventory.
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setStatusModalInvoice(null)}
                  className="px-3 py-1.5 rounded-xl border text-xs font-bold"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingStatus}
                  className={`px-4 py-1.5 rounded-xl text-white text-xs font-bold shadow ${
                    targetModalStatus === 'CANCELLED'
                      ? 'bg-red-600 hover:bg-red-700'
                      : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                >
                  {isUpdatingStatus ? 'Updating...' : 'Confirm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: PRINTABLE INVOICE / RECEIPT */}
      {viewingInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xl p-5 space-y-4">
            <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Tax Invoice / Billing Receipt
                </div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  {viewingInvoice.invoiceNumber}
                </h3>
                <div className="text-xs text-slate-500">
                  {companyName} (#{tenantCode}) &bull; Bill Date: {new Date(viewingInvoice.billDate || viewingInvoice.issuedAt || viewingInvoice.createdAt).toLocaleDateString('en-US', { timeZone: 'UTC' })}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-black ${
                    STATUS_BADGE[viewingInvoice.status] || STATUS_BADGE.ISSUED
                  }`}
                >
                  {viewingInvoice.status}
                </span>
                <button
                  type="button"
                  onClick={() => setViewingInvoice(null)}
                  className="p-1 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-xs grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <div className="text-[11px] font-bold uppercase text-slate-400">Billed To</div>
                <div className="font-bold text-slate-900 dark:text-white">{viewingInvoice.customerName}</div>
                {viewingInvoice.customerPhone && <div>Phone: {viewingInvoice.customerPhone}</div>}
                {viewingInvoice.customerEmail && <div>Email: {viewingInvoice.customerEmail}</div>}
                {viewingInvoice.customerGstin && <div className="font-mono">GSTIN: {viewingInvoice.customerGstin}</div>}
              </div>
              {viewingInvoice.customerAddress && (
                <div>
                  <div className="text-[11px] font-bold uppercase text-slate-400">Billing Address</div>
                  <div>{viewingInvoice.customerAddress}</div>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-100 dark:bg-slate-800 font-bold text-slate-600 dark:text-slate-300">
                  <tr>
                    <th className="p-2.5">#</th>
                    <th className="p-2.5">Product</th>
                    <th className="p-2.5 text-right">Qty</th>
                    <th className="p-2.5 text-right">Unit Price</th>
                    <th className="p-2.5 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {viewingInvoice.items?.map((item, idx) => (
                    <tr key={item.id || idx}>
                      <td className="p-2.5 font-mono text-slate-400">{idx + 1}</td>
                      <td className="p-2.5">
                        <div className="font-bold text-slate-900 dark:text-white">{item.productName}</div>
                        <div className="text-[11px] font-mono text-slate-400">{item.productSku}</div>
                      </td>
                      <td className="p-2.5 text-right font-mono">
                        {item.quantity} {item.unit}
                      </td>
                      <td className="p-2.5 text-right font-mono">
                        ₹{Number(item.unitPrice).toFixed(2)}
                      </td>
                      <td className="p-2.5 text-right font-mono font-bold">
                        ₹{Number(item.lineTotal).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col items-end space-y-1 text-xs font-mono pt-2">
              <div>Subtotal: ₹{Number(viewingInvoice.subtotal).toFixed(2)}</div>
              {Number(viewingInvoice.discountAmount) > 0 && (
                <div className="text-red-500">Discount: -₹{Number(viewingInvoice.discountAmount).toFixed(2)}</div>
              )}
              <div>
                Tax ({viewingInvoice.taxPercent}%): +₹{Number(viewingInvoice.taxAmount).toFixed(2)}
              </div>
              <div className="text-base font-black text-slate-900 dark:text-white pt-1 border-t border-slate-200 dark:border-slate-700">
                Grand Total: ₹{Number(viewingInvoice.totalAmount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="text-emerald-600 font-bold">
                Paid Amount: ₹{Number(viewingInvoice.paidAmount).toFixed(2)}
              </div>
              <div className="text-amber-600 font-bold">
                Balance Due: ₹{Math.max(0, Number(viewingInvoice.totalAmount) - Number(viewingInvoice.paidAmount)).toFixed(2)}
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Receipt</span>
              </button>
              <button
                type="button"
                onClick={() => setViewingInvoice(null)}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
