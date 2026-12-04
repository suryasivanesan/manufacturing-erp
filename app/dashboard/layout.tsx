'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Factory,
  LayoutDashboard,
  Users,
  Sparkles,
  ShieldAlert,
  Award,
  Package,
  ShieldCheck,
  Landmark,
  UserCheck,
  ShoppingCart,
  TrendingUp,
  Truck,
  Sun,
  Moon,
  LogOut,
  Building2,
  Menu,
  X,
  ChevronRight,
  Lock,
  ArrowLeft,
} from 'lucide-react';
import { UserPayload } from '../../types/auth';
import {
  ALL_ERP_MODULE_KEYS,
  ErpModuleKey,
  getDefaultAllowedModulesClient,
  getPermittedSpecializedOps,
  getRouteModuleKey,
  resolveSectorFromSubCategory,
  SpecializedOpsModuleMeta,
} from '../../lib/rolePermissions';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const [mounted, setMounted] = useState<boolean>(false);
  const [isDark, setIsDark] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<UserPayload | null>(null);
  const [allowedModules, setAllowedModules] = useState<ErpModuleKey[]>(['dashboard']);
  const [permissionsLoaded, setPermissionsLoaded] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [unreadNotifCount, setUnreadNotifCount] = useState<number>(0);
  const [activeOpsTabParam, setActiveOpsTabParam] = useState<string | null>(null);

  const fetchEffectivePermissions = useCallback(async (token: string, fallbackUser?: UserPayload | null) => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
    try {
      const res = await fetch(`${apiUrl}/roles/permissions`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.allowedModules)) {
          setAllowedModules(data.allowedModules as ErpModuleKey[]);
          setPermissionsLoaded(true);
          return data.allowedModules as ErpModuleKey[];
        }
      }
    } catch {
      // ignore and fall back to user profile defaults
    }

    if (fallbackUser) {
      const fallback = Array.isArray(fallbackUser.allowedModules) && fallbackUser.allowedModules.length > 0
        ? (fallbackUser.allowedModules as ErpModuleKey[])
        : getDefaultAllowedModulesClient(fallbackUser.role, fallbackUser.department);
      setAllowedModules(fallback);
    }
    setPermissionsLoaded(true);
    return null;
  }, []);

  useEffect(() => {
    setMounted(true);

    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
      setIsDark(true);
      document.documentElement.classList.add('dark');
    } else {
      setIsDark(false);
      document.documentElement.classList.remove('dark');
      if (!savedTheme) {
        localStorage.setItem('theme', 'light');
      }
    }

    let parsedUser: UserPayload | null = null;
    const storedUser = localStorage.getItem('auth_user');
    if (storedUser) {
      try {
        parsedUser = JSON.parse(storedUser);
        setCurrentUser(parsedUser);
        if (parsedUser) {
          const initialModules =
            Array.isArray(parsedUser.allowedModules) && parsedUser.allowedModules.length > 0
              ? (parsedUser.allowedModules as ErpModuleKey[])
              : getDefaultAllowedModulesClient(parsedUser.role, parsedUser.department);
          setAllowedModules(initialModules);
        }
      } catch {
        setCurrentUser(null);
      }
    }

    // Refresh profile & effective role permissions in background if token exists
    const token = localStorage.getItem('access_token');
    if (token) {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
      fetch(`${apiUrl}/auth/profile`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data) {
            setCurrentUser(data);
            localStorage.setItem('auth_user', JSON.stringify(data));
            if (Array.isArray(data.allowedModules) && data.allowedModules.length > 0) {
              setAllowedModules(data.allowedModules as ErpModuleKey[]);
            }
            const canSeeSuperAdmin =
              String(data.role || '').toUpperCase() === 'SUPER_ADMIN' ||
              (Array.isArray(data.allowedModules) && data.allowedModules.includes('super-admin'));
            if (canSeeSuperAdmin) {
              fetch(`${apiUrl}/super-admin/notifications`, {
                headers: { Authorization: `Bearer ${token}` },
              })
                .then((res) => (res.ok ? res.json() : null))
                .then((notifData) => {
                  if (notifData && typeof notifData.unreadCount === 'number') {
                    setUnreadNotifCount(notifData.unreadCount);
                  }
                })
                .catch(() => {});
            }
          }
        })
        .catch(() => {});

      fetchEffectivePermissions(token, parsedUser);
    } else {
      setPermissionsLoaded(true);
    }

    const handlePermissionsRefresh = () => {
      const activeToken = localStorage.getItem('access_token');
      if (activeToken) {
        fetchEffectivePermissions(activeToken, parsedUser);
      }
    };

    window.addEventListener('erp-permissions-updated', handlePermissionsRefresh);
    return () => {
      window.removeEventListener('erp-permissions-updated', handlePermissionsRefresh);
    };
  }, [fetchEffectivePermissions]);

  // Close mobile drawer on route navigation & sync URL ?tab= query param
  useEffect(() => {
    setMobileMenuOpen(false);
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      setActiveOpsTabParam(params.get('tab'));
    }
  }, [pathname]);

  useEffect(() => {
    const handleOpsNav = (e: Event) => {
      const detail = (e as CustomEvent<{ tab?: string }>).detail;
      if (detail?.tab) {
        setActiveOpsTabParam(detail.tab);
      } else if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        setActiveOpsTabParam(params.get('tab'));
      }
    };
    const handlePop = () => {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        setActiveOpsTabParam(params.get('tab'));
      }
    };
    window.addEventListener('erp-roles-nav', handleOpsNav);
    window.addEventListener('popstate', handlePop);
    return () => {
      window.removeEventListener('erp-roles-nav', handleOpsNav);
      window.removeEventListener('popstate', handlePop);
    };
  }, []);

  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    if (nextDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  };

  const handleSignOut = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('auth_user');
    router.push('/auth/login');
  };

  // Facility Metadata
  const companyName = currentUser?.company?.name || 'Manufacturing Enterprise';
  const companyCategory =
    currentUser?.company?.industryCategory ||
    currentUser?.industryCategory ||
    'Heavy and Raw Materials';
  const companySubCategory =
    currentUser?.company?.subCategory ||
    currentUser?.subCategory ||
    'Industrial Manufacturing';
  const defaultUnit = currentUser?.company?.defaultUnit || 'MT';
  const tenantId = currentUser?.companyId || 'company_isolated_01';

  const isSuperAdmin = String(currentUser?.role || '').toUpperCase() === 'SUPER_ADMIN';
  const effectiveModuleSet = useMemo(() => {
    if (isSuperAdmin) return new Set<ErpModuleKey>(ALL_ERP_MODULE_KEYS);
    return new Set<ErpModuleKey>(allowedModules);
  }, [isSuperAdmin, allowedModules]);

  const companySector = useMemo(
    () => resolveSectorFromSubCategory(currentUser?.company?.subCategory || currentUser?.subCategory),
    [currentUser?.company?.subCategory, currentUser?.subCategory],
  );

  const permittedSpecializedOps: SpecializedOpsModuleMeta[] = useMemo(
    () => getPermittedSpecializedOps(allowedModules, companySector, isSuperAdmin),
    [allowedModules, companySector, isSuperAdmin],
  );

  // Navigation Links with module keys
  const navSections = [
    {
      title: 'Core Administration',
      items: [
        {
          moduleKey: 'dashboard' as ErpModuleKey,
          name: 'Plant Dashboard',
          href: '/dashboard',
          icon: LayoutDashboard,
          exact: true,
        },
        {
          moduleKey: 'users' as ErpModuleKey,
          name: 'Workforce & Roles',
          href: '/dashboard/users',
          icon: Users,
          badge: '10 Depts',
          badgeColor: 'bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300',
        },
        {
          moduleKey: 'super-admin' as ErpModuleKey,
          name: 'Super Admin Portal',
          href: '/dashboard/super-admin',
          icon: ShieldAlert,
          badge: unreadNotifCount > 0 ? `${unreadNotifCount} Alerts` : 'Control',
          badgeColor:
            unreadNotifCount > 0
              ? 'bg-rose-500 text-white font-extrabold animate-pulse'
              : 'bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300',
          exact: true,
        },

        {
          moduleKey: 'executive' as ErpModuleKey,
          name: 'Executive Portal',
          href: '/dashboard/executive',
          icon: Award,
          badge: 'Leadership',
          badgeColor: 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300',
        },
      ],
    },
    {
      title: 'Department Operations',
      items: [
        {
          moduleKey: 'quality' as ErpModuleKey,
          name: 'Quality Department',
          href: '/dashboard/quality',
          icon: ShieldCheck,
          badge: 'QA / QC',
          badgeColor: 'bg-cyan-100 dark:bg-cyan-900/50 text-cyan-700 dark:text-cyan-300',
        },
        {
          moduleKey: 'inventory' as ErpModuleKey,
          name: 'Inventory Department',
          href: '/dashboard/inventory',
          icon: Package,
          badge: 'Storage',
          badgeColor: 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300',
        },
        {
          moduleKey: 'finance' as ErpModuleKey,
          name: 'Finance Department',
          href: '/dashboard/finance',
          icon: Landmark,
          badge: 'Ledgers',
          badgeColor: 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300',
        },
        {
          moduleKey: 'hr' as ErpModuleKey,
          name: 'HR Department',
          href: '/dashboard/hr',
          icon: UserCheck,
          badge: 'Personnel',
          badgeColor: 'bg-violet-100 dark:bg-violet-900/50 text-violet-700 dark:text-violet-300',
        },
        {
          moduleKey: 'procurement' as ErpModuleKey,
          name: 'Procurement Dept',
          href: '/dashboard/procurement',
          icon: ShoppingCart,
          badge: 'Sourcing',
          badgeColor: 'bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300',
        },
        {
          moduleKey: 'sales' as ErpModuleKey,
          name: 'Sales Department',
          href: '/dashboard/sales',
          icon: TrendingUp,
          badge: 'Revenue',
          badgeColor: 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300',
        },
        {
          moduleKey: 'logistics' as ErpModuleKey,
          name: 'Logistics Department',
          href: '/dashboard/logistics',
          icon: Truck,
          badge: 'Fleet',
          badgeColor: 'bg-orange-100 dark:bg-orange-900/50 text-orange-700 dark:text-orange-300',
        },
        {
          moduleKey: 'gate-security' as ErpModuleKey,
          name: 'Gate Security',
          href: '/dashboard/gate-security',
          icon: ShieldAlert,
          badge: 'Access',
          badgeColor: 'bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300',
        },
      ],
    },
  ];

  // Dynamically filter sidebar items and hide empty sections for the logged-in user's role
  const filteredNavSections = navSections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => effectiveModuleSet.has(item.moduleKey)),
    }))
    .filter((section) => section.items.length > 0);

  const currentRouteModule = getRouteModuleKey(pathname);
  const isSpecializedTabUnauthorized =
    currentRouteModule === 'roles-hub' &&
    Boolean(activeOpsTabParam) &&
    !permittedSpecializedOps.some((op) => op.tabKey === activeOpsTabParam);

  const isRouteUnauthorized =
    permissionsLoaded &&
    Boolean(currentUser) &&
    !isSuperAdmin &&
    currentRouteModule !== null &&
    currentRouteModule !== 'dashboard' &&
    (currentRouteModule === 'roles-hub'
      ? permittedSpecializedOps.length === 0 || isSpecializedTabUnauthorized
      : !effectiveModuleSet.has(currentRouteModule));

  const isLinkActive = (href: string, exact?: boolean) => {
    if (exact) {
      return pathname === href;
    }
    return pathname === href || (pathname.startsWith(href) && href !== '/dashboard');
  };

  const renderSidebarContent = () => (
    <>
      {/* Sidebar Brand Header */}
      <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
        <Link href="/dashboard" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-sm shadow-blue-600/30 group-hover:scale-105 transition-transform shrink-0">
            <Factory className="w-4 h-4" />
          </div>
          <div>
            <div className="text-sm font-black tracking-tight text-slate-900 dark:text-white leading-tight">
              Manufacturing ERP
            </div>
            <div className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 leading-tight">
              Plant Operations Suite
            </div>
          </div>
        </Link>
      </div>

      {/* Navigation Sections */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-4 no-scrollbar">
        {filteredNavSections.map((section) => (
          <div key={section.title}>
            <div className="px-2.5 mb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              {section.title}
            </div>
            <nav className="space-y-0.5">
              {section.items.map((item) => {
                const active = isLinkActive(item.href, item.exact);
                const IconComponent = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg font-semibold text-xs transition-all ${
                      active
                        ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 shadow-sm border border-blue-200 dark:border-blue-900/50'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <IconComponent
                        className={`w-3.5 h-3.5 shrink-0 ${
                          active
                            ? 'text-blue-600 dark:text-blue-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      />
                      <span className="truncate">{item.name}</span>
                    </div>
                    {item.badge && (
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap shrink-0 ${
                          item.badgeColor || 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>
        ))}

        {/* Granular Specialized Operations Hub Section */}
        {permittedSpecializedOps.length > 0 && (
          <div>
            <div className="px-2.5 mb-1.5 flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              <span>Specialized Operations Hub</span>
              <span className="px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-950/70 text-[9px]">
                {permittedSpecializedOps.length}
              </span>
            </div>
            <nav className="space-y-0.5">
              {permittedSpecializedOps.map((op, idx) => {
                const isOnRolesPage = pathname.startsWith('/dashboard/roles');
                const active =
                  isOnRolesPage &&
                  (activeOpsTabParam ? activeOpsTabParam === op.tabKey : idx === 0);
                return (
                  <Link
                    key={op.key}
                    href={op.route}
                    onClick={() => {
                      setActiveOpsTabParam(op.tabKey);
                      window.dispatchEvent(
                        new CustomEvent('erp-roles-nav', {
                          detail: { sector: op.sector, tab: op.tabKey },
                        }),
                      );
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg font-semibold text-xs transition-all ${
                      active
                        ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 shadow-sm border border-amber-200 dark:border-amber-900/50'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                    }`}
                    title={op.description}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <Sparkles
                        className={`w-3.5 h-3.5 shrink-0 ${
                          active
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      />
                      <span className="truncate">{op.label}</span>
                    </div>
                  </Link>
                );
              })}
            </nav>
          </div>
        )}

        {/* Tenant Organization Metadata Box */}
        <div>
          <div className="px-2.5 mb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            Tenant Organization
          </div>
          <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <Building2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span className="truncate">{companyName}</span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
              <span>Sector:</span>
              <span className="font-semibold text-slate-700 dark:text-slate-300 truncate max-w-[115px]">
                {companySubCategory}
              </span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
              <span>Tenant ID:</span>
              <span className="font-mono text-slate-700 dark:text-slate-300 truncate max-w-[115px]">
                {tenantId}
              </span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
              <span>Default Unit:</span>
              <span className="font-bold text-slate-700 dark:text-slate-300">
                {defaultUnit}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Sidebar Footer: User Profile, Theme & Sign Out */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 flex items-center justify-center font-bold text-xs shrink-0">
            {currentUser?.firstName?.charAt(0) || 'U'}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
              {currentUser?.firstName || 'Enterprise User'}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {currentUser?.role || 'EXECUTIVE'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {mounted && (
            <button
              type="button"
              onClick={toggleTheme}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-slate-600" />}
            </button>
          )}

          <button
            type="button"
            onClick={handleSignOut}
            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
            title="Sign Out"
            aria-label="Sign Out"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex transition-colors duration-200">
      {/* ==================================================================== */}
      {/* 1. PERSISTENT DESKTOP LEFT SIDEBAR                                  */}
      {/* ==================================================================== */}
      <aside className="w-64 hidden md:flex flex-col flex-shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-colors z-30 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* ==================================================================== */}
      {/* 2. MOBILE TOP BAR & SLIDE-OVER DRAWER                                */}
      {/* ==================================================================== */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-3 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
            aria-label="Toggle Navigation Drawer"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
          <div className="flex items-center gap-2">
            <Factory className="w-4 h-4 text-blue-600" />
            <span className="font-black text-xs text-slate-900 dark:text-white truncate">
              {companyName}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {mounted && (
            <button
              type="button"
              onClick={toggleTheme}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
            >
              {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          )}
          <button
            type="button"
            onClick={handleSignOut}
            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Mobile Drawer Backdrop & Panel */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85%] bg-white dark:bg-slate-900 h-full flex flex-col z-10 shadow-2xl">
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 3. DYNAMIC CONTENT AREA (WITH ROUTE-LEVEL MODULE ENFORCEMENT)        */}
      {/* ==================================================================== */}
      <div className="flex-1 flex flex-col min-w-0 max-w-full overflow-x-hidden pt-14 md:pt-0">
        {isRouteUnauthorized ? (
          <div className="flex-1 flex items-center justify-center p-6">
            <div className="max-w-md w-full rounded-xl border border-red-200 dark:border-red-900/60 bg-white dark:bg-slate-900 p-6 shadow-sm text-center space-y-4">
              <div className="w-11 h-11 rounded-xl bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
                <Lock className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-black text-slate-900 dark:text-white">
                  Access Restricted (403)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Your assigned role (<span className="font-mono font-bold text-slate-700 dark:text-slate-300">{currentUser?.role}</span>) does not have permission to access the <span className="font-semibold">{currentRouteModule}</span> module in {companyName}. Contact your Super Admin if access is required.
                </p>
              </div>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-all"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Return to Plant Dashboard</span>
              </Link>
            </div>
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  );
}
