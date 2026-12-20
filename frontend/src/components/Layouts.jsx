import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bot,
  Building2,
  Calculator,
  CalendarCheck,
  ClipboardList,
  Database,
  FileText,
  GitCompareArrows,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Search,
  ShieldCheck,
  Stethoscope,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import api from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCompare } from '../context/CompareContext.jsx';
import { BrandLogo, BrandMark } from './UI.jsx';

function SiteFooter() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  return (
    <footer className="mt-10 bg-[#232f3e] text-slate-200">
      <button
        type="button"
        onClick={scrollToTop}
        className="w-full bg-[#37475a] hover:bg-[#44566c] py-3 text-xs font-semibold text-white tracking-wide transition"
      >
        Back to top
      </button>
      <div className="w-full px-4 py-10 sm:px-6 lg:px-10">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          <div className="sm:col-span-2">
            <BrandLogo dark />
            <p className="mt-3 text-sm text-slate-300 max-w-md leading-relaxed">
              Smart Healthcare. Transparent Costs. Better Decisions. Unified healthcare navigation built for clarity across Bhopal, Madhya Pradesh, India.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-100">
              <span>Emergency (India):</span>
              <strong className="text-[#febd69]">108</strong> (Ambulance) · <strong className="text-[#febd69]">112</strong> (National)
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wide text-white mb-3">Healthcare Modules</h3>
            <ul className="space-y-2 text-xs text-slate-300">
              <li><Link to="/hospitals" className="hover:text-[#febd69] transition">Hospital Discovery</Link></li>
              <li><Link to="/doctors" className="hover:text-[#febd69] transition">Doctor Directory</Link></li>
              <li><Link to="/cost-estimator" className="hover:text-[#febd69] transition">Cost Estimator</Link></li>
              <li><Link to="/compare" className="hover:text-[#febd69] transition">Compare Hospitals</Link></li>
              <li><Link to="/assistant" className="hover:text-[#febd69] transition">AI Assistant (EN/HI)</Link></li>
              <li><Link to="/reports" className="hover:text-[#febd69] transition">Report Summarizer</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wide text-white mb-3">Top Specialties</h3>
            <ul className="space-y-2 text-xs text-slate-300">
              <li><Link to="/hospitals?specialty=Cardiology" className="hover:text-[#febd69] transition">Cardiology</Link></li>
              <li><Link to="/hospitals?specialty=Orthopedics" className="hover:text-[#febd69] transition">Orthopedics</Link></li>
              <li><Link to="/hospitals?specialty=Pediatrics" className="hover:text-[#febd69] transition">Pediatrics</Link></li>
              <li><Link to="/hospitals?specialty=Gynecology" className="hover:text-[#febd69] transition">Gynecology</Link></li>
              <li><Link to="/hospitals?specialty=General%20Medicine" className="hover:text-[#febd69] transition">General Medicine</Link></li>
              <li><Link to="/hospitals?emergencyOnly=true" className="hover:text-[#febd69] transition">24×7 Emergency</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wide text-white mb-3">Trust &amp; Account</h3>
            <ul className="space-y-2 text-xs text-slate-300">
              <li><Link to="/about" className="hover:text-[#febd69] transition">About &amp; Safety</Link></li>
              <li><Link to="/planner" className="hover:text-[#febd69] transition">Healthcare Planner</Link></li>
              <li><Link to="/profile" className="hover:text-[#febd69] transition">Account &amp; Profile</Link></li>
              <li><Link to="/login" className="hover:text-[#febd69] transition">Patient Sign In</Link></li>
              <li><Link to="/register" className="hover:text-[#febd69] transition">Create Free Account</Link></li>
              <li><Link to="/admin/login" className="hover:text-[#febd69] transition">Admin Portal</Link></li>
            </ul>
          </div>
        </div>
      </div>
      <div className="bg-[#131921] border-t border-white/10">
        <div className="w-full px-4 py-4 sm:px-6 lg:px-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} HealthNavigator AI · Demonstration records clearly tagged <code className="text-slate-300">SAMPLE_DEMO</code>.</p>
          <p>Educational guidance only — not a substitute for licensed medical diagnosis, prescriptions, or official hospital quotes.</p>
        </div>
      </div>
    </footer>
  );
}

