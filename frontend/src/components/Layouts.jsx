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
  FolderHeart,
  GitCompareArrows,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  PhoneCall,
  Search,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import api from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCompare } from '../context/CompareContext.jsx';
import { BrandLogo, BrandMark, Modal } from './UI.jsx';

function SiteFooter() {
  return (
    <footer className="bg-[#0B2336] text-slate-300 border-t border-white/10">
      <div className="w-full px-4 py-12 sm:px-6 lg:px-8 xl:px-10">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          <div className="sm:col-span-2 space-y-3">
            <BrandLogo dark />
            <p className="text-sm text-slate-300/90 max-w-sm leading-relaxed">
              Smart Healthcare. Transparent Costs. Better Decisions. A calm, trustworthy healthcare navigation platform starting in Bhopal, Madhya Pradesh.
            </p>
            <div className="inline-flex items-center gap-2 rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-1.5 text-xs text-red-100">
              <PhoneCall className="h-3.5 w-3.5 text-red-300" />
              <span>Emergency (India): <strong className="text-white">108</strong> · <strong className="text-white">112</strong></span>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">AI Health Tools</h3>
            <ul className="space-y-2 text-sm text-slate-300/90">
              <li><Link to="/assistant" className="hover:text-[#5EEAD4] transition">AI Assistant</Link></li>
              <li><Link to="/cost-estimator" className="hover:text-[#5EEAD4] transition">Cost Estimator</Link></li>
              <li><Link to="/reports" className="hover:text-[#5EEAD4] transition">Report Summarizer</Link></li>
              <li><Link to="/planner" className="hover:text-[#5EEAD4] transition">Health Planner</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">Find Healthcare</h3>
            <ul className="space-y-2 text-sm text-slate-300/90">
              <li><Link to="/hospitals" className="hover:text-[#5EEAD4] transition">Hospitals &amp; Maps</Link></li>
              <li><Link to="/doctors" className="hover:text-[#5EEAD4] transition">Find Doctors</Link></li>
              <li><Link to="/compare" className="hover:text-[#5EEAD4] transition">Compare Hospitals</Link></li>
              <li><Link to="/hospitals?emergencyOnly=true" className="hover:text-[#5EEAD4] transition">Emergency Facilities</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">Platform</h3>
            <ul className="space-y-2 text-sm text-slate-300/90">
              <li><Link to="/about" className="hover:text-[#5EEAD4] transition">About &amp; Safety</Link></li>
              <li><Link to="/login" className="hover:text-[#5EEAD4] transition">Patient Login</Link></li>
              <li><Link to="/register" className="hover:text-[#5EEAD4] transition">Create Account</Link></li>
              <li><Link to="/admin/login" className="hover:text-[#5EEAD4] transition">Admin Portal</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} HealthNavigator AI · Team CODE WARRIOR · HACKXCRAFT</p>
          <p>Educational navigation only — not medical diagnosis, prescriptions, or guaranteed quotes. Sample data tagged <code className="text-slate-300">SAMPLE_DEMO</code>.</p>
        </div>
      </div>
    </footer>
  );
}

