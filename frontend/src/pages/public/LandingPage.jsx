import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  Building2,
  Calculator,
  CalendarCheck,
  CheckCircle2,
  FileText,
  GitCompareArrows,
  Lock,
  MapPin,
  PhoneCall,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import api from '../../api/client.js';
import { DisclaimerBanner } from '../../components/UI.jsx';
import { LandingProductPreview } from '../../components/MedicalVisuals.jsx';

const flagshipInnovations = [
  {
    icon: Bot,
    badge: 'Bilingual EN / HI',
    badgeTone: 'bg-[#F0FDFA] text-[#0F766E] border-[#CCFBF1]',
    iconTone: 'bg-[#F0FDFA] text-[#0D9488] border-[#CCFBF1]',
    title: 'AI Healthcare Assistant',
    desc: 'Ask general health questions, decode medical terminology, and discover relevant specialties — backed by emergency escalation (108 / 112) and strict non-diagnosis guardrails.',
    to: '/assistant',
    previewType: 'chat',
  },
  {
    icon: Calculator,
    badge: 'Transparent INR',
    badgeTone: 'bg-[#F0F9FF] text-[#0369A1] border-[#E0F2FE]',
    iconTone: 'bg-[#F0F9FF] text-[#0369A1] border-[#E0F2FE]',
    title: 'Medical Cost Estimator',
    desc: 'Compare indicative cost ranges across government, charitable trust, and private facilities with itemized expense categories and explicit source metadata.',
    to: '/cost-estimator',
    previewType: 'cost',
  },
  {
    icon: FileText,
    badge: 'OCR + AI Summary',
    badgeTone: 'bg-[#ECFDF5] text-[#047857] border-[#D1FAE5]',
    iconTone: 'bg-[#ECFDF5] text-[#047857] border-[#D1FAE5]',
    title: 'AI Medical Report Summarizer',
    desc: 'Upload medical images or PDFs for Tesseract OCR extraction, preserved scientific units (10^3/uL, 10^6/uL), and calm plain-language explanations.',
    to: '/reports',
    previewType: 'ocr',
  },
];

const sixCoreFeatures = [
  { icon: Bot, title: 'AI Healthcare Assistant', desc: 'Hindi & English educational Q&A with saved chat history and safety notices.', to: '/assistant' },
  { icon: Calculator, title: 'Medical Cost Estimator', desc: 'Indicative min, avg, and max INR estimates with itemized breakdowns.', to: '/cost-estimator' },
  { icon: Building2, title: 'Hospital & Doctor Discovery', desc: 'Search Bhopal facilities and doctors by specialty, type, and language on Leaflet maps.', to: '/hospitals' },
  { icon: GitCompareArrows, title: 'Hospital Comparison', desc: 'Compare up to four facilities side by side with difference highlights and zero fake ratings.', to: '/compare' },
  { icon: FileText, title: 'AI Report Summarizer', desc: 'Private document storage, OCR review, terminology cards, and permanent delete.', to: '/reports' },
  { icon: CalendarCheck, title: 'Personalized Health Planner', desc: 'Appointments, user-entered reminders, personal health profile, and notes.', to: '/planner' },
];

const howItWorks = [
  { num: '01', title: 'Discover & Explore', desc: 'Search hospitals, doctors, and specialties in Bhopal or ask the bilingual assistant which specialist to consult.' },
  { num: '02', title: 'Estimate & Understand', desc: 'Inspect indicative INR treatment breakdowns and upload synthetic or personal reports to simplify medical terminology.' },
  { num: '03', title: 'Plan & Consult Safely', desc: 'Organize visits and reminders privately while carrying structured questions into your appointment with a licensed doctor.' },
];

