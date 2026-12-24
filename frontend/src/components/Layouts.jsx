import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bot,
  Building2,
  Calculator,
  CalendarCheck,
  ChevronDown,
  ClipboardList,
  Database,
  FileText,
  GitCompareArrows,
  LayoutDashboard,
  LogOut,
  Menu,
  Phone,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  UserCircle,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCompare } from '../context/CompareContext.jsx';
import {
  getConnectionState,
  isDemoMode,
  retryConnection,
  subscribeConnectionState,
} from '../api/client.js';
import { BrandLogo } from './UI.jsx';

const HELPLINES = [
  { label: 'Ambulance', number: '108' },
  { label: 'Emergency', number: '112' },
  { label: 'Health', number: '104' },
  { label: 'Maternal', number: '102' },
  { label: 'Mental Health', number: '14416' },
];

function HelplineBar() {
  return (
    <div className="bg-brand-800">
      <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-12 h-8 flex items-center justify-start sm:justify-end gap-x-5 overflow-x-auto hn-no-scrollbar whitespace-nowrap text-[11px]">
        <span className="inline-flex items-center gap-1.5 text-white/55 shrink-0">
          <Phone className="h-3 w-3 text-accent/85" />
          24×7 Helplines:
        </span>
        {HELPLINES.map(({ label, number }) => (
          <a
            key={number}
            href={`tel:${number}`}
            className="inline-flex items-center gap-1 text-white/80 hover:text-white transition shrink-0"
          >
            <span>{label}</span>
            <strong className="font-semibold text-accent tabular-nums">{number}</strong>
          </a>
        ))}
      </div>
    </div>
  );
}