export function PublicLayout() {
  const { user, isAdmin } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems = [
    ['/', 'Home', true],
    ['/hospitals', 'Hospitals', false],
    ['/doctors', 'Doctors', false],
    ['/cost-estimator', 'Cost Estimator', false],
    ['/about', 'About & Safety', false],
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F1F5F9] overflow-x-clip">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#E2E8F0]">
        <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="shrink-0">
            <BrandLogo />
          </Link>

          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map(([to, label, end]) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'text-[#0D9488] bg-[#F0FDFA] font-semibold'
                      : 'text-[#475569] hover:text-[#0F172A] hover:bg-slate-100'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            <span className="hidden xl:inline-flex items-center gap-1.5 rounded-full bg-[#FEF2F2] border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-[#DC2626]">
              Emergency: 108 / 112
            </span>
            {user ? (
              <Link to={isAdmin ? '/admin' : '/dashboard'} className="hn-btn-primary py-2 text-sm">
                Open {isAdmin ? 'Admin Console' : 'Dashboard'}
              </Link>
            ) : (
              <>
                <Link to="/login" className="hn-btn-secondary py-2 text-sm">Log In</Link>
                <Link to="/register" className="hn-btn-primary py-2 text-sm">Get Started</Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="lg:hidden p-2 rounded-lg text-[#475569] hover:bg-slate-100"
            aria-label="Toggle menu"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {menuOpen && (
          <div className="lg:hidden border-t border-[#E2E8F0] bg-white px-4 py-4 space-y-1.5 shadow-lg">
            {navItems.map(([to, label]) => (
              <Link
                key={to}
                to={to}
                onClick={() => setMenuOpen(false)}
                className="block rounded-lg px-3 py-2 text-sm font-medium text-[#334155] hover:bg-slate-50"
              >
                {label}
              </Link>
            ))}
            <div className="pt-3 mt-2 border-t border-[#E2E8F0] flex flex-col gap-2">
              {user ? (
                <Link to={isAdmin ? '/admin' : '/dashboard'} onClick={() => setMenuOpen(false)} className="hn-btn-primary w-full text-sm">
                  Open Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMenuOpen(false)} className="hn-btn-secondary w-full text-sm">Log In</Link>
                  <Link to="/register" onClick={() => setMenuOpen(false)} className="hn-btn-primary w-full text-sm">Get Started</Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <SiteFooter />
    </div>
  );
}

const sidebarGroups = [
  {
    heading: 'OVERVIEW',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
    ],
  },
  {
    heading: 'AI HEALTH TOOLS',
    items: [
      { to: '/assistant', label: 'AI Assistant', icon: Bot },
      { to: '/cost-estimator', label: 'Cost Estimator', icon: Calculator },
      { to: '/reports', label: 'Report Summarizer', icon: FileText, matchExactPath: true },
    ],
  },
  {
    heading: 'FIND HEALTHCARE',
    items: [
      { to: '/hospitals', label: 'Hospitals & Maps', icon: Building2 },
      { to: '/doctors', label: 'Find Doctors', icon: Stethoscope },
      { to: '/compare', label: 'Compare Hospitals', icon: GitCompareArrows, showCompareBadge: true },
    ],
  },
  {
    heading: 'MY HEALTH',
    items: [
      { to: '/planner', label: 'Health Planner', icon: CalendarCheck },
      { to: '/reports?view=history', label: 'My Reports', icon: FolderHeart, isReportsHistory: true },
      { to: '/profile', label: 'My Profile', icon: UserCircle },
    ],
  },
];

const mobileBottomNav = [
  { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/assistant', label: 'AI Chat', icon: Bot },
  { to: '/cost-estimator', label: 'Costs', icon: Calculator },
  { to: '/hospitals', label: 'Hospitals', icon: Building2 },
  { to: '/reports', label: 'Reports', icon: FileText },
];

const careMenuItems = [
  { to: '/hospitals', label: 'Hospitals & Maps', desc: 'Interactive Bhopal OpenStreetMap pins', icon: Building2 },
  { to: '/doctors', label: 'Find Doctors', desc: 'Filter sample specialists & languages', icon: Stethoscope },
  { to: '/compare', label: 'Compare Hospitals', desc: 'Side-by-side matrix (up to 4)', icon: GitCompareArrows, showCompareBadge: true },
];

const healthMenuItems = [
  { to: '/planner', label: 'Health Planner', desc: 'Appointments, reminders & notes', icon: CalendarCheck },
  { to: '/reports?view=history', label: 'My Reports', desc: 'Saved OCR uploads & summaries', icon: FolderHeart, isReportsHistory: true },
  { to: '/profile', label: 'My Profile', desc: 'Account details & password', icon: UserCircle },
];

function NavDropdown({ id, label, items, active, openMenu, setOpenMenu, isItemActive, selectedIds }) {
  const isOpen = openMenu === id;
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpenMenu(isOpen ? null : id)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className={`relative inline-flex items-center gap-1 rounded-xl px-2.5 xl:px-3 py-2 text-[13px] transition-all duration-150 whitespace-nowrap ${
          active || isOpen
            ? 'bg-[#F0FDFA] text-[#0F766E] font-semibold'
            : 'text-[#475569] font-medium hover:bg-slate-100 hover:text-[#0F172A]'
        }`}
      >
        <span>{label}</span>
        <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-150 ${isOpen ? 'rotate-180 text-[#0D9488]' : 'text-[#94A3B8]'}`} />
        {active && (
          <span className="absolute inset-x-2.5 -bottom-[14px] h-[2px] rounded-full bg-[#0D9488]" aria-hidden="true" />
        )}
      </button>

      {isOpen && (
        <div
          role="menu"
          className="absolute left-0 mt-2.5 w-72 rounded-2xl bg-white border border-[#E2E8F0] p-2 z-50 hn-modal-in"
          style={{ boxShadow: '0 20px 44px -14px rgba(11, 35, 54, 0.18), 0 4px 12px rgba(15, 23, 42, 0.05)' }}
        >
          {items.map((item) => {
            const Icon = item.icon;
            const itemActive = isItemActive(item);
            return (
              <Link
                key={item.to}
                to={item.to}
                role="menuitem"
                onClick={() => setOpenMenu(null)}
                className={`flex items-start gap-3 rounded-xl px-3 py-2.5 transition ${
                  itemActive ? 'bg-[#F0FDFA] text-[#0F766E]' : 'hover:bg-[#F8FAFC] text-[#0F172A]'
                }`}
              >
                <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                  itemActive
                    ? 'bg-white border-[#CCFBF1] text-[#0D9488]'
                    : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#475569]'
                }`}>
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold truncate">{item.label}</span>
                    {item.showCompareBadge && selectedIds.length > 0 && (
                      <span className="rounded-full bg-[#F0FDFA] border border-[#CCFBF1] px-1.5 py-0.5 text-[10px] font-bold text-[#0D9488] tabular-nums">
                        {selectedIds.length}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#64748B] leading-snug mt-0.5">{item.desc}</p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function AppShell() {
  const { user, isAdmin, logout, updateUser } = useAuth();
  const { selectedIds } = useCompare();
  const navigate = useNavigate();
  const location = useLocation();
  const navAreaRef = useRef(null);
  const accountRef = useRef(null);
  const searchInputRef = useRef(null);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [specialties, setSpecialties] = useState([]);
  const [lang, setLang] = useState(() => user?.preferredLanguage || localStorage.getItem('hn_lang') || 'EN');

  useEffect(() => {
    api.get('/public/filters').then((res) => setSpecialties(res.data?.hospitalSpecialties || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (user?.preferredLanguage && user.preferredLanguage !== lang) {
      setLang(user.preferredLanguage);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.preferredLanguage]);

  useEffect(() => {
    setOpenMenu(null);
    setAccountOpen(false);
    setDrawerOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountOpen(false);
      }
      if (navAreaRef.current && !navAreaRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setAccountOpen(false);
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 40);
    }
  }, [searchOpen]);

  const handleLanguageChange = async (nextLang) => {
    setLang(nextLang);
    localStorage.setItem('hn_lang', nextLang);
    if (user) {
      try {
        const res = await api.put('/auth/account', {
          fullName: user.fullName,
          phone: user.phone || '',
          preferredLanguage: nextLang,
        });
        updateUser(res.data);
      } catch {
        // Keep local language preference even if update fails
      }
    }
  };

  const handleLogout = () => {
    setAccountOpen(false);
    setDrawerOpen(false);
    logout();
    navigate('/');
  };

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    setDrawerOpen(false);
    setSearchOpen(false);
    if (!q) {
      navigate('/hospitals');
      return;
    }
    const exactSpec = specialties.find((s) => s.toLowerCase() === q.toLowerCase());
    if (exactSpec) {
      navigate(`/hospitals?specialty=${encodeURIComponent(exactSpec)}`);
      return;
    }
    navigate(`/hospitals?q=${encodeURIComponent(q)}`);
  };

  const isNavItemActive = (item) => {
    const onHistory = location.pathname === '/reports' && new URLSearchParams(location.search).get('view') === 'history';
    if (item.isReportsHistory) return onHistory;
    if (item.matchExactPath) return location.pathname === '/reports' && !onHistory;
    if (item.end) return location.pathname === item.to;
    return location.pathname.startsWith(item.to);
  };

  const isCareActive = careMenuItems.some((item) => isNavItemActive(item));
  const isHealthActive = healthMenuItems.some((item) => isNavItemActive(item));

  const firstName = user?.fullName?.split(' ')[0] || 'Guest';
  const initials = (user?.fullName || 'G')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const directNavItems = [
    { to: '/dashboard', label: 'Dashboard', end: true },
    { to: '/assistant', label: 'AI Assistant', shortLabel: 'AI Chat' },
    { to: '/cost-estimator', label: 'Cost Estimator', shortLabel: 'Costs' },
    { to: '/reports', label: 'Reports', matchExactPath: true },
  ];

  const renderMobileDrawer = () => (
    <div className="flex h-full flex-col bg-[#0B2336] text-slate-200 select-none">
      <div className="flex h-16 items-center justify-between px-4 border-b border-white/10 shrink-0">
        <Link to={user ? '/dashboard' : '/'} onClick={() => setDrawerOpen(false)} className="min-w-0">
          <BrandLogo dark />
        </Link>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Mobile Global Search inside drawer */}
      <form onSubmit={handleGlobalSearch} className="px-3 pt-3 pb-1">
        <div className="flex items-center rounded-xl bg-white/10 border border-white/15 px-3 h-10 focus-within:border-[#5EEAD4]">
          <Search className="h-4 w-4 text-slate-300 shrink-0 mr-2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search hospitals, specialties..."
            className="min-w-0 flex-1 bg-transparent text-xs text-white placeholder-slate-300/75 focus:outline-none"
            aria-label="Search healthcare"
          />
        </div>
      </form>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5 hn-no-scrollbar" aria-label="Mobile navigation">
        {sidebarGroups.map((group) => (
          <div key={group.heading} className="space-y-1">
            <p className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400/90">
              {group.heading}
            </p>
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = isNavItemActive(item);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setDrawerOpen(false)}
                  className={`group relative flex items-center justify-between rounded-xl px-3 py-2.5 text-[13px] transition ${
                    active
                      ? 'bg-gradient-to-r from-[#0D9488] to-[#0F766E] text-white font-semibold shadow-sm'
                      : 'text-slate-300 font-medium hover:bg-white/[0.07] hover:text-white'
                  }`}
                >
                  {active && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[#99F6E4]" aria-hidden="true" />}
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="h-[18px] w-[18px] shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.showCompareBadge && selectedIds.length > 0 && (
                    <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                      active ? 'bg-white/25 text-white' : 'bg-[#14B8A6]/20 text-[#5EEAD4]'
                    }`}>
                      {selectedIds.length}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}

        {isAdmin && (
          <div className="pt-3 border-t border-white/10">
            <Link
              to="/admin"
              onClick={() => setDrawerOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-semibold text-[#5EEAD4] hover:bg-white/10 transition"
            >
              <ShieldCheck className="h-[18px] w-[18px] shrink-0" />
              <span>Admin Console</span>
            </Link>
          </div>
        )}
      </nav>

      <div className="border-t border-white/10 p-3 space-y-1.5 shrink-0 bg-[#071826]/60">
        <button
          type="button"
          onClick={() => { setDrawerOpen(false); setEmergencyOpen(true); }}
          className="w-full flex items-center gap-2.5 rounded-xl bg-[#DC2626]/15 hover:bg-[#DC2626]/25 border border-[#DC2626]/30 text-red-100 px-3 py-2 text-[13px] font-semibold transition"
        >
          <ShieldAlert className="h-[18px] w-[18px] text-red-400 shrink-0" />
          <span className="truncate">Emergency (108 / 112)</span>
        </button>

        {user ? (
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 rounded-xl text-slate-300 hover:bg-white/10 hover:text-white px-3 py-2 text-[13px] font-medium transition"
          >
            <LogOut className="h-[18px] w-[18px] shrink-0" />
            <span>Logout</span>
          </button>
        ) : (
          <Link
            to="/login"
            onClick={() => setDrawerOpen(false)}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white px-3 py-2 text-[13px] font-semibold transition"
          >
            <UserCircle className="h-[18px] w-[18px] shrink-0" />
            <span>Sign In</span>
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F1F5F9] flex flex-col overflow-x-clip">
      {/* Mobile Navigation Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true" aria-label="Main navigation menu">
          <div className="fixed inset-0 bg-[#0B2336]/55 backdrop-blur-[1px]" onClick={() => setDrawerOpen(false)} />
          <aside className="relative z-10 w-72 max-w-[84vw] h-full shadow-2xl">
            {renderMobileDrawer()}
          </aside>
        </div>
      )}

      {/* Single Premium Horizontal Top Navbar */}
      <header className="sticky top-0 z-40 h-16 bg-white/95 backdrop-blur-md border-b border-[#E2E8F0]">
        <div className="w-full h-full px-3 sm:px-6 lg:px-8 xl:px-10 flex items-center justify-between gap-2 xl:gap-4">
          {/* Left: Hamburger (mobile) + Brand */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#475569] hover:bg-slate-100 shrink-0"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link to={user ? '/dashboard' : '/'} className="shrink-0">
              <BrandLogo />
            </Link>
          </div>

          {/* Center: Horizontal Desktop Navigation */}
          <nav ref={navAreaRef} className="hidden lg:flex items-center gap-0.5 xl:gap-1" aria-label="Main navigation">
            {directNavItems.map((item) => {
              const active = isNavItemActive(item);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`relative rounded-xl px-2 xl:px-3 py-2 text-[13px] whitespace-nowrap transition-all duration-150 ${
                    active
                      ? 'bg-[#F0FDFA] text-[#0F766E] font-semibold'
                      : 'text-[#475569] font-medium hover:bg-slate-100 hover:text-[#0F172A]'
                  }`}
                >
                  {item.shortLabel ? (
                    <>
                      <span className="xl:hidden">{item.shortLabel}</span>
                      <span className="hidden xl:inline">{item.label}</span>
                    </>
                  ) : item.label}
                  {active && (
                    <span className="absolute inset-x-2.5 -bottom-[14px] h-[2px] rounded-full bg-[#0D9488]" aria-hidden="true" />
                  )}
                </Link>
              );
            })}

            <NavDropdown
              id="care"
              label="Care"
              items={careMenuItems}
              active={isCareActive}
              openMenu={openMenu}
              setOpenMenu={setOpenMenu}
              isItemActive={isNavItemActive}
              selectedIds={selectedIds}
            />

            <NavDropdown
              id="health"
              label="My Health"
              items={healthMenuItems}
              active={isHealthActive}
              openMenu={openMenu}
              setOpenMenu={setOpenMenu}
              isItemActive={isNavItemActive}
              selectedIds={selectedIds}
            />
          </nav>

          {/* Right Utilities */}
          <div className="flex items-center gap-1.5 xl:gap-2 shrink-0">
            {/* Inline Search on 2xl+, Search Trigger on <2xl */}
            <form onSubmit={handleGlobalSearch} className="hidden 2xl:flex w-56">
              <div className="flex w-full min-w-0 items-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 h-9 focus-within:border-[#0D9488] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#0D9488]/15 transition">
                <Search className="h-3.5 w-3.5 text-[#94A3B8] shrink-0 mr-2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search Bhopal care..."
                  className="min-w-0 flex-1 bg-transparent text-xs text-[#0F172A] placeholder-[#94A3B8] focus:outline-none truncate"
                  aria-label="Global healthcare search"
                />
              </div>
            </form>

            <button
              type="button"
              onClick={() => setSearchOpen((s) => !s)}
              className="2xl:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#475569] hover:bg-slate-50 hover:text-[#0D9488] transition shrink-0"
              aria-label="Toggle healthcare search"
              aria-expanded={searchOpen}
              title="Search hospitals, specialties, areas"
            >
              <Search className="h-4 w-4" />
            </button>

            {/* Demo Location */}
            <span
              className="hidden 2xl:inline-flex items-center gap-1 rounded-full bg-slate-50 border border-[#E2E8F0] px-2.5 py-1 text-[11px] font-medium text-[#334155]"
              title="Demonstration directory location (sample data)"
            >
              <MapPin className="h-3 w-3 text-[#0D9488]" />
              Bhopal
            </span>

            {/* Language Selector */}
            <div className="hidden sm:inline-flex items-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 text-[11px] font-semibold" role="group" aria-label="Language preference">
              {['EN', 'HI'].map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleLanguageChange(code)}
                  className={`rounded-md px-2 py-1 transition ${
                    lang === code ? 'bg-white text-[#0D9488] shadow-sm' : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>

            {/* Comparison Counter (shown on xl+ and mobile; on lg it lives inside Care menu with badge) */}
            <Link
              to="/compare"
              className="inline-flex lg:hidden xl:inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white hover:bg-slate-50 px-2 h-9 text-xs font-semibold text-[#0F172A] transition shrink-0"
              title="Compare Hospitals"
              aria-label={`Compare hospitals (${selectedIds.length} selected)`}
            >
              <GitCompareArrows className="h-4 w-4 text-[#0D9488]" />
              <span className="min-w-[18px] h-[18px] rounded-full bg-[#F0FDFA] border border-[#CCFBF1] text-[#0D9488] text-[10px] font-bold flex items-center justify-center px-1 tabular-nums">
                {selectedIds.length}
              </span>
            </Link>

            {/* Emergency Trigger */}
            <button
              type="button"
              onClick={() => setEmergencyOpen(true)}
              className="hidden sm:inline-flex items-center gap-1 rounded-xl bg-[#FEF2F2] hover:bg-red-100 border border-red-200 px-2.5 h-9 text-[11px] font-bold text-[#DC2626] transition shrink-0 whitespace-nowrap"
              title="Emergency Assistance (India): 108 / 112"
              aria-label="Emergency Assistance (108 / 112)"
            >
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden xl:inline">108 / 112</span>
            </button>

            {/* User Avatar Dropdown */}
            {user ? (
              <div className="relative" ref={accountRef}>
                <button
                  type="button"
                  onClick={() => setAccountOpen((o) => !o)}
                  aria-expanded={accountOpen}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-slate-50 pl-1.5 pr-2 h-9 transition shrink-0"
                >
                  <span className="h-6 w-6 rounded-lg bg-[#0B2336] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                    {initials}
                  </span>
                  <span className="hidden xl:inline text-xs font-semibold text-[#0F172A] max-w-[96px] truncate">{firstName}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-[#64748B]" />
                </button>

                {accountOpen && (
                  <div className="absolute right-0 mt-2.5 w-56 rounded-2xl bg-white border border-[#E2E8F0] py-2 z-50 hn-modal-in" style={{ boxShadow: '0 20px 44px -14px rgba(11, 35, 54, 0.18), 0 4px 12px rgba(15, 23, 42, 0.05)' }}>
                    <div className="px-4 py-2 border-b border-[#E2E8F0]">
                      <p className="text-xs font-bold text-[#0F172A] truncate">{user.fullName}</p>
                      <p className="text-[11px] text-[#64748B] truncate">{user.email}</p>
                    </div>
                    <div className="py-1 px-1.5 space-y-0.5 text-xs">
                      <Link to="/profile" onClick={() => setAccountOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-[#334155] hover:bg-slate-100">
                        <UserCircle className="h-4 w-4 text-[#64748B]" /> My Profile
                      </Link>
                      <Link to="/planner" onClick={() => setAccountOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-[#334155] hover:bg-slate-100">
                        <CalendarCheck className="h-4 w-4 text-[#64748B]" /> Health Planner
                      </Link>
                      <Link to="/reports?view=history" onClick={() => setAccountOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-[#334155] hover:bg-slate-100">
                        <FolderHeart className="h-4 w-4 text-[#64748B]" /> My Reports
                      </Link>
                      {isAdmin && (
                        <Link to="/admin" onClick={() => setAccountOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 font-semibold text-[#0D9488] hover:bg-[#F0FDFA]">
                          <ShieldCheck className="h-4 w-4" /> Admin Console
                        </Link>
                      )}
                    </div>
                    <div className="pt-1 mt-1 px-1.5 border-t border-[#E2E8F0]">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-[#DC2626] hover:bg-red-50"
                      >
                        <LogOut className="h-4 w-4" /> Logout
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" className="hn-btn-primary py-2 px-3.5 text-xs shrink-0">Sign In</Link>
            )}
          </div>
        </div>

        {/* Expandable Global Search Bar Overlay (for <2xl screens when clicked) */}
        {searchOpen && (
          <div className="2xl:hidden border-b border-[#E2E8F0] bg-white px-4 py-3 shadow-md fade-in">
            <form onSubmit={handleGlobalSearch} className="mx-auto max-w-2xl flex items-center gap-2">
              <div className="flex flex-1 min-w-0 items-center rounded-xl border border-[#0D9488]/50 bg-[#F8FAFC] px-3.5 h-10 focus-within:bg-white focus-within:ring-2 focus-within:ring-[#0D9488]/20">
                <Search className="h-4 w-4 text-[#0D9488] shrink-0 mr-2" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search hospitals, specialties, areas in Bhopal..."
                  className="min-w-0 flex-1 bg-transparent text-sm text-[#0F172A] placeholder-[#94A3B8] focus:outline-none"
                  aria-label="Global healthcare search"
                />
              </div>
              <button type="submit" className="hn-btn-primary py-2 px-4 text-xs shrink-0">Search</button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-2 rounded-lg text-[#64748B] hover:bg-slate-100 shrink-0"
                aria-label="Close search"
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="flex-1 px-4 py-5 sm:px-6 lg:px-8 xl:px-10 pb-24 lg:pb-8 w-full">
        <Outlet />
      </main>

      {/* Compact Workspace Footer */}
      <footer className="hidden lg:flex border-t border-[#E2E8F0] bg-white px-8 py-3.5 items-center justify-between gap-4 text-[11px] text-[#64748B]">
        <span>© {new Date().getFullYear()} HealthNavigator AI · Team CODE WARRIOR · Educational healthcare navigation (not diagnosis or prescriptions)</span>
        <span className="shrink-0">
          Emergency (India): <strong className="text-[#DC2626]">108</strong> · <strong className="text-[#DC2626]">112</strong>
        </span>
      </footer>

      {/* Compact Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-[#E2E8F0] grid grid-cols-5 h-16 px-1" aria-label="Mobile quick navigation">
        {mobileBottomNav.map(({ to, label, icon: Icon }) => {
          const active = location.pathname === to || (to !== '/dashboard' && location.pathname.startsWith(to));
          return (
            <Link
              key={to}
              to={to}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition ${
                active ? 'text-[#0D9488]' : 'text-[#64748B]'
              }`}
            >
              <Icon className={`h-5 w-5 ${active ? 'stroke-[2.3]' : ''}`} />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Emergency Assistance Modal */}
      <Modal
        open={emergencyOpen}
        onClose={() => setEmergencyOpen(false)}
        title="Emergency Assistance (India)"
        subtitle="Do not delay urgent medical evaluation while using this platform."
        size="sm"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <a
              href="tel:108"
              className="rounded-2xl bg-[#FEF2F2] border border-red-200 p-4 text-center hover:bg-red-100 transition"
            >
              <p className="text-3xl font-extrabold text-[#DC2626] tabular-nums">108</p>
              <p className="text-xs font-semibold text-red-900 mt-1">Ambulance Service</p>
            </a>
            <a
              href="tel:112"
              className="rounded-2xl bg-[#FEF2F2] border border-red-200 p-4 text-center hover:bg-red-100 transition"
            >
              <p className="text-3xl font-extrabold text-[#DC2626] tabular-nums">112</p>
              <p className="text-xs font-semibold text-red-900 mt-1">National Emergency</p>
            </a>
          </div>
          <div className="rounded-xl bg-slate-50 border border-[#E2E8F0] p-3.5 text-xs text-[#334155] space-y-1.5 leading-relaxed">
            <p className="font-bold text-[#0F172A]">Seek immediate emergency care for:</p>
            <ul className="list-disc pl-4 space-y-1">
              <li>Chest pain, pressure, or sudden shortness of breath</li>
              <li>Sudden weakness, facial droop, speech difficulty, or collapse</li>
              <li>Severe bleeding, choking, seizures, or suspected poisoning</li>
            </ul>
          </div>
          <div className="flex flex-col gap-2">
            <Link
              to="/hospitals?emergencyOnly=true"
              onClick={() => setEmergencyOpen(false)}
              className="hn-btn-primary w-full text-sm"
            >
              <Building2 className="h-4 w-4" /> View Emergency Facilities (Sample Map)
            </Link>
            <button type="button" onClick={() => setEmergencyOpen(false)} className="hn-btn-secondary w-full text-sm">
              Close
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

const adminNav = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/hospitals', label: 'Hospitals', icon: Building2 },
  { to: '/admin/doctors', label: 'Doctors', icon: Stethoscope },
  { to: '/admin/treatments', label: 'Treatments', icon: ClipboardList },
  { to: '/admin/costs', label: 'Cost Management', icon: Database },
  { to: '/admin/activity', label: 'Activity Logs', icon: Activity },
];

export function AdminShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const renderMobileAdminDrawer = () => (
    <div className="flex h-full flex-col bg-[#0B2336] text-slate-200">
      <div className="flex h-16 items-center justify-between px-4 border-b border-white/10">
        <Link to="/admin" onClick={() => setDrawerOpen(false)} className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white p-0.5 shadow-sm">
            <BrandMark className="h-7 w-7" />
          </div>
          <div className="leading-tight">
            <span className="block text-sm font-bold text-white">HealthNavigator <span className="text-[#5EEAD4]">AI</span></span>
            <span className="block text-[10px] uppercase tracking-wider text-slate-300 font-semibold">Admin Console</span>
          </div>
        </Link>
        <button type="button" onClick={() => setDrawerOpen(false)} aria-label="Close admin navigation" className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10">
          <X className="h-5 w-5" />
        </button>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <p className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400">Administration</p>
        {adminNav.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) =>
              `group relative flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] transition-all duration-150 ${
                isActive
                  ? 'bg-gradient-to-r from-[#0D9488] to-[#0F766E] text-white font-semibold shadow-sm'
                  : 'text-slate-300 font-medium hover:bg-white/[0.07] hover:text-white'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[#99F6E4]" aria-hidden="true" />}
                <Icon className={`h-[18px] w-[18px] shrink-0 ${isActive ? '' : 'text-slate-400'}`} />
                {label}
              </>
            )}
          </NavLink>
        ))}
        <div className="pt-4 mt-4 border-t border-white/10">
          <Link to="/dashboard" onClick={() => setDrawerOpen(false)} className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] text-slate-300 hover:bg-white/10 hover:text-white">
            <LayoutDashboard className="h-[18px] w-[18px]" />
            Patient View
          </Link>
        </div>
      </nav>
      <div className="border-t border-white/10 p-4 space-y-2.5 bg-[#071826]/60">
        <div>
          <p className="text-xs font-semibold text-white truncate">{user?.fullName}</p>
          <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
        </div>
        <button
          type="button"
          onClick={() => { logout(); navigate('/admin/login'); }}
          className="w-full flex items-center justify-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
        >
          <LogOut className="h-4 w-4" /> Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F1F5F9] flex flex-col overflow-x-clip">
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true" aria-label="Admin navigation menu">
          <div className="fixed inset-0 bg-[#0B2336]/55" onClick={() => setDrawerOpen(false)} />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
            {renderMobileAdminDrawer()}
          </aside>
        </div>
      )}

      {/* Single Top Horizontal Admin Navbar */}
      <header className="sticky top-0 z-40 h-16 bg-white/95 backdrop-blur-md border-b border-[#E2E8F0]">
        <div className="w-full h-full px-3 sm:px-6 lg:px-8 xl:px-10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open admin navigation"
              className="lg:hidden p-2 rounded-lg text-[#475569] hover:bg-slate-100 shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link to="/admin" className="inline-flex items-center gap-2 shrink-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F0FDFA] border border-[#CCFBF1] p-0.5">
                <BrandMark className="h-7 w-7" />
              </div>
              <div className="leading-tight hidden sm:block">
                <span className="block text-[14px] font-bold text-[#0B2336]">HealthNavigator <span className="text-[#0D9488]">AI</span></span>
                <span className="block text-[10px] uppercase tracking-wider text-[#64748B] font-semibold">Admin Console</span>
              </div>
            </Link>
          </div>

          <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1" aria-label="Admin navigation">
            {adminNav.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `relative rounded-xl px-2.5 xl:px-3 py-2 text-[13px] whitespace-nowrap transition-all duration-150 ${
                    isActive
                      ? 'bg-[#F0FDFA] text-[#0F766E] font-semibold'
                      : 'text-[#475569] font-medium hover:bg-slate-100 hover:text-[#0F172A]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {label === 'Cost Management' ? 'Costs' : label === 'Activity Logs' ? 'Activity' : label}
                    {isActive && (
                      <span className="absolute inset-x-2.5 -bottom-[14px] h-[2px] rounded-full bg-[#0D9488]" aria-hidden="true" />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden xl:inline-flex rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-2.5 py-1 text-[11px] font-semibold text-[#047857]">
              ROLE_ADMIN
            </span>
            <Link to="/dashboard" className="hidden sm:inline-flex hn-btn-secondary py-1.5 px-3 text-xs whitespace-nowrap">
              Patient View
            </Link>
            <button
              type="button"
              onClick={() => { logout(); navigate('/admin/login'); }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-red-50 hover:border-red-200 hover:text-[#DC2626] px-3 h-9 text-xs font-semibold text-[#475569] transition"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 p-4 sm:p-6 lg:p-8 xl:px-10 w-full">
        <Outlet />
      </main>
      <footer className="border-t border-[#E2E8F0] bg-white px-4 py-3 sm:px-6 text-[11px] text-[#64748B] flex flex-wrap items-center justify-between gap-2">
        <span>© {new Date().getFullYear()} HealthNavigator AI · Administration Console</span>
        <span>All directory and cost changes are recorded in Audit Activity Logs.</span>
      </footer>
    </div>
  );
}
