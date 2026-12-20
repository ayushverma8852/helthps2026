import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  Building2,
  Calculator,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  FileText,
  GitCompareArrows,
  MapPin,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import api from '../../api/client.js';
import { DisclaimerBanner } from '../../components/UI.jsx';

const modules = [
  { icon: Bot, title: 'AI Healthcare Assistant', desc: 'Hindi & English guidance powered by Groq API for general health questions, medical term explanations, and specialty navigation.', to: '/assistant', color: 'bg-brand-50 text-brand-700' },
  { icon: Calculator, title: 'Medical Cost Estimator', desc: 'Transparent indicative INR ranges across government, charitable trust, and private facilities with itemized breakdowns.', to: '/cost-estimator', color: 'bg-clinical-50 text-clinical-600' },
  { icon: Building2, title: 'Hospital & Doctor Discovery', desc: 'Search Bhopal healthcare providers by specialty, type, and neighborhood on an interactive OpenStreetMap directory.', to: '/hospitals', color: 'bg-emerald-50 text-emerald-700' },
  { icon: GitCompareArrows, title: 'Hospital Comparison', desc: 'Compare up to four facilities side by side across specialties, facilities, indicative costs, and verification status.', to: '/compare', color: 'bg-sky-50 text-sky-700' },
  { icon: CalendarCheck, title: 'Personalized Health Planner', desc: 'Organize appointments, preventive checkups, personal health notes, and user-entered reminders securely.', to: '/planner', color: 'bg-teal-50 text-teal-700' },
  { icon: FileText, title: 'Medical Report Summarizer', desc: 'Upload images or PDFs for Tesseract OCR extraction and plain-language summaries that preserve original lab values.', to: '/reports', color: 'bg-indigo-50 text-indigo-700' },
  { icon: ShieldCheck, title: 'Admin Transparency Console', desc: 'Role-protected dashboard for managing hospitals, doctors, treatments, cost records, and verification statuses.', to: '/admin/login', color: 'bg-slate-100 text-slate-700' },
];

const howItWorks = [
  {
    step: '01',
    title: 'Discover & Filter Care',
    desc: 'Search Bhopal hospitals, clinics, and doctors by specialty, type, area, and spoken language on the interactive OpenStreetMap directory.',
  },
  {
    step: '02',
    title: 'Understand Costs & Reports',
    desc: 'Compare indicative INR treatment breakdowns side by side and summarize uploaded lab reports while preserving exact numeric units.',
  },
  {
    step: '03',
    title: 'Ask, Plan & Act Safely',
    desc: 'Get bilingual (EN/HI) educational guidance with emergency escalation (108 / 112) and track appointments, reminders, and notes privately.',
  },
];

const faqs = [
  {
    q: 'Are the hospital listings and cost ranges official quotations?',
    a: 'No. Initial Bhopal records are clearly labeled SAMPLE_DEMO for transparency and demonstration. Cost breakdowns are indicative INR estimates — always request an official written quotation directly from your hospital.',
  },
  {
    q: 'Does the AI assistant diagnose conditions or prescribe medicines?',
    a: 'Never. The bilingual English/Hindi assistant provides general healthcare education, explains medical terms, suggests specialties, and flags emergency warning signs (calling 108 / 112 in India). Always consult a qualified doctor.',
  },
  {
    q: 'How are uploaded medical reports protected?',
    a: 'Uploaded images and PDFs are signature-validated (magic bytes), stored privately outside public web roots, auto-purged after the retention period, and permanently deletable anytime from your account.',
  },
  {
    q: 'Is HealthNavigator AI free to use?',
    a: 'Yes. Browsing hospitals, doctors, cost estimates, and side-by-side comparison works without login. Creating a free account unlocks saved AI chat history, personal healthcare planning, and report summarization.',
  },
];

