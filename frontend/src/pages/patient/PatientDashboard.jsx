import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  Bot,
  Building2,
  Calculator,
  CalendarCheck,
  FileText,
  GitCompareArrows,
  MapPin,
  MessageSquare,
  PhoneCall,
  ShieldAlert,
  Stethoscope,
} from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCompare } from '../../context/CompareContext.jsx';
import { DisclaimerBanner, PageSkeleton, StatCard } from '../../components/UI.jsx';
import { HeroCareScene } from '../../components/MedicalVisuals.jsx';
import { formatDate } from '../../utils/format.js';

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function PatientDashboard() {
  const { user } = useAuth();
  const { selectedIds } = useCompare();

  const [summary, setSummary] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [discoveryCounts, setDiscoveryCounts] = useState({ hospitals: null, doctors: null, specialties: [] });
  const [sysInfo, setSysInfo] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/planner/dashboard'),
      api.get('/planner/appointments?status=UPCOMING'),
      api.get('/planner/reminders'),
      api.get('/hospitals', { params: { city: 'Bhopal' } }),
      api.get('/doctors'),
      api.get('/public/filters'),
      api.get('/public/info'),
    ])
      .then(([sRes, aRes, rRes, hRes, dRes, fRes, iRes]) => {
        setSummary(sRes.data);
        setAppointments((aRes.data || []).slice(0, 3));
        setReminders((rRes.data || []).filter((r) => !r.completed).slice(0, 3));
        setDiscoveryCounts({
          hospitals: Array.isArray(hRes.data) ? hRes.data.length : null,
          doctors: Array.isArray(dRes.data) ? dRes.data.length : null,
          specialties: (fRes.data?.hospitalSpecialties || []).slice(0, 6),
        });
        setSysInfo(iRes.data || {});
      })
      .catch((err) => setError(getApiError(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton />;

  const firstName = user?.fullName?.split(' ')[0] || 'there';

  const flagshipTools = [
    {
      to: '/assistant',
      icon: Bot,
      badge: sysInfo.groqConfigured ? 'Groq AI Ready' : 'Safety Rules Active',
      badgeTone: 'bg-[#F0FDFA] text-[#0F766E] border-[#CCFBF1]',
      iconBg: 'bg-[#F0FDFA] text-[#0D9488] border-[#CCFBF1]',
      title: 'AI Healthcare Assistant',
      points: ['Hindi and English guidance', 'Ask healthcare questions & learn specialties'],
      cta: 'Start Conversation',
    },
    {
      to: '/cost-estimator',
      icon: Calculator,
      badge: 'Indicative INR',
      badgeTone: 'bg-[#F0F9FF] text-[#0369A1] border-[#E0F2FE]',
      iconBg: 'bg-[#F0F9FF] text-[#0369A1] border-[#E0F2FE]',
      title: 'Medical Cost Estimator',
      points: ['Indicative treatment cost ranges', 'Government, charitable & private comparison'],
      cta: 'Estimate Cost',
    },
    {
      to: '/reports',
      icon: FileText,
      badge: sysInfo.tesseractAvailable ? 'OCR + AI Ready' : 'PDF + AI Ready',
      badgeTone: 'bg-[#ECFDF5] text-[#047857] border-[#D1FAE5]',
      iconBg: 'bg-[#ECFDF5] text-[#047857] border-[#D1FAE5]',
      title: 'AI Medical Report Summarizer',
      points: ['PDF and image upload (max 10 MB)', 'OCR extraction & plain-language explanation'],
      cta: 'Upload Report',
    },
  ];

  const featuredSpecialties = discoveryCounts.specialties.length > 0
    ? discoveryCounts.specialties
    : ['Cardiology', 'Orthopedics', 'Pediatrics', 'Gynecology', 'General Medicine', 'Neurology'];

  return (
    <div className="space-y-6 fade-in">
      {error && <DisclaimerBanner variant="warning">{error}</DisclaimerBanner>}

      {/* Section A: Personalized Welcome Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-[#CCFBF1] hn-mesh-hero p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 hn-reveal" style={{ boxShadow: '0 4px 20px -8px rgba(13, 148, 136, 0.14)' }}>
        <div className="pointer-events-none absolute inset-0 hn-dot-pattern opacity-80" aria-hidden="true" />
        <div className="relative space-y-3 max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/90 backdrop-blur border border-[#CCFBF1] px-3 py-1 text-[11px] font-semibold text-[#0F766E] shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-[#0D9488] hn-live-dot" aria-hidden="true" />
            <MapPin className="h-3.5 w-3.5 text-[#0D9488]" /> Bhopal Demonstration Workspace
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0B2336]">
            {getGreeting()}, <span className="hn-gradient-text">{firstName}</span>
          </h1>
          <p className="text-sm sm:text-[15px] text-[#475569] leading-relaxed">
            Your healthcare journey, simplified. Get bilingual AI guidance, compare indicative treatment costs, summarize lab reports, and organize your care in one calm place.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link to="/assistant" className="hn-btn-primary">
              <Bot className="h-4 w-4" /> Ask AI Assistant
            </Link>
            <Link to="/cost-estimator" className="hn-btn-secondary">
              <Calculator className="h-4 w-4 text-[#0D9488]" /> Estimate Treatment Cost
            </Link>
          </div>
        </div>

        {/* Layered Medical SaaS SVG Illustration */}
        <HeroCareScene />
      </section>

      {/* Section B: Health Overview (4 Real API Stat Cards) */}
      <section aria-label="Health overview">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            icon={CalendarCheck}
            label="Upcoming Appointments"
            value={summary?.upcomingAppointments ?? 0}
            hint="Scheduled in your planner"
            accent="brand"
            className="hn-reveal hn-stagger-1"
          />
          <StatCard
            icon={Bell}
            label="Active Reminders"
            value={summary?.activeReminders ?? 0}
            hint="User-entered health items"
            accent="blue"
            className="hn-reveal hn-stagger-2"
          />
          <StatCard
            icon={FileText}
            label="Saved Medical Reports"
            value={summary?.savedReports ?? 0}
            hint="Protected & deletable anytime"
            accent="emerald"
            className="hn-reveal hn-stagger-3"
          />
          <StatCard
            icon={MessageSquare}
            label="AI Conversations"
            value={summary?.chatConversations ?? 0}
            hint="English & Hindi chat history"
            accent="slate"
            className="hn-reveal hn-stagger-4"
          />
        </div>
      </section>

      {/* Section C: Three Flagship AI-Powered Healthcare Tools */}
      <section className="space-y-3" aria-label="AI-powered healthcare tools">
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="hn-eyebrow">Flagship Tools</p>
            <h2 className="text-lg font-bold text-[#0B2336]">AI-Powered Healthcare Tools</h2>
          </div>
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          {flagshipTools.map(({ to, icon: Icon, badge, badgeTone, iconBg, title, points, cta }, idx) => (
            <div key={to} className={`hn-flagship-card group min-w-0 p-6 flex flex-col justify-between gap-5 hn-reveal hn-stagger-${idx + 2}`}>
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div className={`h-11 w-11 rounded-xl border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${iconBg}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${badgeTone}`}>
                    {badge}
                  </span>
                </div>
                <div className="space-y-2">
                  <h3 className="text-base font-bold text-[#0B2336] group-hover:text-[#0D9488] transition-colors">{title}</h3>
                  <ul className="space-y-1.5 text-sm text-[#64748B]">
                    {points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[#14B8A6] shrink-0" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <Link to={to} className="hn-btn-primary w-full justify-between px-4 py-2.5 text-sm">
                <span>{cta}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Section D: Healthcare Discovery */}
      <section className="space-y-3" aria-label="Healthcare discovery">
        <div>
          <p className="hn-eyebrow">Directory &amp; Maps</p>
          <h2 className="text-lg font-bold text-[#0F172A]">Healthcare Discovery — Bhopal</h2>
        </div>

        <div className="grid gap-4 lg:grid-cols-12">
          <div className="lg:col-span-7 min-w-0 hn-card p-6 space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <Link to="/hospitals" className="group rounded-xl border border-[#E2E8F0] hover:border-[#0D9488]/40 bg-[#F8FAFC] hover:bg-[#F0FDFA]/50 p-4 flex items-start gap-3 transition">
                <div className="h-10 w-10 rounded-xl bg-white border border-[#E2E8F0] text-[#0D9488] flex items-center justify-center shrink-0">
                  <Building2 className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0F172A] group-hover:text-[#0D9488] transition">Find Hospitals</p>
                  <p className="text-xs text-[#64748B] mt-0.5">{discoveryCounts.hospitals ?? '—'} sample Bhopal facilities</p>
                </div>
              </Link>

              <Link to="/doctors" className="group rounded-xl border border-[#E2E8F0] hover:border-[#0D9488]/40 bg-[#F8FAFC] hover:bg-[#F0FDFA]/50 p-4 flex items-start gap-3 transition">
                <div className="h-10 w-10 rounded-xl bg-white border border-[#E2E8F0] text-[#0369A1] flex items-center justify-center shrink-0">
                  <Stethoscope className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0F172A] group-hover:text-[#0D9488] transition">Find Doctors</p>
                  <p className="text-xs text-[#64748B] mt-0.5">{discoveryCounts.doctors ?? '—'} sample profiles (EN / HI)</p>
                </div>
              </Link>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#334155]">Explore Medical Specialties</p>
              <div className="flex flex-wrap gap-2">
                {featuredSpecialties.map((spec) => (
                  <Link
                    key={spec}
                    to={`/hospitals?specialty=${encodeURIComponent(spec)}`}
                    className="rounded-lg border border-[#E2E8F0] bg-white hover:border-[#0D9488]/50 hover:bg-[#F0FDFA] hover:text-[#0F766E] px-3 py-1.5 text-xs font-medium text-[#334155] transition"
                  >
                    {spec}
                  </Link>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-[#64748B]">
                Side-by-side facility matrix with zero fake ratings.
              </span>
              <Link to="/compare" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D9488] hover:underline">
                <GitCompareArrows className="h-3.5 w-3.5" />
                Compare Hospitals ({selectedIds.length})
              </Link>
            </div>
          </div>

          {/* Lightweight Map Entry Card */}
          <div className="relative overflow-hidden lg:col-span-5 min-w-0 rounded-2xl hn-mesh-dark p-6 flex flex-col justify-between gap-4 text-white border border-[#0B2336]" style={{ boxShadow: '0 14px 30px -12px rgba(11, 35, 54, 0.35)' }}>
            <div className="pointer-events-none absolute inset-0 hn-grid-pattern-dark opacity-60" aria-hidden="true" />
            <div className="relative space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-2.5 py-0.5 text-[11px] font-medium text-[#5EEAD4]">
                <MapPin className="h-3 w-3" /> OpenStreetMap · Bhopal
              </span>
              <h3 className="text-lg font-bold">Interactive Hospital Map</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Explore approximate neighborhood pins across Arera Colony, MP Nagar, TT Nagar, Kolar Road, Shahpura, and more. Filter by specialty, type, and 24×7 emergency availability.
              </p>
            </div>
            <div className="relative rounded-xl bg-white/10 backdrop-blur border border-white/15 p-3 flex items-center justify-between text-xs">
              <span className="text-slate-200">Sample directory records</span>
              <span className="font-bold text-[#5EEAD4] tabular-nums">{discoveryCounts.hospitals ?? '—'} Mapped</span>
            </div>
            <Link to="/hospitals" className="relative inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D9488] hover:bg-[#14B8A6] px-4 py-2.5 text-sm font-semibold text-white transition active:scale-[0.985]">
              Open Interactive Map <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Section E: Personal Health Planner */}
      <section className="space-y-3" aria-label="Personal health planner">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="hn-eyebrow">My Health</p>
            <h2 className="text-lg font-bold text-[#0F172A]">Personal Health Planner</h2>
          </div>
          <Link to="/planner" className="hn-btn-secondary py-2 px-3.5 text-xs">
            View Planner <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="hn-card min-w-0 overflow-hidden p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#0F172A] flex items-center gap-2">
              <CalendarCheck className="h-4 w-4 text-[#0D9488]" /> Upcoming Appointments
            </h3>
            {appointments.length === 0 ? (
              <div className="rounded-xl bg-[#F8FAFC] border border-dashed border-[#E2E8F0] px-4 py-6 text-center space-y-2">
                <p className="text-xs font-medium text-[#475569]">No upcoming appointments scheduled.</p>
                <Link to="/planner" className="inline-block text-xs font-semibold text-[#0D9488] hover:underline">
                  Add a follow-up visit →
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-[#E2E8F0]">
                {appointments.map((a) => (
                  <li key={a.id} className="py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#0F172A] truncate">{a.title}</p>
                      <p className="text-xs text-[#64748B] truncate">
                        {a.specialty || 'Consultation'}{a.location ? ` · ${a.location}` : ''}
                      </p>
                    </div>
                    <span className="shrink-0 whitespace-nowrap rounded-lg bg-[#F0FDFA] border border-[#CCFBF1] px-2.5 py-1 text-[11px] font-semibold text-[#0F766E]">
                      {formatDate(a.appointmentDate)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="hn-card min-w-0 overflow-hidden p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#0F172A] flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#0369A1]" /> Active Health Reminders
            </h3>
            {reminders.length === 0 ? (
              <div className="rounded-xl bg-[#F8FAFC] border border-dashed border-[#E2E8F0] px-4 py-6 text-center space-y-2">
                <p className="text-xs font-medium text-[#475569]">No active reminders yet.</p>
                <Link to="/planner" className="inline-block text-xs font-semibold text-[#0D9488] hover:underline">
                  Create a checkup reminder →
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-[#E2E8F0]">
                {reminders.map((r) => (
                  <li key={r.id} className="py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#0F172A] truncate">{r.title}</p>
                      <p className="text-xs text-[#64748B] truncate">{r.frequency} · User-entered</p>
                    </div>
                    <span className="shrink-0 whitespace-nowrap text-xs font-medium text-[#475569]">{formatDate(r.dueDate)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Section F: Emergency & Medical Safety */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="h-9 w-9 rounded-xl bg-[#FEF2F2] border border-red-200 text-[#DC2626] flex items-center justify-center shrink-0">
            <ShieldAlert className="h-4 w-4" />
          </div>
          <div className="text-xs text-[#475569] leading-relaxed">
            <p className="font-semibold text-[#0F172A]">Medical Safety Notice</p>
            <p>
              HealthNavigator AI provides healthcare information and navigation only — <strong>not</strong> medical diagnosis, prescriptions, or guaranteed hospital quotations.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <a href="tel:108" className="inline-flex items-center gap-1.5 rounded-xl bg-[#FEF2F2] border border-red-200 px-3 py-2 text-xs font-bold text-[#DC2626] hover:bg-red-100 transition">
            <PhoneCall className="h-3.5 w-3.5" /> 108 Ambulance
          </a>
          <a href="tel:112" className="inline-flex items-center gap-1.5 rounded-xl bg-[#FEF2F2] border border-red-200 px-3 py-2 text-xs font-bold text-[#DC2626] hover:bg-red-100 transition">
            112 Emergency
          </a>
        </div>
      </section>
    </div>
  );
}