export function PublicLayout() {
  const { user, isAdmin } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#eaeded] overflow-x-clip">
      <header className="sticky top-0 z-40 shadow-md">
        <div className="bg-[#131921] text-white">
          <div className="w-full flex h-[60px] items-center justify-between gap-3 px-4 sm:px-6">
            <Link to="/" className="shrink-0 rounded-md px-1.5 py-1 hover:ring-1 hover:ring-white/40 transition">
              <BrandLogo dark />
            </Link>

            <nav className="hidden lg:flex items-center gap-1 text-xs font-medium text-slate-100">
              {[
                ['/', 'Home', true],
                ['/hospitals', 'Hospitals', false],
                ['/cost-estimator', 'Cost Estimator', false],
                ['/doctors', 'Doctors', false],
                ['/compare', 'Compare', false],
                ['/about', 'About & Safety', false],
              ].map(([to, label, end]) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `rounded-sm px-3 py-1.5 transition whitespace-nowrap ${
                      isActive
                        ? 'text-white font-bold ring-1 ring-amber-400/90 bg-white/10'
                        : 'text-slate-100 hover:ring-1 hover:ring-white/40'
                    }`
                  }
                >
                  {label}
                </NavLink>
              ))}
            </nav>

            <div className="hidden lg:flex items-center gap-2 shrink-0">
              {user ? (
                <Link to={isAdmin ? '/admin' : '/dashboard'} className="hn-btn-primary py-1.5 px-3.5 text-xs">
                  Open {isAdmin ? 'Admin Console' : 'Dashboard'}
                </Link>
              ) : (
                <>
                  <Link to="/login" className="rounded-lg px-3 py-1.5 text-xs font-semibold text-white hover:ring-1 hover:ring-white/40 transition">
                    Log In
                  </Link>
                  <Link to="/register" className="hn-btn-primary py-1.5 px-3.5 text-xs">
                    Get Started
                  </Link>
                </>
              )}
            </div>

            <button onClick={() => setMenuOpen(!menuOpen)} className="lg:hidden p-2 rounded-lg text-slate-200 hover:bg-white/10" aria-label="Toggle menu">
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        <div className="hidden md:block bg-[#232f3e] text-slate-200 text-[11px]">
          <div className="w-full px-4 sm:px-6 h-8 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3 w-3 text-[#febd69]" />
              Initial Demo City: <strong className="text-white">Bhopal, Madhya Pradesh</strong> · Transparent <code>SAMPLE_DEMO</code> records
            </span>
            <span>
              Emergency (India): <strong className="text-[#febd69]">108</strong> (Ambulance) · <strong className="text-[#febd69]">112</strong> (National)
            </span>
          </div>
        </div>

        {menuOpen && (
          <div className="lg:hidden border-t border-white/10 bg-[#232f3e] px-4 py-4 space-y-1.5">
            {[['/', 'Home'], ['/hospitals', 'Hospitals'], ['/cost-estimator', 'Cost Estimator'], ['/doctors', 'Doctors'], ['/compare', 'Compare'], ['/about', 'About & Safety']].map(([to, label]) => (
              <Link key={to} to={to} onClick={() => setMenuOpen(false)} className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-100 hover:bg-white/10">
                {label}
              </Link>
            ))}
            <div className="pt-2 flex flex-col gap-2">
              {user ? (
                <Link to={isAdmin ? '/admin' : '/dashboard'} onClick={() => setMenuOpen(false)} className="hn-btn-primary w-full text-xs py-2">Open Dashboard</Link>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMenuOpen(false)} className="rounded-lg border border-white/25 px-3 py-2 text-center text-xs font-semibold text-white">Log In</Link>
                  <Link to="/register" onClick={() => setMenuOpen(false)} className="hn-btn-primary w-full text-xs py-2">Get Started</Link>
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

const patientNav = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/assistant', label: 'AI Assistant', icon: Bot },
  { to: '/cost-estimator', label: 'Cost Estimator', icon: Calculator },
  { to: '/hospitals', label: 'Hospitals', icon: Building2 },
  { to: '/doctors', label: 'Doctors', icon: Stethoscope },
  { to: '/compare', label: 'Compare', icon: GitCompareArrows, showCompareBadge: true },
  { to: '/planner', label: 'Planner', icon: CalendarCheck },
  { to: '/reports', label: 'Reports', icon: FileText },
  { to: '/profile', label: 'Profile', icon: UserCircle },
];

const quickStripLinks = [
  { label: 'Cardiology', to: '/hospitals?specialty=Cardiology' },
  { label: 'Orthopedics', to: '/hospitals?specialty=Orthopedics' },
  { label: 'Pediatrics', to: '/hospitals?specialty=Pediatrics' },
  { label: 'Gynecology', to: '/hospitals?specialty=Gynecology' },
  { label: 'General Medicine', to: '/hospitals?specialty=General%20Medicine' },
  { label: 'Emergency 24×7', to: '/hospitals?emergencyOnly=true' },
];

export function AppShell() {
  const { user, isAdmin, logout } = useAuth();
  const { selectedIds } = useCompare();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchScope, setSearchScope] = useState('ALL');
  const [sysInfo, setSysInfo] = useState({ groqConfigured: null });
  const [specialties, setSpecialties] = useState([]);

  useEffect(() => {
    api.get('/public/info').then((res) => setSysInfo(res.data || {})).catch(() => {});
    api.get('/public/filters').then((res) => setSpecialties(res.data?.hospitalSpecialties || [])).catch(() => {});
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    setDrawerOpen(false);
    if (searchScope === 'DOCTORS') {
      navigate(q ? `/doctors?q=${encodeURIComponent(q)}` : '/doctors');
      return;
    }
    if (searchScope === 'TREATMENTS') {
      navigate('/cost-estimator');
      return;
    }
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

  const firstName = user?.fullName?.split(' ')[0] || '';

  return (
    <div className="min-h-screen bg-[#eaeded] flex flex-col overflow-x-clip">
      {/* Storefront 2-Tier Dark Header */}
      <header className="sticky top-0 z-40 shadow-md">
        {/* Tier 1: #131921 Main Search Bar Header */}
        <div className="bg-[#131921] text-white">
          <div className="w-full px-3 sm:px-5 h-[60px] flex items-center justify-between gap-2.5 sm:gap-4">
            {/* Brand + Location */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="md:hidden p-1.5 rounded-md text-slate-200 hover:bg-white/10"
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" />
              </button>
              <Link to="/dashboard" className="shrink-0 rounded-md px-1.5 py-1 hover:ring-1 hover:ring-white/40 transition">
                <BrandLogo dark />
              </Link>
              <Link
                to="/hospitals"
                className="hidden xl:flex items-center gap-1.5 rounded-md px-2 py-1 hover:ring-1 hover:ring-white/40 transition text-xs shrink-0"
              >
                <MapPin className="h-4 w-4 text-amber-400 shrink-0 mt-1" />
                <div className="leading-tight">
                  <span className="block text-[10px] text-slate-300">Bhopal, MP</span>
                  <span className="block font-bold text-white">462001</span>
                </div>
              </Link>
            </div>

            {/* Healthcare-Native Pill Search Bar (matches green-to-teal heart logo) */}
            <form onSubmit={handleGlobalSearch} className="hidden md:flex flex-1 min-w-0 max-w-4xl">
              <div className="flex w-full min-w-0 h-10 items-center gap-1.5 rounded-full bg-slate-800/90 border border-slate-600/70 p-1 pl-1.5 shadow-inner focus-within:border-[#43b581] focus-within:ring-2 focus-within:ring-[#43b581]/30 transition">
                {/* Inline segmented scope pills (distinct from e-commerce dropdowns) */}
                <div className="hidden lg:flex items-center gap-0.5 rounded-full bg-[#131921]/70 p-0.5 shrink-0" role="group" aria-label="Search scope">
                  {[
                    ['ALL', 'All'],
                    ['HOSPITALS', 'Hospitals'],
                    ['DOCTORS', 'Doctors'],
                  ].map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setSearchScope(val)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition whitespace-nowrap ${
                        searchScope === val
                          ? 'bg-white/15 text-[#5cc9b6]'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <Search className="h-4 w-4 text-[#5cc9b6] shrink-0 ml-1.5 lg:hidden" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Find hospitals, specialties, or doctors in Bhopal..."
                  className="min-w-0 flex-1 bg-transparent px-2.5 text-sm text-white placeholder-slate-400 focus:outline-none truncate"
                  aria-label="Global healthcare search"
                />
                <button
                  type="submit"
                  aria-label="Search"
                  className="shrink-0 h-8 rounded-full bg-gradient-to-r from-[#58ad45] to-[#149fb0] hover:brightness-110 px-3.5 text-xs font-bold text-white flex items-center gap-1.5 shadow-sm transition"
                >
                  <Search className="h-3.5 w-3.5 stroke-[2.5]" />
                  <span className="hidden sm:inline">Search</span>
                </button>
              </div>
            </form>

            {/* Right Controls: Language/AI, Account, Planner & Reports, Compare Counter */}
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              {sysInfo.groqConfigured !== null && (
                <Link
                  to="/assistant"
                  className="hidden lg:flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-bold text-white hover:ring-1 hover:ring-white/40 transition"
                  title="AI Assistant status"
                >
                  <span className={`h-2 w-2 rounded-full ${sysInfo.groqConfigured ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                  <span>{sysInfo.groqConfigured ? 'AI EN/HI' : 'Offline'}</span>
                </Link>
              )}

              {user ? (
                <Link
                  to="/profile"
                  className="hidden sm:flex flex-col leading-tight rounded-md px-2 py-1 hover:ring-1 hover:ring-white/40 transition"
                >
                  <span className="text-[11px] text-slate-300">Hello, {firstName}</span>
                  <span className="text-xs font-bold text-white">Account &amp; Profile</span>
                </Link>
              ) : (
                <Link
                  to="/login"
                  className="flex flex-col leading-tight rounded-md px-2 py-1 hover:ring-1 hover:ring-white/40 transition"
                >
                  <span className="text-[11px] text-slate-300">Hello, sign in</span>
                  <span className="text-xs font-bold text-white">Account &amp; Plans</span>
                </Link>
              )}

              <Link
                to="/reports"
                className="hidden xl:flex flex-col leading-tight rounded-md px-2 py-1 hover:ring-1 hover:ring-white/40 transition"
              >
                <span className="text-[11px] text-slate-300">Planner</span>
                <span className="text-xs font-bold text-white">&amp; Reports</span>
              </Link>

              <Link
                to="/compare"
                className="flex items-end gap-1 rounded-md px-2 py-1 hover:ring-1 hover:ring-white/40 transition"
                title="Compare Hospitals"
                aria-label={`Compare hospitals (${selectedIds.length} selected)`}
              >
                <div className="relative flex items-center justify-center">
                  <GitCompareArrows className="h-6 w-6 text-white" />
                  <span className="absolute -top-2 -right-2 min-w-[18px] h-[18px] rounded-full bg-[#f08804] text-[#131921] text-[11px] font-extrabold flex items-center justify-center px-1 leading-none">
                    {selectedIds.length}
                  </span>
                </div>
                <span className="hidden sm:inline text-xs font-bold text-white ml-1 mb-0.5">Compare</span>
              </Link>

              {user && (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="hidden sm:inline-flex p-1.5 rounded-md text-slate-300 hover:bg-white/10 hover:text-white transition"
                  aria-label="Sign out"
                  title="Sign Out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Tier 2: #232f3e Clean Category Sub-Nav */}
        <div className="bg-[#232f3e] text-white">
          <div className="w-full px-3 sm:px-5 h-10 flex items-center justify-between gap-3">
            <nav className="flex items-center gap-0.5 overflow-x-auto hn-no-scrollbar">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm px-2.5 py-1.5 text-xs font-bold text-white hover:ring-1 hover:ring-white/50 transition shrink-0"
              >
                <Menu className="h-4 w-4" /> All
              </button>
              {patientNav.map(({ to, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `whitespace-nowrap rounded-sm px-2.5 py-1.5 text-xs font-medium transition shrink-0 ${
                      isActive
                        ? 'text-white font-bold ring-1 ring-amber-400/90 bg-white/10'
                        : 'text-slate-100 hover:ring-1 hover:ring-white/40'
                    }`
                  }
                >
                  {label}
                </NavLink>
              ))}
              {quickStripLinks.map((item) => (
                <Link
                  key={item.label}
                  to={item.to}
                  className="hidden 2xl:inline-block whitespace-nowrap rounded-sm px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:ring-1 hover:ring-white/40 transition shrink-0"
                >
                  {item.label}
                </Link>
              ))}
              {isAdmin && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-sm px-2.5 py-1.5 text-xs font-bold text-amber-300 hover:ring-1 hover:ring-amber-300/60 transition shrink-0"
                >
                  <ShieldCheck className="h-3.5 w-3.5" /> Admin
                </Link>
              )}
            </nav>

            <span className="hidden lg:inline-flex items-center gap-1 text-[11px] font-medium text-slate-200 shrink-0 whitespace-nowrap">
              Emergency: <strong className="text-[#febd69]">108 / 112</strong>
            </span>
          </div>
        </div>
      </header>

      {/* Slide-out Navigation Drawer (All / Mobile) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-[1px]" onClick={() => setDrawerOpen(false)} />
          <aside className="relative w-80 max-w-[85vw] bg-white text-slate-900 h-full shadow-2xl flex flex-col">
            <div className="flex h-14 items-center justify-between px-5 bg-[#232f3e] text-white">
              <div className="flex items-center gap-2.5">
                <UserCircle className="h-6 w-6 text-amber-400" />
                <span className="text-sm font-bold truncate">
                  Hello, {user ? firstName : 'Guest'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 rounded-md text-slate-200 hover:bg-white/10"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleGlobalSearch} className="p-3 bg-[#131921] md:hidden">
              <div className="flex h-9 items-center rounded-full bg-slate-800/90 border border-slate-600/70 p-1 pl-3 gap-2">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Find hospitals or specialties..."
                  className="min-w-0 flex-1 bg-transparent text-xs text-white placeholder-slate-400 focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Search"
                  className="h-7 w-8 rounded-full bg-gradient-to-r from-[#58ad45] to-[#149fb0] text-white flex items-center justify-center shrink-0"
                >
                  <Search className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>

            <nav className="flex-1 overflow-y-auto py-3 divide-y divide-slate-200">
              <div className="px-3 pb-3 space-y-0.5">
                <p className="px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-900">Care Modules</p>
                {patientNav.map(({ to, label, icon: Icon, showCompareBadge }) => (
                  <NavLink
                    key={to}
                    to={to}
                    onClick={() => setDrawerOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition ${
                        isActive ? 'bg-teal-50 text-teal-800 font-bold' : 'text-slate-700 hover:bg-slate-100'
                      }`
                    }
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4 shrink-0 text-slate-500" />
                      {label}
                    </span>
                    {showCompareBadge && selectedIds.length > 0 && (
                      <span className="rounded-full bg-[#f08804] text-[#131921] px-2 py-0.5 text-[11px] font-bold">
                        {selectedIds.length}
                      </span>
                    )}
                  </NavLink>
                ))}
              </div>

              <div className="px-3 py-3 space-y-0.5">
                <p className="px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-900">Top Specialties</p>
                {quickStripLinks.map((item) => (
                  <Link
                    key={item.label}
                    to={item.to}
                    onClick={() => setDrawerOpen(false)}
                    className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>

              {isAdmin && (
                <div className="px-3 py-3">
                  <Link
                    to="/admin"
                    onClick={() => setDrawerOpen(false)}
                    className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-bold text-indigo-700 hover:bg-indigo-50"
                  >
                    <ShieldCheck className="h-4 w-4" /> Admin Console
                  </Link>
                </div>
              )}
            </nav>

            <div className="border-t border-slate-200 p-4 space-y-2 bg-slate-50">
              <p className="text-[11px] text-slate-600">
                Emergency (India): <strong className="text-rose-700">108 / 112</strong>
              </p>
              {user ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100"
                >
                  <LogOut className="h-4 w-4" /> Sign Out
                </button>
              ) : (
                <div className="flex flex-col gap-2">
                  <Link to="/login" onClick={() => setDrawerOpen(false)} className="rounded-lg bg-[#febd69] px-3 py-2 text-center text-xs font-bold text-[#131921]">Sign In</Link>
                  <Link to="/register" onClick={() => setDrawerOpen(false)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-center text-xs font-semibold text-slate-800">Create Account</Link>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      <main className="flex-1 px-3 py-3 sm:px-5 sm:py-4 w-full">
        <Outlet />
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
    <div className="flex h-full flex-col bg-[#131921] text-slate-200">
      <div className="flex h-16 items-center justify-between px-5 border-b border-white/10">
        <Link to="/admin" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/95 p-0.5 shadow-sm">
            <BrandMark className="h-8 w-8" />
          </div>
          <div className="leading-tight">
            <span className="block text-sm font-bold text-white">HealthNavigator<span className="text-[#febd69]">.ai</span></span>
            <span className="block text-[10px] uppercase tracking-wider text-amber-300 font-semibold">Admin Console</span>
          </div>
        </Link>
        <button onClick={() => setDrawerOpen(false)} className="lg:hidden p-1.5 text-slate-400 hover:text-white">
          <X className="h-5 w-5" />
        </button>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {adminNav.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                isActive ? 'bg-[#ffd814] text-[#131921] font-bold shadow-sm' : 'text-slate-200 hover:bg-[#232f3e] hover:text-white'
              }`
            }
          >
            <Icon className="h-[18px] w-[18px]" />
            {label}
          </NavLink>
        ))}
        <div className="pt-4 mt-4 border-t border-white/10">
          <Link to="/dashboard" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-200 hover:bg-[#232f3e]">
            <LayoutDashboard className="h-[18px] w-[18px]" />
            Patient View
          </Link>
        </div>
      </nav>
      <div className="border-t border-white/10 p-4 space-y-2 bg-[#0d1117]">
        <p className="text-xs font-semibold text-white truncate">{user?.fullName}</p>
        <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
        <button
          onClick={() => { logout(); navigate('/admin/login'); }}
          className="w-full flex items-center justify-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-[#232f3e]"
        >
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#eaeded] flex">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarInner />
      </aside>
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setDrawerOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] h-full shadow-2xl">
            <SidebarInner />
          </aside>
        </div>
      )}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-[#232f3e] text-white px-4 sm:px-6 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <button onClick={() => setDrawerOpen(true)} className="lg:hidden p-2 rounded-lg text-slate-200 hover:bg-white/10">
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-semibold text-white">Role-Protected Administration Workspace</span>
          </div>
          <span className="rounded-full bg-[#febd69]/15 border border-[#febd69]/50 px-3 py-1 text-xs font-bold text-[#febd69]">
            ROLE_ADMIN
          </span>
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8 w-full">
          <Outlet />
        </main>
        <footer className="border-t border-slate-200 bg-white px-4 py-3 sm:px-6 text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2">
          <span>© {new Date().getFullYear()} HealthNavigator AI · Administration Console</span>
          <span>All directory and cost changes are recorded in Audit Activity Logs.</span>
        </footer>
      </div>
    </div>
  );
}