export default function LandingPage() {
  const [liveStats, setLiveStats] = useState({
    hospitals: null,
    doctors: null,
    treatments: null,
    groqConfigured: null,
    tesseractAvailable: null,
    error: false,
  });

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/hospitals'),
      api.get('/doctors'),
      api.get('/costs/treatments'),
      api.get('/public/info'),
    ])
      .then(([hRes, dRes, tRes, iRes]) => {
        if (!active) return;
        setLiveStats({
          hospitals: Array.isArray(hRes.data) ? hRes.data.length : null,
          doctors: Array.isArray(dRes.data) ? dRes.data.length : null,
          treatments: Array.isArray(tRes.data) ? tRes.data.length : null,
          groqConfigured: Boolean(iRes.data?.groqConfigured),
          tesseractAvailable: Boolean(iRes.data?.tesseractAvailable),
          error: false,
        });
      })
      .catch(() => {
        if (!active) return;
        setLiveStats((prev) => ({ ...prev, error: true }));
      });
    return () => { active = false; };
  }, []);

  return (
    <div className="fade-in">
      {/* Hero Section */}
      <section className="relative overflow-hidden hn-mesh-hero border-b border-[#E2E8F0]">
        <div className="pointer-events-none absolute inset-0 hn-grid-pattern" aria-hidden="true" />
        <div className="relative w-full px-4 py-14 sm:px-6 lg:px-8 xl:px-10 lg:py-20 grid gap-10 lg:grid-cols-12 items-center">
          <div className="lg:col-span-6 space-y-6 hn-reveal">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#CCFBF1] bg-white/90 backdrop-blur px-3.5 py-1.5 text-xs font-semibold text-[#0F766E] shadow-sm">
              <span className="h-2 w-2 rounded-full bg-[#0D9488] hn-live-dot" aria-hidden="true" />
              <MapPin className="h-3.5 w-3.5 text-[#0D9488]" /> Demonstration City: Bhopal, Madhya Pradesh
            </span>
            <h1 className="text-4xl sm:text-5xl lg:text-[52px] font-extrabold tracking-tight text-[#0B2336] leading-[1.09]">
              Healthcare Decisions{' '}
              <span className="hn-gradient-text">Made Simpler.</span>
            </h1>
            <p className="text-base sm:text-[17px] text-[#475569] max-w-xl leading-relaxed">
              Understand medical reports, estimate treatment expenses, discover healthcare providers and manage your health journey with intelligent AI-powered assistance.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link to="/register" className="hn-btn-primary px-6 py-3 text-sm">
                Get Started <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/hospitals" className="hn-btn-secondary px-6 py-3 text-sm">
                Explore Healthcare
              </Link>
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-2 pt-2 text-xs font-medium text-[#475569]">
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-[#0D9488]" /> English &amp; Hindi Support</span>
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-[#0D9488]" /> Labeled Sample Data (No Fake Ratings)</span>
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-[#0D9488]" /> Privacy-First Document Storage</span>
            </div>
          </div>

          {/* Authentic Mini Product Preview backed by Real DB Snapshot */}
          <div className="lg:col-span-6 hn-reveal hn-stagger-2">
            <LandingProductPreview liveStats={liveStats} />
          </div>
        </div>
      </section>

      {/* Three Flagship Innovations — Bento Grid */}
      <section className="w-full px-4 py-16 sm:px-6 lg:px-8 xl:px-10">
        <div className="max-w-2xl mb-10 space-y-2">
          <p className="hn-eyebrow">Flagship Innovations</p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0B2336]">Intelligence Where Patients Need It Most</h2>
          <p className="text-sm sm:text-base text-[#64748B]">Three focused tools designed to reduce confusion around symptoms, medical costs, and laboratory reports.</p>
        </div>
        <div className="grid gap-5 lg:grid-cols-3">
          {flagshipInnovations.map(({ icon: Icon, badge, badgeTone, iconTone, title, desc, to, previewType }, idx) => (
            <Link key={title} to={to} className={`hn-flagship-card p-6 flex flex-col justify-between gap-5 group hn-reveal hn-stagger-${idx + 1}`}>
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div className={`h-11 w-11 rounded-xl border flex items-center justify-center transition-transform duration-200 group-hover:scale-105 ${iconTone}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${badgeTone}`}>
                    {badge}
                  </span>
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg font-bold text-[#0B2336] group-hover:text-[#0D9488] transition-colors">{title}</h3>
                  <p className="text-sm text-[#64748B] leading-relaxed">{desc}</p>
                </div>

                {/* Crisp Miniature UI Context Strip */}
                {previewType === 'chat' && (
                  <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3 space-y-1.5 text-[11px]">
                    <div className="flex items-center justify-between text-[#64748B]">
                      <span className="font-semibold text-[#0F766E]">SafeMarkdown Output</span>
                      <span>EN / HI</span>
                    </div>
                    <p className="text-[#334155]">Suggests specialty + <strong>108 / 112</strong> escalation.</p>
                  </div>
                )}
                {previewType === 'cost' && (
                  <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3 space-y-1.5 text-[11px]">
                    <div className="flex items-center justify-between text-[#64748B]">
                      <span className="font-semibold text-[#0369A1]">Category Range Scale</span>
                      <span>Indicative</span>
                    </div>
                    <div className="flex items-center gap-1.5 pt-0.5">
                      <span className="h-2 flex-1 rounded-full bg-[#14B8A6]/70" />
                      <span className="h-2 flex-[1.5] rounded-full bg-[#0D9488]" />
                      <span className="h-2 flex-[2] rounded-full bg-[#0369A1]" />
                    </div>
                  </div>
                )}
                {previewType === 'ocr' && (
                  <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3 space-y-1.5 text-[11px]">
                    <div className="flex items-center justify-between text-[#64748B]">
                      <span className="font-semibold text-[#047857]">Unit-Safe Extraction</span>
                      <span>Max 10 MB</span>
                    </div>
                    <p className="font-mono text-[10.5px] text-[#334155]">PNG · JPG · PDF → <span className="text-[#0F766E] font-semibold">10^3/uL · 10^6/uL</span></p>
                  </div>
                )}
              </div>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0D9488]">
                Open tool <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Six Core Features */}
      <section className="bg-white border-y border-[#E2E8F0] py-16">
        <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10">
          <div className="max-w-2xl mb-10 space-y-2">
            <p className="hn-eyebrow">Complete Platform</p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0B2336]">Six Core Healthcare Modules</h2>
            <p className="text-sm sm:text-base text-[#64748B]">One unified platform backed by React, Spring Boot 3, MySQL 8, Groq AI, OpenStreetMap, and Tesseract OCR.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sixCoreFeatures.map(({ icon: Icon, title, desc, to }) => (
              <Link key={title} to={to} className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-white hover:border-[#0D9488]/40 hover:shadow-elevated p-5 flex items-start gap-4 transition group">
                <div className="h-10 w-10 rounded-xl bg-white border border-[#E2E8F0] text-[#0D9488] flex items-center justify-center shrink-0">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 space-y-1">
                  <h3 className="text-sm font-bold text-[#0F172A] group-hover:text-[#0D9488] transition">{title}</h3>
                  <p className="text-xs text-[#64748B] leading-relaxed">{desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="w-full px-4 py-16 sm:px-6 lg:px-8 xl:px-10">
        <div className="max-w-2xl mb-10 space-y-2">
          <p className="hn-eyebrow text-[#0D9488]">How It Works</p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0B2336]">From Questions to Clear Next Steps</h2>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {howItWorks.map((item) => (
            <div key={item.num} className="hn-card p-6 space-y-3">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B2336] text-[#5EEAD4] text-xs font-bold">
                {item.num}
              </span>
              <h3 className="text-base font-bold text-[#0F172A]">{item.title}</h3>
              <p className="text-sm text-[#64748B] leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Healthcare Discovery Preview */}
      <section className="w-full px-4 pb-16 sm:px-6 lg:px-8 xl:px-10">
        <div className="relative overflow-hidden rounded-2xl hn-mesh-dark text-white p-7 sm:p-10 grid gap-8 lg:grid-cols-12 items-center" style={{ boxShadow: '0 20px 50px -20px rgba(11, 35, 54, 0.45)' }}>
          <div className="pointer-events-none absolute inset-0 hn-grid-pattern-dark opacity-70" aria-hidden="true" />
          <div className="relative lg:col-span-7 space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-semibold text-[#5EEAD4]">
              <MapPin className="h-3.5 w-3.5" /> Interactive Discovery Preview · Bhopal
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Explore Facilities &amp; Compare Side by Side</h2>
            <p className="text-sm text-slate-300 leading-relaxed max-w-xl">
              Browse sample hospitals across Arera Colony, MP Nagar, TT Nagar, Kolar Road, Shahpura, and Idgah Hills on an interactive OpenStreetMap map — no fabricated star ratings or fake reviews.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {['Cardiology', 'Orthopedics', 'Pediatrics', 'Gynecology', 'General Medicine'].map((s) => (
                <Link
                  key={s}
                  to={`/hospitals?specialty=${encodeURIComponent(s)}`}
                  className="rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 px-3 py-1.5 text-xs font-medium text-white transition"
                >
                  {s}
                </Link>
              ))}
            </div>
          </div>
          <div className="relative lg:col-span-5 flex flex-col sm:flex-row lg:flex-col gap-3">
            <Link to="/hospitals" className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D9488] hover:bg-[#14B8A6] px-5 py-3 text-sm font-semibold text-white transition active:scale-[0.985]">
              <Building2 className="h-4 w-4" /> Browse Bhopal Hospitals
            </Link>
            <Link to="/compare" className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 px-5 py-3 text-sm font-semibold text-white transition active:scale-[0.985]">
              <GitCompareArrows className="h-4 w-4" /> Open Comparison Matrix
            </Link>
          </div>
        </div>
      </section>

      {/* Trust, Privacy & Medical Safety */}
      <section className="w-full px-4 pb-16 sm:px-6 lg:px-8 xl:px-10 space-y-6">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="hn-card p-5 space-y-2">
            <Lock className="h-5 w-5 text-[#0D9488]" />
            <h3 className="text-sm font-bold text-[#0F172A]">Privacy &amp; Security</h3>
            <p className="text-xs text-[#64748B] leading-relaxed">BCrypt password hashing, signed JWT authentication, role-protected admin endpoints, and private report storage with immediate deletion.</p>
          </div>
          <div className="hn-card p-5 space-y-2">
            <ShieldCheck className="h-5 w-5 text-[#0D9488]" />
            <h3 className="text-sm font-bold text-[#0F172A]">Transparent Data Labels</h3>
            <p className="text-xs text-[#64748B] leading-relaxed">Demonstration hospitals, doctors, and INR estimates are clearly marked <code>SAMPLE_DEMO</code>. Zero invented testimonials, partner logos, or ratings.</p>
          </div>
          <div className="hn-card p-5 space-y-2">
            <PhoneCall className="h-5 w-5 text-[#DC2626]" />
            <h3 className="text-sm font-bold text-[#0F172A]">Emergency First (India)</h3>
            <p className="text-xs text-[#64748B] leading-relaxed">Automatic warning detection escalates urgent symptoms directly to <strong className="text-[#DC2626]">108</strong> (Ambulance) and <strong className="text-[#DC2626]">112</strong> (National Emergency).</p>
          </div>
        </div>

        <DisclaimerBanner variant="warning" title="Medical Safety Disclosure">
          HealthNavigator AI provides educational healthcare information and navigation only — it does <strong>not</strong> diagnose medical conditions, prescribe medicines, or offer guaranteed hospital quotations. Always consult a qualified physician for medical decisions.
        </DisclaimerBanner>

        {/* Final CTA */}
        <div className="rounded-2xl border border-[#CCFBF1] bg-gradient-to-r from-[#F0FDFA] to-[#ECFDF5] p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div className="space-y-1">
            <h2 className="text-xl sm:text-2xl font-bold text-[#0B2336]">Ready to simplify your healthcare journey?</h2>
            <p className="text-sm text-[#475569]">Create a free account to save AI conversations, plan appointments, and summarize reports.</p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link to="/register" className="hn-btn-primary px-6 py-3 text-sm">
              Get Started <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/about" className="hn-btn-secondary px-5 py-3 text-sm">
              About &amp; Safety
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