export default function LandingPage() {
  const [openFaq, setOpenFaq] = useState(0);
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
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#131921] via-[#232f3e] to-[#0f3d3e] text-white border-b border-white/10">
        <div className="w-full px-4 py-14 sm:px-6 lg:px-10 lg:py-20 grid gap-10 lg:grid-cols-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#febd69]/40 bg-[#febd69]/15 px-3.5 py-1 text-xs font-bold text-[#febd69]">
              <MapPin className="h-3.5 w-3.5" /> Initial Demo City: Bhopal, Madhya Pradesh
            </span>
            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl leading-[1.12]">
              Smart Healthcare. <br className="hidden sm:block" />
              <span className="text-[#febd69]">Transparent Costs.</span> Better Decisions.
            </h1>
            <p className="text-base sm:text-lg text-slate-200 max-w-2xl leading-relaxed">
              HealthNavigator AI brings together interactive hospital discovery, indicative treatment cost estimates,
              bilingual AI healthcare education, personal health organization, and OCR-based report summaries in one transparent storefront hub.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link to="/register" className="hn-btn-primary px-6 py-3 text-sm">
                Start Navigating Free <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/hospitals" className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/30 bg-white/10 hover:bg-white/20 px-6 py-3 text-sm font-semibold text-white transition">
                Explore Bhopal Map
              </Link>
              <Link to="/cost-estimator" className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/30 bg-white/10 hover:bg-white/20 px-6 py-3 text-sm font-semibold text-white transition">
                Estimate Treatment Costs
              </Link>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-2 pt-2 text-xs font-medium text-slate-200">
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-400" /> Hindi &amp; English Support</span>
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-400" /> Zero Fake Ratings or Quotes</span>
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-400" /> Privacy-First Report Storage</span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-white text-slate-900 rounded-2xl p-6 sm:p-7 space-y-5 shadow-2xl border border-slate-200">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Platform Snapshot</p>
                  <p className="text-lg font-bold text-slate-900">Bhopal Care Navigation</p>
                </div>
                <span className="rounded-full bg-sky-50 border border-sky-200 px-2.5 py-1 text-[11px] font-semibold text-sky-700">
                  Sample Demo Data
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
                  <Building2 className="h-5 w-5 text-brand-600 mb-2" />
                  <p className="text-xl font-bold text-slate-900">{liveStats.hospitals ?? '—'}</p>
                  <p className="text-xs text-slate-600">Facilities Mapped</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
                  <Stethoscope className="h-5 w-5 text-clinical-600 mb-2" />
                  <p className="text-xl font-bold text-slate-900">{liveStats.doctors ?? '—'}</p>
                  <p className="text-xs text-slate-600">Doctor Profiles</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
                  <Calculator className="h-5 w-5 text-emerald-600 mb-2" />
                  <p className="text-xl font-bold text-slate-900">{liveStats.treatments ?? '—'}</p>
                  <p className="text-xs text-slate-600">Tracked Treatments</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
                  <ShieldCheck className="h-5 w-5 text-slate-700 mb-2" />
                  <p className="text-xl font-bold text-slate-900">7</p>
                  <p className="text-xs text-slate-600">Integrated Modules</p>
                </div>
              </div>
              {liveStats.error ? (
                <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  Live backend statistics are temporarily unavailable (confirm backend is running on port 8080).
                </p>
              ) : liveStats.groqConfigured !== null && (
                <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
                  <span className={`rounded-full border px-2.5 py-1 ${liveStats.groqConfigured ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>
                    Groq AI: {liveStats.groqConfigured ? 'Ready' : 'Key not set'}
                  </span>
                  <span className={`rounded-full border px-2.5 py-1 ${liveStats.tesseractAvailable ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>
                    Tesseract OCR: {liveStats.tesseractAvailable ? 'Ready' : 'Not installed'}
                  </span>
                </div>
              )}
              <div className="rounded-xl bg-brand-50/70 border border-brand-100 p-3.5 text-xs text-brand-900 leading-relaxed">
                <strong>Transparency first:</strong> Every directory entry and price estimate is tagged with its verification status (<code>SAMPLE_DEMO</code>, <code>PENDING_REVIEW</code>, or <code>VERIFIED</code>).
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Modules Grid */}
      <section className="w-full px-4 py-14 sm:px-6 lg:px-10">
        <div className="max-w-2xl mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Seven Integrated Modules</h2>
          <p className="mt-2 text-slate-600">
            Designed to reduce healthcare information gaps with clear interfaces backed by Java Spring Boot, MySQL 8, Groq AI, OpenStreetMap, and Tesseract OCR.
          </p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map(({ icon: Icon, title, desc, to, color }) => (
            <Link key={title} to={to} className="hn-card p-6 group transition hover:border-brand-300 hover:shadow-soft flex flex-col">
              <div className={`h-11 w-11 rounded-xl flex items-center justify-center mb-4 ${color}`}>
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900 group-hover:text-brand-700 transition">{title}</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed flex-1">{desc}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700">
                Open module <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>

        <div className="mt-10">
          <DisclaimerBanner variant="warning" title="Important Medical & Data Transparency Notice">
            HealthNavigator AI is an educational healthcare navigation platform—it does <strong>not</strong> diagnose medical conditions, prescribe medicines, or provide guaranteed hospital quotations. For medical emergencies in India, call <strong>108</strong> or <strong>112</strong> immediately.
          </DisclaimerBanner>
        </div>
      </section>

      {/* How It Works */}
      <section className="w-full bg-white border-y border-slate-200/80 px-4 py-14 sm:px-6 lg:px-10">
        <div className="max-w-3xl mb-10">
          <span className="text-xs font-bold uppercase tracking-wider text-brand-700">Simple Workflow</span>
          <h2 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">How HealthNavigator AI Works</h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600">
            Designed like a clear, trustworthy everyday portal — from finding care to preparing informed questions for your doctor.
          </p>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {howItWorks.map((item) => (
            <div key={item.step} className="rounded-2xl border border-slate-200 bg-[#eaeded]/50 p-6 space-y-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#131921] text-[#febd69] text-xs font-extrabold">
                {item.step}
              </span>
              <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Frequently Asked Questions */}
      <section className="w-full px-4 py-14 sm:px-6 lg:px-10">
        <div className="grid gap-8 lg:grid-cols-12 items-start">
          <div className="lg:col-span-4 space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-700">Transparency &amp; Safety</span>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Frequently Asked Questions</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Clear answers about sample data labels, AI medical safety guardrails, and document privacy.
            </p>
          </div>
          <div className="lg:col-span-8 space-y-3">
            {faqs.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="hn-card overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                    className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-slate-900 hover:bg-slate-50 transition"
                  >
                    <span>{item.q}</span>
                    <ChevronDown className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom Conversion Banner */}
      <section className="w-full px-4 pb-6 sm:px-6 lg:px-10">
        <div className="rounded-2xl bg-gradient-to-r from-[#131921] via-[#232f3e] to-[#0f3d3e] text-white p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 shadow-md">
          <div className="space-y-2 max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Ready to navigate healthcare with clarity?</h2>
            <p className="text-sm text-slate-200 leading-relaxed">
              Create your free account to save Hindi &amp; English AI chats, organize reminders, and summarize lab reports securely.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link to="/register" className="hn-btn-primary px-6 py-3 text-sm">
              Create Free Account <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/about" className="inline-flex items-center justify-center rounded-lg border border-white/30 bg-white/10 hover:bg-white/20 px-5 py-3 text-sm font-semibold text-white transition">
              Safety &amp; Privacy
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
