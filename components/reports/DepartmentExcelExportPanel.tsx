'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Download,
  FileSpreadsheet,
  Calendar,
  CalendarDays,
  CalendarRange,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Lock,
} from 'lucide-react';

export type ExportPeriodMode = 'single-day' | 'date-range' | 'monthly' | 'yearly';

interface DepartmentOption {
  key: string;
  label?: string;
  name?: string;
}

interface PreviewSummary {
  department: string;
  isMultiDepartment: boolean;
  mode: ExportPeriodMode;
  periodLabel: string;
  periodSlug: string;
  startDate: string;
  endDate: string;
  totalEmployees: number;
  activeEmployees: number;
  terminatedEmployees: number;
  totalActivityLogs: number;
  totalBaseSalary: number;
  totalIncrements: number;
  totalDeductions: number;
  totalNetPayout: number;
  avgAttendancePercent: number;
}

interface DepartmentExcelExportPanelProps {
  companyName?: string;
  tenantId?: string;
  userRole?: string;
  userDepartment?: string;
  departments?: DepartmentOption[];
  useGeneralReportsEndpoint?: boolean;
}

const DEFAULT_DEPARTMENTS: DepartmentOption[] = [
  { key: 'PRODUCTION', label: 'Production Line Personnel' },
  { key: 'QUALITY', label: 'Quality & Lab QA/QC' },
  { key: 'INVENTORY', label: 'Inventory & Stores' },
  { key: 'PROCUREMENT', label: 'Procurement & Sourcing' },
  { key: 'PACKING', label: 'Packing & Dispatch' },
  { key: 'LOGISTICS', label: 'Logistics & Weighbridge' },
  { key: 'MACHINE_MAINTENANCE', label: 'Machine Maintenance' },
  { key: 'HR', label: 'Human Resources' },
  { key: 'SALES', label: 'Sales & Distribution' },
  { key: 'FINANCE', label: 'Finance & Accounts' },
  { key: 'GATE_SECURITY', label: 'Gate Security & EHS Safety' },
  { key: 'EXECUTIVE', label: 'Executive Management' },
];

const MONTHS = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
];