function ConnectionStatusBanner({ compact = false }) {
  const [conn, setConn] = useState(getConnectionState());
  const [retrying, setRetrying] = useState(false);

  useEffect(() => subscribeConnectionState(setConn), []);

  if (conn.status !== 'offline' && conn.status !== 'config-error') {
    return null;
  }

  const isConfigError = conn.status === 'config-error';

  const handleRetry = async () => {
    setRetrying(true);
    try {
      await retryConnection();
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div
      role="alert"
      className={`${compact ? 'px-4 py-2.5 sm:px-6' : 'mx-auto w-full max-w-[1440px] px-5 py-2.5 sm:px-8 lg:px-12'} border-b ${
        isConfigError
          ? 'border-rose-200 bg-rose-50 text-rose-950'
          : 'border-amber-200 bg-amber-50 text-amber-950'
      }`}
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs">
        <div className="flex items-start sm:items-center gap-2">
          <WifiOff className={`h-4 w-4 shrink-0 mt-0.5 sm:mt-0 ${isConfigError ? 'text-rose-700' : 'text-amber-700'}`} />
          <span>
            <strong className="font-semibold">
              {isConfigError ? 'Backend configuration error:' : 'Live backend unreachable:'}
            </strong>{' '}
            {conn.lastError || 'Cannot reach the server right now. Please try again.'}
          </span>
        </div>
        {!isConfigError && (
          <button
            type="button"
            onClick={handleRetry}
            disabled={retrying}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-950 hover:bg-amber-100 disabled:opacity-60 transition"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${retrying ? 'animate-spin' : ''}`} />
            {retrying ? 'Retrying...' : 'Retry connection'}
          </button>
        )}
      </div>
    </div>
  );
}

function SiteFooter() {
  const demoMode = isDemoMode();

  return (
    <footer className="relative z-[7] mt-auto border-t border-line bg-surface">
      <div className="mx-auto w-full max-w-[1440px] px-5 py-8 sm:px-8 lg:px-12 space-y-5">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <BrandLogo />
            <p className="text-xs text-ink-muted">
              Healthcare discovery, indicative cost estimates, and care planning in Bhopal.
            </p>
          </div>
          <nav className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-ink-secondary" aria-label="Footer navigation">
            <Link to="/hospitals" className="hover:text-brand-700 transition">Hospitals</Link>
            <Link to="/doctors" className="hover:text-brand-700 transition">Doctors</Link>
            <Link to="/cost-estimator" className="hover:text-brand-700 transition">Cost Estimator</Link>
            <Link to="/compare" className="hover:text-brand-700 transition">Compare</Link>
            <Link to="/assistant" className="hover:text-brand-700 transition">Assistant</Link>
            <Link to="/reports" className="hover:text-brand-700 transition">Reports</Link>
            <Link to="/planner" className="hover:text-brand-700 transition">Planner</Link>
            <Link to="/about" className="hover:text-brand-700 transition">About &amp; Safety</Link>
            <Link to="/admin/login" className="hover:text-brand-700 transition">Admin Portal</Link>
          </nav>
        </div>
        <div className="pt-4 border-t border-line flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[11px] text-ink-muted">
          <p>
            © {new Date().getFullYear()} AyuSetu · Demo directory data &amp; indicative estimates only — not a substitute for licensed medical care or official hospital quotes.
            {demoMode && (
              <span className="ml-2 text-brand-700 font-medium">· Explicit demo mode (VITE_USE_MOCK=true)</span>
            )}
          </p>
          <p className="shrink-0 text-ink-secondary">
            Helplines: <strong className="font-semibold text-rose-700">108</strong> · <strong className="font-semibold text-rose-700">112</strong> · 104 · 102 · 14416
          </p>
        </div>
      </div>
    </footer>
  );
}

const topNavLinkClass = ({ isActive }) =>
  `text-sm whitespace-nowrap transition py-1 border-b-2 ${
    isActive
      ? 'border-accent text-white font-medium'
      : 'border-transparent text-white/75 hover:text-white'
  }`;

export function PublicLayout() {
  const { user, isAdmin } = useAuth();
  const location = useLocation();
  const isHome = location.pathname === '/';
  const [menuOpen, setMenuOpen] = useState(false);

  const links = [
    ['/hospitals', 'Hospitals'],
    ['/doctors', 'Doctors'],
    ['/cost-estimator', 'Cost Estimator'],
    ['/about', 'About'],
  ];

  return (
    <div className="min-h-screen flex flex-col bg-canvas overflow-x-clip">
      <header className="sticky top-0 z-40 bg-brand-700 text-white">
        <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-12 h-16 flex items-center justify-between md:grid md:grid-cols-[1fr_auto_1fr] gap-4">
          {/* Left: Logo */}
          <div className="flex items-center justify-start">
            <Link to="/" className="shrink-0 focus:outline-none focus:ring-2 focus:ring-accent/60 rounded">
              <BrandLogo inverted />
            </Link>
          </div>

          {/* Center: Navigation */}
          <nav className="hidden md:flex items-center justify-center gap-7" aria-label="Primary navigation">
            {links.map(([to, label]) => (
              <NavLink key={to} to={to} className={topNavLinkClass}>
                {label}
              </NavLink>
            ))}
          </nav>

          {/* Right: Log in & Get started */}
          <div className="hidden md:flex items-center justify-end gap-3 shrink-0">
            {user ? (
              <Link to={isAdmin ? '/admin' : '/dashboard'} className="hn-btn-accent py-1.5 px-4 text-xs">
                {isAdmin ? 'Admin Console' : 'Dashboard'}
              </Link>
            ) : (
              <>
                <Link to="/login" className="text-sm font-medium text-white/85 hover:text-white px-2.5 py-1 transition">
                  Log in
                </Link>
                <Link to="/register" className="hn-btn-accent py-1.5 px-4 text-xs">
                  Get started
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden justify-self-end p-2 rounded-md text-white/85 hover:bg-brand-600"
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {menuOpen && (
          <div className="md:hidden border-t border-white/10 bg-brand-800 px-4 py-4 space-y-1">
            {[['/', 'Home'], ...links, ['/compare', 'Compare']].map(([to, label]) => (
              <Link
                key={to}
                to={to}
                onClick={() => setMenuOpen(false)}
                className="block rounded-md px-3 py-2 text-sm text-white/90 hover:bg-brand-700"
              >
                {label}
              </Link>
            ))}
            <div className="pt-3 mt-2 border-t border-white/10 flex flex-col gap-2">
              {user ? (
                <Link to={isAdmin ? '/admin' : '/dashboard'} onClick={() => setMenuOpen(false)} className="hn-btn-accent w-full text-xs">
                  Open {isAdmin ? 'Admin Console' : 'Dashboard'}
                </Link>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMenuOpen(false)} className="rounded-md border border-white/25 px-3 py-2 text-center text-xs font-medium text-white hover:bg-brand-700">Log in</Link>
                  <Link to="/register" onClick={() => setMenuOpen(false)} className="hn-btn-accent w-full text-xs">Get started</Link>
                </>
              )}
            </div>
          </div>
        )}
        <HelplineBar />
      </header>

      <ConnectionStatusBanner />

      <main className={`flex-1 min-h-[calc(100vh-6rem)] ${isHome ? '' : 'bg-canvas'}`}>
        {isHome ? (
          <Outlet />
        ) : (
          <>
            <div className="bg-brand-700 h-10" aria-hidden="true" />
            <div className="relative z-[2] -mt-6 rounded-t-[2rem] bg-canvas min-h-[calc(100vh-8.5rem)] pt-4 pb-8">
              <Outlet />
            </div>
          </>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}

const signedInPrimaryNav = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/hospitals', label: 'Hospitals' },
  { to: '/cost-estimator', label: 'Cost Estimator' },
  { to: '/assistant', label: 'Assistant' },
  { to: '/planner', label: 'Planner' },
];

const guestPrimaryNav = [
  { to: '/hospitals', label: 'Hospitals' },
  { to: '/doctors', label: 'Doctors' },
  { to: '/cost-estimator', label: 'Cost Estimator' },
  { to: '/compare', label: 'Compare' },
];

const drawerPatientNav = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/hospitals', label: 'Hospitals', icon: Building2 },
  { to: '/doctors', label: 'Doctors', icon: Stethoscope },
  { to: '/cost-estimator', label: 'Cost Estimator', icon: Calculator },
  { to: '/compare', label: 'Compare', icon: GitCompareArrows, showCompareBadge: true },
  { to: '/assistant', label: 'Assistant (EN/HI)', icon: Bot },
  { to: '/reports', label: 'Lab Reports', icon: FileText },
  { to: '/planner', label: 'Planner', icon: CalendarCheck },
  { to: '/profile', label: 'Profile & Settings', icon: UserCircle },
];

export function AppShell() {
  const { user, isAdmin, logout } = useAuth();
  const { selectedIds } = useCompare();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        setAccountOpen(false);
        setDrawerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const handleLogout = () => {
    setAccountOpen(false);
    setDrawerOpen(false);
    logout();
    navigate('/');
  };

  const firstName = user?.fullName?.split(' ')[0] || 'Account';
  const primaryNav = user ? signedInPrimaryNav : guestPrimaryNav;

  return (
    <div className="min-h-screen bg-canvas flex flex-col overflow-x-clip">
      <header className="sticky top-0 z-40 bg-brand-700 text-white">
        <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-12 h-16 flex items-center justify-between md:grid md:grid-cols-[1fr_auto_1fr] gap-4">
          {/* Left: Logo */}
          <div className="flex items-center justify-start">
            <Link to={user ? '/dashboard' : '/'} className="shrink-0 focus:outline-none focus:ring-2 focus:ring-accent/60 rounded">
              <BrandLogo inverted />
            </Link>
          </div>

          {/* Center: Navigation */}
          <nav className="hidden md:flex items-center justify-center gap-6" aria-label="Workspace navigation">
            {primaryNav.map(({ to, label }) => (
              <NavLink key={to} to={to} className={topNavLinkClass}>
                {label}
                {to === '/compare' && selectedIds.length > 0 && (
                  <span className="ml-1 text-xs text-accent tabular-nums">({selectedIds.length})</span>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Right: Account / Auth */}
          <div className="hidden md:flex items-center justify-end gap-3 shrink-0">
            {user ? (
              <>
                {selectedIds.length > 0 && (
                  <Link
                    to="/compare"
                    className="inline-flex items-center gap-1.5 rounded-md border border-accent/60 bg-brand-800 px-2.5 py-1 text-xs font-medium text-accent hover:bg-brand-900 transition"
                  >
                    <GitCompareArrows className="h-3.5 w-3.5" />
                    Compare ({selectedIds.length})
                  </Link>
                )}
                <div className="relative" ref={accountRef}>
                  <button
                    type="button"
                    onClick={() => setAccountOpen((o) => !o)}
                    aria-expanded={accountOpen}
                    aria-haspopup="menu"
                    className="inline-flex items-center gap-1.5 rounded-md border border-white/20 px-2.5 py-1.5 text-sm font-medium text-white hover:bg-brand-600 transition"
                  >
                    <span className="max-w-[120px] truncate">{firstName}</span>
                    <ChevronDown className={`h-3.5 w-3.5 text-white/75 transition-transform ${accountOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {accountOpen && (
                    <div
                      role="menu"
                      className="absolute right-0 mt-2 w-52 rounded-lg border border-line bg-surface shadow-pop py-1.5 z-50 fade-in text-ink"
                    >
                      <div className="px-3.5 py-2 border-b border-line">
                        <p className="text-xs font-semibold text-ink truncate">{user.fullName}</p>
                        <p className="text-[11px] text-ink-muted truncate">{user.email}</p>
                      </div>
                      <div className="py-1">
                        {[
                          ['/doctors', 'Doctors', Stethoscope],
                          ['/reports', 'Lab Reports', FileText],
                          ['/compare', `Compare Hospitals${selectedIds.length > 0 ? ` (${selectedIds.length})` : ''}`, GitCompareArrows],
                          ['/profile', 'Profile & Settings', UserCircle],
                        ].map(([to, label, Icon]) => (
                          <Link
                            key={to}
                            to={to}
                            role="menuitem"
                            onClick={() => setAccountOpen(false)}
                            className="flex items-center gap-2.5 px-3.5 py-2 text-xs text-ink-secondary hover:bg-subtle hover:text-ink transition"
                          >
                            <Icon className="h-3.5 w-3.5 text-ink-muted" />
                            {label}
                          </Link>
                        ))}
                        {isAdmin && (
                          <Link
                            to="/admin"
                            role="menuitem"
                            onClick={() => setAccountOpen(false)}
                            className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-brand-700 hover:bg-brand-50 transition"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            Admin Console
                          </Link>
                        )}
                      </div>
                      <div className="border-t border-line pt-1">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left text-xs text-rose-700 hover:bg-rose-50 transition"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          Sign out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link to="/login" className="text-sm font-medium text-white/85 hover:text-white px-2 py-1 transition">
                  Log in
                </Link>
                <Link to="/register" className="hn-btn-accent py-1.5 px-3.5 text-xs">
                  Get started
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="md:hidden p-2 rounded-md text-white/85 hover:bg-brand-600"
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
        <HelplineBar />
      </header>

      {/* Mobile slide-over menu */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-ink/45" onClick={() => setDrawerOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] bg-surface h-full shadow-pop flex flex-col border-r border-line">
            <div className="flex h-16 items-center justify-between px-4 bg-brand-700 text-white">
              <BrandLogo inverted />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 rounded-md text-white/80 hover:bg-brand-600"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
              {drawerPatientNav.map(({ to, label, icon: Icon, showCompareBadge }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setDrawerOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center justify-between rounded-md px-3 py-2 text-sm transition ${
                      isActive ? 'bg-brand-50 text-brand-700 font-medium' : 'text-ink-secondary hover:bg-subtle hover:text-ink'
                    }`
                  }
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    {label}
                  </span>
                  {showCompareBadge && selectedIds.length > 0 && (
                    <span className="text-xs font-semibold text-brand-700 bg-accent px-1.5 py-0.5 rounded tabular-nums">{selectedIds.length}</span>
                  )}
                </NavLink>
              ))}
              {isAdmin && (
                <Link
                  to="/admin"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-2.5 rounded-md px-3 py-2 mt-2 text-sm font-medium text-brand-700 hover:bg-brand-50"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Admin Console
                </Link>
              )}
            </nav>

            <div className="border-t border-line p-4 space-y-3 bg-subtle/40">
              <p className="text-[11px] text-ink-muted">
                Emergency (India): <strong className="text-rose-700">108 / 112</strong>
              </p>
              {user ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="hn-btn-secondary w-full text-xs"
                >
                  <LogOut className="h-3.5 w-3.5" /> Sign out
                </button>
              ) : (
                <div className="flex flex-col gap-2">
                  <Link to="/login" onClick={() => setDrawerOpen(false)} className="hn-btn-primary w-full text-xs">Log in</Link>
                  <Link to="/register" onClick={() => setDrawerOpen(false)} className="hn-btn-secondary w-full text-xs">Create account</Link>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      <ConnectionStatusBanner />

      <div className="bg-brand-700 h-10 shrink-0" aria-hidden="true" />
      <main className="relative z-[2] -mt-6 rounded-t-[2rem] bg-canvas flex-1 min-h-[calc(100vh-8.5rem)] w-full">
        <div className="mx-auto w-full max-w-[1440px] px-5 py-9 sm:px-8 sm:py-11 lg:px-12">
          <Outlet />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

const adminNav = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/hospitals', label: 'Hospitals', icon: Building2 },
  { to: '/admin/doctors', label: 'Doctors', icon: Stethoscope },
  { to: '/admin/treatments', label: 'Treatments', icon: ClipboardList },
  { to: '/admin/costs', label: 'Cost Records', icon: Database },
  { to: '/admin/activity', label: 'Activity Logs', icon: Activity },
];

export function AdminShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const SidebarInner = () => (
    <div className="flex h-full flex-col bg-brand-700 text-white">
      <div className="flex h-16 items-center justify-between px-5 border-b border-white/10">
        <Link to="/admin" className="flex flex-col leading-tight">
          <BrandLogo inverted />
          <span className="text-[11px] text-accent/90 pl-9 -mt-1 font-medium">Admin</span>
        </Link>
        <button onClick={() => setDrawerOpen(false)} className="lg:hidden p-1.5 text-white/75 hover:text-white" aria-label="Close sidebar">
          <X className="h-4 w-4" />
        </button>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {adminNav.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition border-l-2 ${
                isActive
                  ? 'border-accent bg-brand-800 text-white font-medium'
                  : 'border-transparent text-white/75 hover:bg-brand-600/60 hover:text-white'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            {label}
          </NavLink>
        ))}
        <div className="pt-4 mt-4 border-t border-white/10">
          <Link to="/dashboard" className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-white/75 hover:bg-brand-600/60 hover:text-white transition">
            <LayoutDashboard className="h-4 w-4 shrink-0" />
            Patient View
          </Link>
        </div>
      </nav>
      <div className="border-t border-white/10 p-4 space-y-2.5 bg-brand-800/50">
        <div>
          <p className="text-xs font-medium text-white truncate">{user?.fullName}</p>
          <p className="text-[11px] text-white/65 truncate">{user?.email}</p>
        </div>
        <button
          onClick={() => { logout(); navigate('/admin/login'); }}
          className="w-full inline-flex items-center justify-center gap-2 rounded-md border border-white/20 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-600/60 transition"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas flex">
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">
        <SidebarInner />
      </aside>
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-ink/45" onClick={() => setDrawerOpen(false)} />
          <aside className="relative w-64 max-w-[85vw] h-full shadow-pop">
            <SidebarInner />
          </aside>
        </div>
      )}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-14 bg-surface border-b border-line px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => setDrawerOpen(true)} className="lg:hidden p-1.5 rounded-md text-ink-secondary hover:bg-subtle" aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-medium text-ink">Administration</span>
          </div>
          <span className="text-[11px] font-semibold text-brand-700 bg-accent px-2 py-0.5 rounded">
            ROLE_ADMIN
          </span>
        </header>
        <ConnectionStatusBanner compact />
        <div className="bg-brand-700 h-7 shrink-0" aria-hidden="true" />
        <main className="relative z-[2] -mt-5 rounded-t-[1.75rem] bg-canvas flex-1 p-5 sm:p-7 lg:p-9 w-full max-w-6xl">
          <Outlet />
        </main>
        <footer className="border-t border-line bg-surface px-4 py-3 sm:px-6 text-[11px] text-ink-muted flex flex-wrap items-center justify-between gap-2">
          <span>© {new Date().getFullYear()} AyuSetu · Administration</span>
          <span>Changes are logged in Activity Logs.</span>
        </footer>
      </div>
    </div>
  );
}
