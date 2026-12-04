'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Save,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Search,
  Lock,
  Loader2,
  Check,
  Sparkles,
} from 'lucide-react';
import {
  ALL_ERP_MODULE_KEYS,
  ERP_MODULES,
  ErpModuleKey,
  getDefaultAllowedModulesClient,
  getSpecializedOpsForSector,
  resolveSectorFromSubCategory,
  SECTOR_LABELS,
  SPECIALIZED_OPS_MODULES,
  SpecializedSectorKey,
  STANDARD_BASE_ROLES,
} from '../../lib/rolePermissions';

interface RolePermissionsMatrixProps {
  currentUserRole?: string;
  companyName?: string;
  companySubCategory?: string;
  onPermissionsUpdated?: () => void;
}

interface MatrixColumn {
  key: ErpModuleKey;
  label: string;
  shortLabel: string;
  description: string;
  isSpecialized: boolean;
}

export default function RolePermissionsMatrix({
  currentUserRole,
  companyName = 'Enterprise Organization',
  companySubCategory,
  onPermissionsUpdated,
}: RolePermissionsMatrixProps) {
  const isSuperAdmin = String(currentUserRole || '').trim().toUpperCase() === 'SUPER_ADMIN';

  const resolvedCompanySector = useMemo(
    () => resolveSectorFromSubCategory(companySubCategory),
    [companySubCategory],
  );

  const [loading, setLoading] = useState<boolean>(true);
  const [permissions, setPermissions] = useState<Record<string, ErpModuleKey[]>>({});
  const [originalPermissions, setOriginalPermissions] = useState<Record<string, ErpModuleKey[]>>({});
  const [baseRoles, setBaseRoles] = useState<string[]>(STANDARD_BASE_ROLES);
  const [subRoles, setSubRoles] = useState<string[]>([]);
  const [specializedRoles, setSpecializedRoles] = useState<string[]>([]);
  const [customizedRoles, setCustomizedRoles] = useState<string[]>([]);
  const [backendSectorKey, setBackendSectorKey] = useState<SpecializedSectorKey | null>(null);

  const [roleFilterTab, setRoleFilterTab] = useState<'BASE' | 'SUB' | 'SPECIALIZED' | 'ALL'>('BASE');
  const [columnScope, setColumnScope] = useState<'COMBINED' | 'SPECIALIZED_ONLY' | 'CORE_ONLY'>('COMBINED');
  const [manualSector, setManualSector] = useState<SpecializedSectorKey>('STEEL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [savingRole, setSavingRole] = useState<string | null>(null);
  const [savingAll, setSavingAll] = useState<boolean>(false);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  const activeSector: SpecializedSectorKey =
    resolvedCompanySector || backendSectorKey || manualSector;

  const activeSectorOps = useMemo(
    () => getSpecializedOpsForSector(activeSector),
    [activeSector],
  );

  const loadPermissions = useCallback(async () => {
    if (!isSuperAdmin) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setFeedbackError(null);
    const token = localStorage.getItem('access_token');
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

    try {
      const res = await fetch(`${apiUrl}/roles/permissions`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Unable to load role permissions matrix.');
      }

      const data = await res.json();
      const perms = data.permissions || {};
      setPermissions(perms);
      setOriginalPermissions(perms);
      if (data.sectorKey) {
        setBackendSectorKey(data.sectorKey as SpecializedSectorKey);
        setManualSector(data.sectorKey as SpecializedSectorKey);
      }
      if (Array.isArray(data.baseRoles) && data.baseRoles.length > 0) setBaseRoles(data.baseRoles);
      if (Array.isArray(data.subRoles)) setSubRoles(data.subRoles);
      if (Array.isArray(data.specializedRoles)) setSpecializedRoles(data.specializedRoles);
      if (Array.isArray(data.customizedRoles)) setCustomizedRoles(data.customizedRoles);
    } catch (err: any) {
      setFeedbackError(err.message || 'Failed to fetch role permissions.');
    } finally {
      setLoading(false);
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    loadPermissions();
  }, [loadPermissions]);

  const dirtyRoles = useMemo(() => {
    const dirty: string[] = [];
    for (const roleKey of Object.keys(permissions)) {
      const curr = [...(permissions[roleKey] || [])].sort().join(',');
      const orig = [...(originalPermissions[roleKey] || [])].sort().join(',');
      if (curr !== orig) dirty.push(roleKey);
    }
    return dirty;
  }, [permissions, originalPermissions]);

  const effectiveSpecializedRoles = useMemo(() => {
    if (resolvedCompanySector || backendSectorKey) {
      const sectorRoleList = activeSectorOps.map((op) => op.role);
      const merged = Array.from(new Set([...specializedRoles, ...sectorRoleList]));
      return merged;
    }
    return specializedRoles.length > 0
      ? specializedRoles
      : activeSectorOps.map((op) => op.role);
  }, [resolvedCompanySector, backendSectorKey, specializedRoles, activeSectorOps]);

  const visibleRoleKeys = useMemo(() => {
    let list: string[];
    if (roleFilterTab === 'BASE') {
      list = baseRoles;
    } else if (roleFilterTab === 'SUB') {
      list = subRoles;
    } else if (roleFilterTab === 'SPECIALIZED') {
      list = effectiveSpecializedRoles;
    } else {
      list = Object.keys(permissions);
    }

    const uniq = Array.from(new Set(list)).filter((r) => r in permissions);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return uniq;
    return uniq.filter(
      (r) =>
        r.toLowerCase().includes(q) ||
        r.replace(/_/g, ' ').toLowerCase().includes(q),
    );
  }, [roleFilterTab, baseRoles, subRoles, effectiveSpecializedRoles, permissions, searchQuery]);

  const visibleColumns: MatrixColumn[] = useMemo(() => {
    const coreCols: MatrixColumn[] = ERP_MODULES.map((m) => ({
      key: m.key,
      label: m.label,
      shortLabel: m.shortLabel,
      description: m.description,
      isSpecialized: false,
    }));

    const specializedCols: MatrixColumn[] = activeSectorOps.map((op) => ({
      key: op.key,
      label: `${op.label} (${op.role})`,
      shortLabel: op.shortLabel,
      description: `${op.description} — Default Role: ${op.role}`,
      isSpecialized: true,
    }));

    if (columnScope === 'CORE_ONLY') return coreCols;
    if (columnScope === 'SPECIALIZED_ONLY') return specializedCols;
    return [...coreCols, ...specializedCols];
  }, [columnScope, activeSectorOps]);

  // Strict security guard: non-SUPER_ADMIN users never see or edit role permission settings
  if (!isSuperAdmin) {
    return null;
  }

  const handleToggleModule = (roleKey: string, moduleKey: ErpModuleKey) => {
    if (roleKey === 'SUPER_ADMIN') return; // SUPER_ADMIN always keeps full control

    setPermissions((prev) => {
      const current = new Set<ErpModuleKey>(prev[roleKey] || []);
      if (current.has(moduleKey)) {
        current.delete(moduleKey);
      } else {
        current.add(moduleKey);
      }
      return {
        ...prev,
        [roleKey]: Array.from(current),
      };
    });
  };

  const handleSelectAllForRole = (roleKey: string) => {
    if (roleKey === 'SUPER_ADMIN') return;
    const companyScopedAll: ErpModuleKey[] = Array.from(
      new Set<ErpModuleKey>([
        ...ERP_MODULES.map((m) => m.key),
        ...activeSectorOps.map((o) => o.key),
      ]),
    );
    setPermissions((prev) => ({
      ...prev,
      [roleKey]:
        resolvedCompanySector || backendSectorKey
          ? companyScopedAll
          : [...ALL_ERP_MODULE_KEYS],
    }));
  };

  const handleResetDefaultForRole = (roleKey: string) => {
    if (roleKey === 'SUPER_ADMIN') return;
    setPermissions((prev) => ({
      ...prev,
      [roleKey]: getDefaultAllowedModulesClient(roleKey),
    }));
  };

  const handleSaveSingleRole = async (roleKey: string) => {
    setSavingRole(roleKey);
    setFeedbackError(null);
    setFeedbackSuccess(null);

    const token = localStorage.getItem('access_token');
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

    try {
      const res = await fetch(`${apiUrl}/roles/permissions/${encodeURIComponent(roleKey)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          allowedModules: permissions[roleKey] || [],
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || `Failed to save permissions for ${roleKey}.`);
      }

      const data = await res.json();
      setOriginalPermissions((prev) => ({
        ...prev,
        [roleKey]: data.allowedModules || permissions[roleKey] || [],
      }));
      setCustomizedRoles((prev) => (prev.includes(roleKey) ? prev : [...prev, roleKey]));
      setFeedbackSuccess(`Saved granular sidebar & module permissions for "${roleKey.replace(/_/g, ' ')}".`);
      window.dispatchEvent(new Event('erp-permissions-updated'));
      onPermissionsUpdated?.();
    } catch (err: any) {
      setFeedbackError(err.message || 'Error saving role permissions.');
    } finally {
      setSavingRole(null);
    }
  };

  const handleSaveAllDirty = async () => {
    if (dirtyRoles.length === 0) return;
    setSavingAll(true);
    setFeedbackError(null);
    setFeedbackSuccess(null);

    const token = localStorage.getItem('access_token');
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

    try {
      const res = await fetch(`${apiUrl}/roles/permissions`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          updates: dirtyRoles.map((r) => ({
            role: r,
            allowedModules: permissions[r] || [],
          })),
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to save bulk role permissions.');
      }

      setOriginalPermissions({ ...permissions });
      setCustomizedRoles((prev) => Array.from(new Set([...prev, ...dirtyRoles])));
      setFeedbackSuccess(`Updated permissions for ${dirtyRoles.length} role(s) in ${companyName}.`);
      window.dispatchEvent(new Event('erp-permissions-updated'));
      onPermissionsUpdated?.();
    } catch (err: any) {
      setFeedbackError(err.message || 'Error saving changes.');
    } finally {
      setSavingAll(false);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
      {/* Header Banner */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <ShieldAlert className="w-4 h-4 text-amber-600" />
            <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
              Role Access &amp; Module Visibility Matrix
            </h3>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
              SUPER_ADMIN ONLY
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Configure individual Core Departments and granular <strong>Specialized Operations Hub ({SECTOR_LABELS[activeSector]})</strong> permissions per role in <strong>{companyName}</strong>. Each specialized role has its own isolated sub-module access unless granted otherwise.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {dirtyRoles.length > 0 && (
            <button
              type="button"
              disabled={savingAll}
              onClick={handleSaveAllDirty}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-all disabled:opacity-60"
            >
              {savingAll ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>Save All ({dirtyRoles.length})</span>
            </button>
          )}
          <button
            type="button"
            onClick={loadPermissions}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Reload</span>
          </button>
        </div>
      </div>

      {/* Feedback Alerts */}
      {(feedbackSuccess || feedbackError) && (
        <div className="px-4 pt-3 space-y-2">
          {feedbackSuccess && (
            <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 flex items-center justify-between text-xs font-semibold">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{feedbackSuccess}</span>
              </div>
              <button type="button" onClick={() => setFeedbackSuccess(null)} className="text-xs font-bold hover:underline">
                Dismiss
              </button>
            </div>
          )}
          {feedbackError && (
            <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-300 flex items-center justify-between text-xs font-semibold">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{feedbackError}</span>
              </div>
              <button type="button" onClick={() => setFeedbackError(null)} className="text-xs font-bold hover:underline">
                Dismiss
              </button>
            </div>
          )}
        </div>
      )}

      {/* Filter, Column Scope & Search Toolbar */}
      <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setRoleFilterTab('BASE')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                roleFilterTab === 'BASE'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              Department Base Roles ({baseRoles.length})
            </button>
            <button
              type="button"
              onClick={() => setRoleFilterTab('SUB')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                roleFilterTab === 'SUB'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              Management Sub-Roles ({subRoles.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setRoleFilterTab('SPECIALIZED');
                if (columnScope === 'CORE_ONLY') {
                  setColumnScope('COMBINED');
                }
              }}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                roleFilterTab === 'SPECIALIZED'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-100'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              <span>
                {SECTOR_LABELS[activeSector]} Ops Roles ({effectiveSpecializedRoles.length})
              </span>
            </button>
            <button
              type="button"
              onClick={() => setRoleFilterTab('ALL')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                roleFilterTab === 'ALL'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              All Roles ({Object.keys(permissions).length})
            </button>
          </div>

          <div className="relative w-full lg:w-64">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Filter role identifier..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </div>

        {/* Column Scope Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-bold text-slate-500 mr-1">Columns Shown:</span>
            <button
              type="button"
              onClick={() => setColumnScope('COMBINED')}
              className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition-colors ${
                columnScope === 'COMBINED'
                  ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              Core + {SECTOR_LABELS[activeSector]} ({ERP_MODULES.length + activeSectorOps.length})
            </button>
            <button
              type="button"
              onClick={() => setColumnScope('SPECIALIZED_ONLY')}
              className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition-colors ${
                columnScope === 'SPECIALIZED_ONLY'
                  ? 'bg-amber-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              Specialized Ops Hub Only ({activeSectorOps.length})
            </button>
            <button
              type="button"
              onClick={() => setColumnScope('CORE_ONLY')}
              className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition-colors ${
                columnScope === 'CORE_ONLY'
                  ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              Core &amp; Depts Only ({ERP_MODULES.length})
            </button>
          </div>

          {!resolvedCompanySector && !backendSectorKey && (
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold text-slate-500">Ops Sector:</span>
              <select
                value={manualSector}
                onChange={(e) => setManualSector(e.target.value as SpecializedSectorKey)}
                className="px-2 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[11px] font-semibold"
              >
                {(Object.keys(SECTOR_LABELS) as SpecializedSectorKey[]).map((sec) => (
                  <option key={sec} value={sec}>
                    {SECTOR_LABELS[sec]}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Matrix Table */}
      {loading ? (
        <div className="p-8 text-center text-xs text-slate-500 flex flex-col items-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
          <span>Loading role visibility permissions matrix...</span>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-2.5 px-3 sticky left-0 bg-slate-50 dark:bg-slate-800 z-10 min-w-[210px]">
                  Role Identifier
                </th>
                {visibleColumns.map((col, idx) => {
                  const firstSpecializedDivider =
                    col.isSpecialized && (idx === 0 || !visibleColumns[idx - 1].isSpecialized);
                  return (
                    <th
                      key={col.key}
                      className={`py-2.5 px-2 text-center whitespace-nowrap ${
                        firstSpecializedDivider
                          ? 'border-l-2 border-amber-300 dark:border-amber-800'
                          : ''
                      } ${
                        col.isSpecialized
                          ? 'bg-amber-50/70 dark:bg-amber-950/20 text-amber-800 dark:text-amber-300'
                          : ''
                      }`}
                      title={col.description}
                    >
                      <div className="flex flex-col items-center gap-0.5">
                        {col.isSpecialized && (
                          <span className="text-[8px] font-extrabold px-1 rounded bg-amber-200/70 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200">
                            OPS HUB
                          </span>
                        )}
                        <span>{col.shortLabel}</span>
                      </div>
                    </th>
                  );
                })}
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {visibleRoleKeys.length === 0 ? (
                <tr>
                  <td colSpan={visibleColumns.length + 2} className="py-6 text-center text-slate-500 text-xs">
                    No matching roles found.
                  </td>
                </tr>
              ) : (
                visibleRoleKeys.map((roleKey) => {
                  const isLockedSuperAdmin = roleKey === 'SUPER_ADMIN';
                  const allowedSet = new Set<ErpModuleKey>(permissions[roleKey] || []);
                  const isDirty = dirtyRoles.includes(roleKey);
                  const isCustomized = customizedRoles.includes(roleKey);
                  const isSpecRole = SPECIALIZED_OPS_MODULES.some((m) => m.role === roleKey);

                  const companyColKeys = new Set(visibleColumns.map((c) => c.key));
                  const grantedVisibleCount = Array.from(allowedSet).filter((k) =>
                    companyColKeys.has(k),
                  ).length;

                  return (
                    <tr
                      key={roleKey}
                      className={`transition-colors ${
                        isDirty
                          ? 'bg-amber-50/60 dark:bg-amber-950/15'
                          : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="py-2 px-3 sticky left-0 bg-white dark:bg-slate-900 border-r border-slate-100 dark:border-slate-800 z-10">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono font-bold text-xs text-slate-900 dark:text-white">
                            {roleKey}
                          </span>
                          {isLockedSuperAdmin && (
                            <span
                              title="Super Admin always retains full access"
                              className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300"
                            >
                              <Lock className="w-2.5 h-2.5 mr-0.5" />
                              ROOT
                            </span>
                          )}
                          {isSpecRole && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300">
                              Ops Role
                            </span>
                          )}
                          {isCustomized && !isLockedSuperAdmin && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300">
                              Custom
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {isLockedSuperAdmin ? visibleColumns.length : grantedVisibleCount} /{' '}
                          {visibleColumns.length} visible modules
                        </div>
                      </td>

                      {visibleColumns.map((col, idx) => {
                        const checked = isLockedSuperAdmin || allowedSet.has(col.key);
                        const firstSpecializedDivider =
                          col.isSpecialized && (idx === 0 || !visibleColumns[idx - 1].isSpecialized);
                        return (
                          <td
                            key={`${roleKey}-${col.key}`}
                            className={`py-2 px-2 text-center ${
                              firstSpecializedDivider
                                ? 'border-l-2 border-amber-200 dark:border-amber-900/60'
                                : ''
                            } ${
                              col.isSpecialized ? 'bg-amber-50/20 dark:bg-amber-950/10' : ''
                            }`}
                          >
                            <button
                              type="button"
                              disabled={isLockedSuperAdmin}
                              onClick={() => handleToggleModule(roleKey, col.key)}
                              aria-label={`Toggle ${col.label} for ${roleKey}`}
                              title={col.description}
                              className={`w-6 h-6 rounded-md inline-flex items-center justify-center border transition-all ${
                                checked
                                  ? isLockedSuperAdmin
                                    ? 'bg-amber-500 border-amber-500 text-white cursor-not-allowed opacity-85'
                                    : col.isSpecialized
                                    ? 'bg-amber-600 border-amber-600 text-white hover:bg-amber-700 shadow-sm'
                                    : 'bg-blue-600 border-blue-600 text-white hover:bg-blue-700 shadow-sm'
                                  : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-transparent hover:border-blue-400'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        );
                      })}

                      <td className="py-2 px-3 text-right whitespace-nowrap">
                        {isLockedSuperAdmin ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-400">
                            <ShieldCheck className="w-3.5 h-3.5 text-amber-500" />
                            Full Authority
                          </span>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleSelectAllForRole(roleKey)}
                              className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                              title="Grant all company modules"
                            >
                              All
                            </button>
                            <button
                              type="button"
                              onClick={() => handleResetDefaultForRole(roleKey)}
                              className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                              title="Reset to default role mapping"
                            >
                              Default
                            </button>
                            <button
                              type="button"
                              disabled={savingRole === roleKey}
                              onClick={() => handleSaveSingleRole(roleKey)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[10px] font-bold transition-all ${
                                isDirty
                                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
                                  : 'bg-blue-600 hover:bg-blue-700 text-white'
                              }`}
                            >
                              {savingRole === roleKey ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Save className="w-3 h-3" />
                              )}
                              <span>Save</span>
                            </button>
                          </div>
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
  );
}