export default function DepartmentExcelExportPanel({
  companyName = 'Enterprise Facility',
  tenantId = 'company',
  userRole = 'SUPER_ADMIN',
  userDepartment = 'PRODUCTION',
  departments = [],
  useGeneralReportsEndpoint = false,
}: DepartmentExcelExportPanelProps) {
  const todayIso = new Date().toISOString().slice(0, 10);
  const currentYear = new Date().getUTCFullYear();
  const currentMonth = new Date().getUTCMonth() + 1;

  const isMultiDepartmentUser = [
    'SUPER_ADMIN',
    'CEO',
    'MD',
    'OWNER',
    'EXECUTIVE',
    'HR',
    'HR_MANAGER',
    'HR_ASSISTANT_MANAGER',
    'FINANCE',
    'FINANCE_MANAGER',
  ].includes(String(userRole || '').toUpperCase());

  const [selectedDepartment, setSelectedDepartment] = useState<string>(
    isMultiDepartmentUser ? 'ALL' : userDepartment || 'PRODUCTION',
  );
  const [mode, setMode] = useState<ExportPeriodMode>('monthly');

  // Dynamic Filter Inputs
  const [singleDate, setSingleDate] = useState<string>(todayIso);
  const [fromDate, setFromDate] = useState<string>(
    `${currentYear}-${String(currentMonth).padStart(2, '0')}-01`,
  );
  const [toDate, setToDate] = useState<string>(todayIso);
  const [selectedMonth, setSelectedMonth] = useState<number>(currentMonth);
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);

  // Preview & Download States
  const [preview, setPreview] = useState<PreviewSummary | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState<boolean>(false);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isMultiDepartmentUser && userDepartment) {
      setSelectedDepartment(userDepartment.toUpperCase());
    }
  }, [isMultiDepartmentUser, userDepartment]);

  const yearOptions = Array.from({ length: 8 }, (_, idx) => currentYear + 1 - idx);

  const deptList: DepartmentOption[] =
    departments.length > 0 ? departments : DEFAULT_DEPARTMENTS;

  const validateDates = useCallback((): string | null => {
    if (mode === 'single-day' && !singleDate) {
      return 'Please select a target date.';
    }
    if (mode === 'date-range') {
      if (!fromDate || !toDate) {
        return 'Please select both From Date and To Date.';
      }
      if (toDate < fromDate) {
        return 'To Date must be equal to or after From Date.';
      }
    }
    return null;
  }, [mode, singleDate, fromDate, toDate]);

  const buildQueryParams = useCallback(() => {
    const params = new URLSearchParams();
    params.set('department', selectedDepartment);
    params.set('mode', mode);
    if (mode === 'single-day') {
      params.set('date', singleDate);
    } else if (mode === 'date-range') {
      params.set('fromDate', fromDate);
      params.set('toDate', toDate);
    } else if (mode === 'monthly') {
      params.set('month', String(selectedMonth));
      params.set('year', String(selectedYear));
    } else if (mode === 'yearly') {
      params.set('year', String(selectedYear));
    }
    return params.toString();
  }, [
    selectedDepartment,
    mode,
    singleDate,
    fromDate,
    toDate,
    selectedMonth,
    selectedYear,
  ]);

  const loadPreview = useCallback(async () => {
    const validationError = validateDates();
    if (validationError) {
      setErrorMsg(validationError);
      setPreview(null);
      return;
    }

    const token = localStorage.getItem('access_token');
    if (!token) return;

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
    const previewPath = useGeneralReportsEndpoint
      ? '/reports/department/preview'
      : '/super-admin/reports/department-preview';

    setIsLoadingPreview(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`${apiUrl}${previewPath}?${buildQueryParams()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setErrorMsg(err.message || 'Could not load export preview.');
        setPreview(null);
        return;
      }
      const data: PreviewSummary = await res.json();
      setPreview(data);
    } catch {
      setErrorMsg('Network error loading report preview.');
    } finally {
      setIsLoadingPreview(false);
    }
  }, [validateDates, buildQueryParams, useGeneralReportsEndpoint]);

  useEffect(() => {
    loadPreview();
  }, [loadPreview]);

  const handleDownloadXlsx = async () => {
    const validationError = validateDates();
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    const token = localStorage.getItem('access_token');
    if (!token) {
      setErrorMsg('Authentication token missing. Please log in again.');
      return;
    }

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
    const downloadPath = useGeneralReportsEndpoint
      ? '/reports/department/excel'
      : '/super-admin/reports/department-export';

    setIsDownloading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await fetch(`${apiUrl}${downloadPath}?${buildQueryParams()}`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setErrorMsg(err.message || 'Failed to export Excel workbook.');
        return;
      }

      const disposition = res.headers.get('Content-Disposition') || '';
      const filenameMatch = /filename="?([^"]+)"?/i.exec(disposition);
      const fallbackName = `Department_Report_${selectedDepartment}_${mode}_${
        preview?.periodSlug || todayIso
      }.xlsx`;
      const downloadName = filenameMatch?.[1] || fallbackName;

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = downloadName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      setSuccessMsg(`Downloaded genuine Excel report "${downloadName}".`);
    } catch {
      setErrorMsg('Network error generating Excel workbook.');
    } finally {
      setIsDownloading(false);
    }
  };

  const modes: Array<{ id: ExportPeriodMode; label: string; icon: React.ReactNode }> = [
    { id: 'single-day', label: 'Single Day', icon: <Calendar className="w-3.5 h-3.5" /> },
    { id: 'date-range', label: 'From – To Date', icon: <CalendarRange className="w-3.5 h-3.5" /> },
    { id: 'monthly', label: 'Monthly', icon: <CalendarDays className="w-3.5 h-3.5" /> },
    { id: 'yearly', label: 'Yearly', icon: <FileSpreadsheet className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
          <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
          <span>Department-wise Excel Report Export</span>
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Export genuine Microsoft Excel (`.xlsx`) reports filtered by department and time window for {companyName}.
        </p>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300 flex items-center gap-2 font-semibold">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2 font-semibold">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm max-w-3xl space-y-4">
        {/* 1. Target Department Selector */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Target Department
            </label>
            {!isMultiDepartmentUser && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600">
                <Lock className="w-3 h-3" /> Locked to your department
              </span>
            )}
          </div>
          <select
            value={selectedDepartment}
            disabled={!isMultiDepartmentUser}
            onChange={(e) => setSelectedDepartment(e.target.value)}
            className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 disabled:opacity-70 font-bold text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {isMultiDepartmentUser && (
              <option value="ALL">All Departments (Company-Wide)</option>
            )}
            {deptList.map((d) => (
              <option key={d.key} value={d.key}>
                {d.label || d.name || d.key.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
        </div>

        {/* 2. Mode Switcher */}
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
            Report Timeframe Mode
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {modes.map((m) => {
              const active = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setSuccessMsg(null);
                    setMode(m.id);
                  }}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    active
                      ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {m.icon}
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Dynamic Date / Period Controls */}
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-3">
          {mode === 'single-day' && (
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                Select Date *
              </label>
              <input
                type="date"
                value={singleDate}
                onChange={(e) => setSingleDate(e.target.value)}
                className="w-full sm:w-64 p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold"
              />
            </div>
          )}

          {mode === 'date-range' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                  From Date *
                </label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                  To Date *
                </label>
                <input
                  type="date"
                  value={toDate}
                  min={fromDate || undefined}
                  onChange={(e) => setToDate(e.target.value)}
                  className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold"
                />
              </div>
            </div>
          )}

          {mode === 'monthly' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                  Month *
                </label>
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(parseInt(e.target.value, 10))}
                  className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
                >
                  {MONTHS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                  Year *
                </label>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(parseInt(e.target.value, 10))}
                  className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-semibold"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {mode === 'yearly' && (
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                Select Year *
              </label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(parseInt(e.target.value, 10))}
                className="w-full sm:w-64 p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-semibold"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* 4. Quick Preview Summary */}
        <div className="p-3.5 rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/50 dark:bg-blue-950/30 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-blue-700 dark:text-blue-300">
              Report Preview Summary {preview?.periodLabel ? `— ${preview.periodLabel}` : ''}
            </span>
            <button
              type="button"
              onClick={loadPreview}
              disabled={isLoadingPreview}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:underline"
            >
              <RefreshCw className={`w-3 h-3 ${isLoadingPreview ? 'animate-spin' : ''}`} />
              <span>{isLoadingPreview ? 'Checking...' : 'Refresh Preview'}</span>
            </button>
          </div>

          {preview ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="text-[11px] text-slate-500">Employees Matched</div>
                <div className="font-mono font-black text-slate-900 dark:text-white text-sm">
                  {preview.totalEmployees}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="text-[11px] text-slate-500">Activity Events</div>
                <div className="font-mono font-black text-slate-900 dark:text-white text-sm">
                  {preview.totalActivityLogs}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="text-[11px] text-slate-500">Total Net Payout</div>
                <div className="font-mono font-black text-emerald-600 text-sm">
                  ₹{Number(preview.totalNetPayout || 0).toLocaleString()}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="text-[11px] text-slate-500">Avg Attendance</div>
                <div className="font-mono font-black text-blue-600 text-sm">
                  {Number(preview.avgAttendancePercent || 0).toFixed(1)}%
                </div>
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-500">
              {isLoadingPreview
                ? 'Calculating company-scoped matching records...'
                : 'Select timeframe filters to preview record counts before exporting.'}
            </div>
          )}

          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Workbook: Multi-sheet `.xlsx` (Department Workforce &amp; Payroll + Totals Row, and Department Activity Trail) &bull; Tenant #{tenantId}
          </div>
        </div>

        {/* 5. Download Action */}
        <button
          type="button"
          onClick={handleDownloadXlsx}
          disabled={isDownloading || Boolean(validateDates())}
          className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 transition-all"
        >
          <Download className="w-4 h-4" />
          <span>{isDownloading ? 'Generating Excel Workbook (.xlsx)...' : 'Download Excel (.xlsx)'}</span>
        </button>
      </div>
    </div>
  );
}
