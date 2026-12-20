import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Bot,
  Building2,
  Calculator,
  CalendarCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  FileText,
  GitCompareArrows,
  HeartPulse,
  MapPin,
  MessageSquare,
  Plus,
  ShieldAlert,
  Siren,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCompare } from '../../context/CompareContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { DisclaimerBanner, LoadingState } from '../../components/UI.jsx';
import { formatDate, HOSPITAL_TYPE_LABELS } from '../../utils/format.js';

export default function PatientDashboard() {
  const { user } = useAuth();
  const { selectedIds, toggleHospital } = useCompare();
  const toast = useToast();
  const heroRailRef = useRef(null);
  const hospitalRailRef = useRef(null);

  const [summary, setSummary] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [treatments, setTreatments] = useState([]);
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
      api.get('/costs/treatments'),
      api.get('/public/info'),
    ])
      .then(([sRes, aRes, rRes, hRes, dRes, tRes, iRes]) => {
        setSummary(sRes.data);
        setAppointments((aRes.data || []).slice(0, 4));
        setReminders((rRes.data || []).filter((r) => !r.completed).slice(0, 4));
        setHospitals(hRes.data || []);
        setDoctors(dRes.data || []);
        setTreatments(tRes.data || []);
        setSysInfo(iRes.data || {});
      })
      .catch((err) => setError(getApiError(err)))
      .finally(() => setLoading(false));
  }, []);

  const scrollRail = (ref, delta) => {
    ref.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  const handleCompareToggle = (id) => {
    const result = toggleHospital(id);
    if (result === 'ADDED') toast.success('Added to hospital comparison.');
    if (result === 'REMOVED') toast.info('Removed from comparison.');
    if (result === 'LIMIT') toast.error('Compare up to 4 hospitals at a time.');
  };

  if (loading) return <LoadingState message="Loading your healthcare hub..." />;

  const heroCards = [
    {
      to: '/assistant',
      eyebrow: 'Bilingual AI Assistant',
      headline: 'Ask in EN / HI',
      sub: 'Symptoms, lab terms & specialties',
      gradient: 'from-[#be123c] via-[#9f1239] to-[#4c0519]',
      badge: sysInfo.groqConfigured ? 'Groq Ready · Not a Diagnosis' : 'Emergency Rules Active',
      preview: (
        <div className="space-y-2 text-[11px]">
          <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-white/95 text-slate-800 px-3 py-2 font-medium shadow-sm">
            Mild headache for 2 days. Which specialist?
          </div>
          <div className="max-w-[92%] rounded-2xl rounded-tl-sm bg-rose-950/70 border border-white/20 text-white px-3 py-2 leading-snug">
            <span className="inline-flex items-center gap-1 font-bold text-rose-200"><Sparkles className="h-3 w-3" /> General Medicine</span>
            <p className="mt-0.5 text-white/90">Hydration, rest &amp; consult a physician. Call 108/112 if urgent.</p>
          </div>
        </div>
      ),
    },
    {
      to: '/cost-estimator',
      eyebrow: 'Medical Cost Transparency',
      headline: `${treatments.length} Treatments`,
      sub: 'Indicative INR cost breakdown',
      gradient: 'from-[#0f2942] via-[#1d4ed8] to-[#0b192c]',
      badge: '6 Expense Categories · Bhopal',
      preview: (
        <div className="rounded-xl bg-white/95 text-slate-900 p-3 space-y-2 shadow-sm">
          <div className="flex items-center justify-between text-[11px] font-bold">
            <span>Category Comparison</span>
            <Calculator className="h-3.5 w-3.5 text-blue-700" />
          </div>
          {[
            ['Govt', 'w-[30%] bg-emerald-500'],
            ['Trust', 'w-[55%] bg-sky-500'],
            ['Private', 'w-[92%] bg-blue-700'],
          ].map(([label, bar]) => (
            <div key={label} className="space-y-0.5">
              <div className="flex justify-between text-[10px] text-slate-600 font-semibold">
                <span>{label}</span>
                <span>Indicative</span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                <div className={`h-full rounded-full ${bar}`} />
              </div>
            </div>
          ))}
        </div>
      ),
    },
    {
      to: '/reports',
      eyebrow: 'Medical Report Summarizer',
      headline: 'OCR + Summary',
      sub: 'Preserves 10^3/uL & 10^6/uL units',
      gradient: 'from-[#065f46] via-[#047857] to-[#022c22]',
      badge: sysInfo.tesseractAvailable ? 'Tesseract + PDFBox Ready' : 'PDF Extraction Ready',
      preview: (
        <div className="rounded-xl bg-white/95 text-slate-900 p-3 space-y-1.5 shadow-sm text-[11px]">
          <div className="flex items-center justify-between font-bold border-b border-slate-200 pb-1">
            <span>CBC Report Preview</span>
            <span className="text-[9px] uppercase bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">Demo</span>
          </div>
          <div className="flex justify-between"><span>Hemoglobin</span><strong className="tabular-nums">11.2 g/dL</strong></div>
          <div className="flex justify-between"><span>WBC Count</span><strong className="tabular-nums">11.8 10³/µL</strong></div>
          <div className="flex justify-between"><span>RBC Count</span><strong className="tabular-nums">4.3 10⁶/µL</strong></div>
          <div className="flex justify-between"><span>Platelets</span><strong className="tabular-nums">245 10³/µL</strong></div>
        </div>
      ),
    },
    {
      to: '/hospitals',
      eyebrow: 'OpenStreetMap Directory',
      headline: `${hospitals.length} Hospitals`,
      sub: 'Interactive Bhopal care map',
      gradient: 'from-[#7f1d1d] via-[#9a3412] to-[#3b0a0a]',
      badge: 'Interactive Map · ER Filter',
      preview: (
        <div className="rounded-xl bg-white/15 backdrop-blur border border-white/25 p-3 h-[112px] flex flex-col justify-between text-white">
          <div className="flex items-center justify-between text-[11px] font-bold">
            <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-amber-300" /> Bhopal Areas</span>
            <span className="inline-flex items-center gap-1 bg-rose-600 px-1.5 py-0.5 rounded text-[10px]"><Siren className="h-3 w-3" /> ER</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[10px] font-semibold">
            <span className="rounded-md bg-white/20 px-2 py-1 truncate">Arera Colony</span>
            <span className="rounded-md bg-white/20 px-2 py-1 truncate">MP Nagar</span>
            <span className="rounded-md bg-white/20 px-2 py-1 truncate">Kolar Road</span>
            <span className="rounded-md bg-white/20 px-2 py-1 truncate">Shahpura</span>
          </div>
        </div>
      ),
    },
    {
      to: '/doctors',
      eyebrow: 'Specialist Discovery',
      headline: `${doctors.length} Doctors`,
      sub: 'Filter specialty, type & language',
      gradient: 'from-[#a21caf] via-[#7e22ce] to-[#3b0764]',
      badge: 'Zero Fake Ratings · EN / HI',
      preview: (
        <div className="rounded-xl bg-white/95 text-slate-900 p-3 space-y-2 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-bold text-purple-900">
            <Stethoscope className="h-4 w-4 text-purple-700" /> Top Specialties
          </div>
          <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold">
            {['Cardiology', 'Orthopedics', 'Pediatrics', 'Gynecology', 'ENT', 'Neurology'].map((s) => (
              <span key={s} className="rounded-full bg-purple-50 border border-purple-200 text-purple-900 px-2 py-0.5">
                {s}
              </span>
            ))}
          </div>
        </div>
      ),
    },
    {
      to: '/compare',
      eyebrow: 'Side-by-Side Matrix',
      headline: 'Compare Care',
      sub: 'Highlight facility differences',
      gradient: 'from-[#0f766e] via-[#0e7490] to-[#082f49]',
      badge: `${selectedIds.length} Selected · Up to 4`,
      preview: (
        <div className="rounded-xl bg-white/95 text-slate-900 p-3 grid grid-cols-3 gap-1.5 text-center shadow-sm text-[10px] font-semibold">
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2">
            <p className="text-emerald-800 font-bold">Govt</p>
            <p className="text-slate-500 mt-0.5">Low Est.</p>
          </div>
          <div className="rounded-lg bg-sky-50 border border-sky-200 p-2">
            <p className="text-sky-800 font-bold">Trust</p>
            <p className="text-slate-500 mt-0.5">Mid Est.</p>
          </div>
          <div className="rounded-lg bg-teal-50 border border-teal-200 p-2">
            <p className="text-teal-800 font-bold">Private</p>
            <p className="text-slate-500 mt-0.5">Multi-ER</p>
          </div>
        </div>
      ),
    },
  ];

  const snapshotTiles = [
    { label: 'Upcoming Visits', value: summary?.upcomingAppointments ?? 0, icon: CalendarCheck, tone: 'bg-teal-50 text-teal-800 border-teal-100', to: '/planner' },
    { label: 'Active Reminders', value: summary?.activeReminders ?? 0, icon: Bell, tone: 'bg-sky-50 text-sky-800 border-sky-100', to: '/planner' },
    { label: 'Saved Reports', value: summary?.savedReports ?? 0, icon: FileText, tone: 'bg-emerald-50 text-emerald-800 border-emerald-100', to: '/reports' },
    { label: 'AI Conversations', value: summary?.chatConversations ?? 0, icon: MessageSquare, tone: 'bg-amber-50 text-amber-900 border-amber-100', to: '/assistant' },
  ];

  const specialtyTiles = [
    { name: 'Cardiology', desc: 'Heart & diagnostics', bg: 'bg-rose-50 text-rose-800 border-rose-100' },
    { name: 'Orthopedics', desc: 'Bone & joint care', bg: 'bg-sky-50 text-sky-800 border-sky-100' },
    { name: 'Pediatrics', desc: 'Child healthcare', bg: 'bg-emerald-50 text-emerald-800 border-emerald-100' },
    { name: 'Gynecology', desc: 'Maternity & wellness', bg: 'bg-purple-50 text-purple-800 border-purple-100' },
  ];

  const topTreatments = treatments.slice(0, 4);
  const topHospitals = hospitals.slice(0, 4);

  return (
    <div className="space-y-4 fade-in min-w-0">
      {error && <DisclaimerBanner variant="warning">{error}</DisclaimerBanner>}

      {/* Row 1: Vibrant Tall Storefront Hero Cards Carousel */}
      <section className="relative" aria-label="Featured HealthNavigator modules">
        <button
          type="button"
          onClick={() => scrollRail(heroRailRef, -320)}
          className="hidden sm:flex min-[1650px]:hidden absolute left-1.5 top-1/2 -translate-y-1/2 z-10 h-14 w-9 rounded-lg bg-white/95 hover:bg-white border border-slate-200 shadow-lg items-center justify-center text-slate-800 transition"
          aria-label="Scroll featured cards left"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div ref={heroRailRef} className="flex gap-3 overflow-x-auto hn-no-scrollbar snap-x snap-mandatory pb-1">
          {heroCards.map((card) => (
            <Link
              key={card.to}
              to={card.to}
              className={`snap-start shrink-0 w-[238px] sm:w-[258px] lg:w-[272px] xl:flex-1 xl:min-w-[248px] h-[348px] rounded-2xl bg-gradient-to-b ${card.gradient} p-4 text-white flex flex-col justify-between shadow-md hover:-translate-y-0.5 hover:shadow-xl transition group`}
            >
              <div className="space-y-1">
                <p className="text-[11px] font-semibold text-white/85">{card.eyebrow}</p>
                <h2 className="text-2xl font-extrabold tracking-tight leading-tight">{card.headline}</h2>
                <p className="text-xs text-white/90">{card.sub}</p>
              </div>

              <div className="my-2">{card.preview}</div>

              <div className="rounded-lg bg-white px-2.5 py-1.5 flex items-center justify-between gap-2 text-[#131921] shadow-sm">
                <span className="text-[10px] font-bold leading-tight truncate">{card.badge}</span>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-500 group-hover:translate-x-0.5 transition" />
              </div>
            </Link>
          ))}
        </div>

        <button
          type="button"
          onClick={() => scrollRail(heroRailRef, 320)}
          className="hidden sm:flex min-[1650px]:hidden absolute right-1.5 top-1/2 -translate-y-1/2 z-10 h-14 w-9 rounded-lg bg-white/95 hover:bg-white border border-slate-200 shadow-lg items-center justify-center text-slate-800 transition"
          aria-label="Scroll featured cards right"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </section>

      {/* Row 2: 4-Column White Bento Quad-Cards Grid */}
      <section className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-4">
        {/* Quad 1: Your Healthcare Snapshot */}
        <div className="bg-white rounded-xl p-4 shadow-card border border-slate-200/70 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[15px] font-bold text-slate-900">Your care snapshot, {user?.fullName?.split(' ')[0] || 'Guest'}</h2>
            <Link to="/planner" className="text-slate-500 hover:text-brand-700" aria-label="Open planner">
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-2.5 flex-1">
            {snapshotTiles.map(({ label, value, icon: Icon, tone, to }) => (
              <Link key={label} to={to} className={`rounded-lg border p-3 flex flex-col justify-between hover:brightness-95 transition ${tone}`}>
                <Icon className="h-4 w-4 opacity-80" />
                <div className="mt-2">
                  <p className="text-2xl font-extrabold tabular-nums leading-none">{value}</p>
                  <p className="text-[11px] font-semibold mt-1 leading-tight">{label}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Quad 2: Explore by Specialty */}
        <div className="bg-white rounded-xl p-4 shadow-card border border-slate-200/70 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[15px] font-bold text-slate-900">Explore by specialty</h2>
            <Link to="/hospitals" className="text-slate-500 hover:text-brand-700" aria-label="All specialties">
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-2.5 flex-1">
            {specialtyTiles.map((s) => (
              <Link
                key={s.name}
                to={`/hospitals?specialty=${encodeURIComponent(s.name)}`}
                className={`rounded-lg border p-3 flex flex-col justify-between hover:brightness-95 transition ${s.bg}`}
              >
                <HeartPulse className="h-4 w-4 opacity-80" />
                <div className="mt-2">
                  <p className="text-xs font-extrabold leading-tight">{s.name}</p>
                  <p className="text-[10px] opacity-80 mt-0.5">{s.desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Quad 3: Indicative Costs */}
        <div className="bg-white rounded-xl p-4 shadow-card border border-slate-200/70 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[15px] font-bold text-slate-900">Indicative INR estimates</h2>
            <Link to="/cost-estimator" className="text-slate-500 hover:text-brand-700" aria-label="All cost estimates">
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-2.5 flex-1">
            {topTreatments.length === 0 ? (
              <p className="col-span-2 text-xs text-slate-500 py-6 text-center">No treatments loaded.</p>
            ) : (
              topTreatments.map((t) => (
                <Link
                  key={t.id}
                  to={`/cost-estimator?treatmentId=${t.id}&city=Bhopal`}
                  className="rounded-lg border border-slate-200 bg-slate-50 hover:bg-amber-50 hover:border-amber-300 p-2.5 flex flex-col justify-between transition"
                >
                  <span className="text-[10px] font-bold uppercase text-amber-800 truncate">{t.category}</span>
                  <p className="text-[11px] font-bold text-slate-900 leading-snug line-clamp-2 break-words mt-1.5">{t.name}</p>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Quad 4: Bhopal Hospitals (Sample Demo) */}
        <div className="bg-white rounded-xl p-4 shadow-card border border-slate-200/70 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[15px] font-bold text-slate-900">Bhopal hospitals &amp; clinics</h2>
            <Link to="/hospitals" className="text-slate-500 hover:text-brand-700" aria-label="All hospitals">
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-2.5 flex-1">
            {topHospitals.length === 0 ? (
              <p className="col-span-2 text-xs text-slate-500 py-6 text-center">No hospitals loaded.</p>
            ) : (
              topHospitals.map((h) => (
                <Link
                  key={h.id}
                  to={`/hospitals?q=${encodeURIComponent(h.name)}`}
                  className="rounded-lg border border-slate-200 bg-slate-50 hover:bg-brand-50 hover:border-brand-300 p-2.5 flex flex-col justify-between transition"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-bold uppercase text-brand-700 truncate">
                      {HOSPITAL_TYPE_LABELS[h.hospitalType] || h.hospitalType}
                    </span>
                    {h.emergencyAvailable && <Siren className="h-3 w-3 text-rose-600 shrink-0" />}
                  </div>
                  <p className="text-[11px] font-bold text-slate-900 leading-snug line-clamp-2 mt-1">{h.name}</p>
                </Link>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Row 3: All Bhopal Hospitals Quick Compare Rail */}
      <section className="bg-white rounded-xl p-4 sm:p-5 shadow-card border border-slate-200/70 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">Compare Bhopal facilities side by side</h2>
            <p className="text-xs text-slate-500">Tap + to add sample facilities (zero fake ratings or fabricated prices).</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollRail(hospitalRailRef, -300)}
              className="h-8 w-8 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50 flex items-center justify-center"
              aria-label="Scroll hospitals left"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollRail(hospitalRailRef, 300)}
              className="h-8 w-8 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50 flex items-center justify-center"
              aria-label="Scroll hospitals right"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <Link to="/compare" className="text-xs font-bold text-brand-700 hover:underline ml-1">
              Open matrix ({selectedIds.length}) ›
            </Link>
          </div>
        </div>

        <div ref={hospitalRailRef} className="flex gap-3 overflow-x-auto hn-no-scrollbar pb-1">
          {hospitals.map((h) => {
            const inCompare = selectedIds.includes(h.id);
            return (
              <div
                key={h.id}
                className="w-56 xl:flex-1 xl:min-w-[220px] shrink-0 rounded-xl border border-slate-200 bg-slate-50/70 p-3 flex flex-col justify-between gap-2.5 hover:border-brand-400 transition"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-bold uppercase text-brand-700">
                      {HOSPITAL_TYPE_LABELS[h.hospitalType] || h.hospitalType}
                    </span>
                    <span className="text-[9px] font-semibold uppercase text-sky-700 bg-sky-50 border border-sky-200 px-1.5 py-0.5 rounded">
                      Sample Demo
                    </span>
                  </div>
                  <p className="text-xs font-bold text-slate-900 line-clamp-2 leading-snug">{h.name}</p>
                  <p className="text-[11px] text-slate-500 flex items-center gap-1 truncate">
                    <MapPin className="h-3 w-3 shrink-0" /> {h.area || h.city}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-200/70">
                  <Link to={`/hospitals?q=${encodeURIComponent(h.name)}`} className="text-[11px] font-semibold text-slate-700 hover:text-brand-700">
                    View map
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleCompareToggle(h.id)}
                    aria-label={inCompare ? `Remove ${h.name} from comparison` : `Add ${h.name} to comparison`}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                      inCompare
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#ffd814] hover:bg-[#f7ca00] text-[#131921]'
                    }`}
                  >
                    {inCompare ? <Check className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
                    {inCompare ? 'Added' : 'Compare'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Row 4: Appointments & Reminders */}
      <div className="grid gap-3.5 lg:grid-cols-2">
        <div className="bg-white rounded-xl p-4 sm:p-5 shadow-card border border-slate-200/70 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <CalendarCheck className="h-4 w-4 text-brand-600" /> Upcoming Appointments
            </h2>
            <Link to="/planner" className="text-xs font-semibold text-brand-700 hover:underline">View all ›</Link>
          </div>
          {appointments.length === 0 ? (
            <p className="text-xs text-slate-500 py-3">No upcoming appointments yet. Add one in your Healthcare Planner.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {appointments.map((a) => (
                <li key={a.id} className="py-2.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{a.title}</p>
                    <p className="text-[11px] text-slate-500">{a.specialty || 'Consultation'} {a.location ? `· ${a.location}` : ''}</p>
                  </div>
                  <span className="shrink-0 rounded-md bg-brand-50 border border-brand-100 px-2 py-0.5 text-[11px] font-semibold text-brand-800">
                    {formatDate(a.appointmentDate)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white rounded-xl p-4 sm:p-5 shadow-card border border-slate-200/70 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Bell className="h-4 w-4 text-sky-600" /> Active Health Reminders
            </h2>
            <Link to="/planner" className="text-xs font-semibold text-brand-700 hover:underline">Manage ›</Link>
          </div>
          {reminders.length === 0 ? (
            <p className="text-xs text-slate-500 py-3">No active reminders. Keep track of checkups or notes in your planner.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {reminders.map((r) => (
                <li key={r.id} className="py-2.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{r.title}</p>
                    <p className="text-[11px] text-slate-500">{r.frequency} · User-entered</p>
                  </div>
                  <span className="shrink-0 text-[11px] font-medium text-slate-600">{formatDate(r.dueDate)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Emergency & Transparency Footer Note */}
      <div className="rounded-xl bg-white border border-slate-200/80 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 shadow-card">
        <span className="inline-flex items-center gap-1.5">
          <ShieldAlert className="h-4 w-4 text-rose-600 shrink-0" />
          <strong>Medical Safety:</strong> Educational guidance only (not diagnosis/prescription). Indicative INR estimates, not guaranteed quotations.
        </span>
        <span className="font-bold text-rose-700">Emergency (India): 108 / 112</span>
      </div>
    </div>
  );
}
