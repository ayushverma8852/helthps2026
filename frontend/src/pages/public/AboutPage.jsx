import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Database, Layers, Lock, Phone, ShieldAlert, ShieldCheck } from 'lucide-react';

const areas = [
  'Arera Colony',
  'TT Nagar',
  'Kolar Road',
  'MP Nagar',
  'Shahpura',
  'Rani Kamlapati Area',
  'Bairagarh',
  'Idgah Hills',
];

const principles = [
  {
    icon: ShieldCheck,
    title: 'Responsible AI guidance',
    body: 'The assistant and report summarizer enforce strict safety guardrails: no confirmed diagnoses, no medicine prescriptions or dosage changes, and automatic emergency escalation in English and Hindi.',
  },
  {
    icon: Database,
    title: 'Honest, labeled records',
    body: 'Real hospital quotes and directories require verification. Initial Bhopal entries are clearly marked as sample demonstration data — zero fake ratings, fake rankings, or invented contact numbers.',
  },
  {
    icon: Lock,
    title: 'Security & document privacy',
    body: 'Passwords use BCrypt hashing, sessions use signed JWT tokens, and admin actions require ROLE_ADMIN. Uploaded reports are validated by file signature, stored privately, auto-removed after retention, and deletable anytime.',
  },
  {
    icon: Layers,
    title: 'Open technology stack',
    body: 'Built with React, Vite, Tailwind CSS, Leaflet with OpenStreetMap, Java 21, Spring Boot 3, Spring Security, MySQL 8, Groq API, Tesseract OCR, and Apache PDFBox.',
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-12 py-10 sm:py-12 fade-in space-y-10">
      {/* Full-width split header + emergency helplines card */}
      <div className="grid gap-8 lg:grid-cols-12 items-end pb-8 border-b border-line">
        <div className="lg:col-span-7 space-y-3">
          <p className="text-xs font-medium text-brand-700">Transparency &amp; patient safety</p>
          <h1 className="font-serif text-4xl sm:text-5xl font-medium tracking-tight text-ink leading-[1.1]">
            About AyuSetu
          </h1>
          <p className="text-base text-ink-secondary max-w-2xl leading-relaxed">
            Making healthcare discovery, indicative cost awareness, and personal health organization clearer, safer, and more transparent — starting in Bhopal, Madhya Pradesh.
          </p>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-rose-200 bg-rose-50/90 p-5 sm:p-6 space-y-3" role="alert">
            <div className="flex items-start gap-3">
              <ShieldAlert className="h-5 w-5 text-rose-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-rose-950">Medical emergency (India)</h2>
                <p className="text-xs text-rose-900/90 leading-relaxed">
                  Never delay emergency care while using any app. For chest pain, difficulty breathing, stroke signs, unconsciousness, or severe bleeding, call right away.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 pt-1 text-xs">
              <a href="tel:108" className="inline-flex items-center gap-1.5 rounded-md bg-rose-700 px-3 py-1.5 font-semibold text-white hover:bg-rose-800 transition">
                <Phone className="h-3.5 w-3.5" /> Ambulance 108
              </a>
              <a href="tel:112" className="inline-flex items-center gap-1.5 rounded-md border border-rose-300 bg-white px-3 py-1.5 font-semibold text-rose-800 hover:bg-rose-100 transition">
                Emergency 112
              </a>
              <a href="tel:104" className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-white px-2.5 py-1.5 font-medium text-rose-800 hover:bg-rose-100 transition">
                Health 104
              </a>
              <a href="tel:14416" className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-white px-2.5 py-1.5 font-medium text-rose-800 hover:bg-rose-100 transition">
                Tele-MANAS 14416
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* 4 soft equal-height principle cards across full width */}
      <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {principles.map(({ icon: Icon, title, body }) => (
          <div key={title} className="hn-card p-6 sm:p-7 flex flex-col gap-3">
            <Icon className="h-5 w-5 text-brand-700" strokeWidth={1.75} />
            <h2 className="text-base font-semibold text-ink pt-1">{title}</h2>
            <p className="text-sm text-ink-secondary leading-relaxed">{body}</p>
          </div>
        ))}
      </section>

      {/* Bottom balanced split: Sample disclosure + Forest green quick-start panel */}
      <section className="grid gap-6 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 hn-card p-6 sm:p-8 flex flex-col justify-between gap-5">
          <div className="space-y-2.5">
            <h2 className="font-serif text-2xl font-medium text-ink">Sample data disclosure</h2>
            <p className="text-sm text-ink-secondary leading-relaxed max-w-2xl">
              All initial hospital pins in Bhopal represent approximate neighborhood centers solely to demonstrate map discovery and side-by-side comparison. Contact fields, doctor profiles, and INR price breakdowns are placeholder demonstration records — always verify official details directly with the hospital.
            </p>
          </div>
          <div className="space-y-2.5">
            <p className="text-xs font-medium text-ink-muted">Explore covered Bhopal neighborhoods:</p>
            <div className="flex flex-wrap gap-2">
              {areas.map((area) => (
                <Link
                  key={area}
                  to={`/hospitals?area=${encodeURIComponent(area)}`}
                  className="rounded-full border border-line bg-canvas px-3 py-1.5 text-xs font-medium text-ink-secondary hover:border-brand-700/45 hover:text-brand-700 transition"
                >
                  {area}
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-brand-700 text-white p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-2">
            <p className="text-xs font-medium text-accent">Start navigating</p>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium leading-tight">
              Browse care or save your health planner
            </h2>
            <p className="text-sm text-white/75 leading-relaxed">
              Searching hospitals, doctors, and indicative costs works without signing in. Create a free account to save chats, reports, and reminders.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/register" className="hn-btn-accent px-5 py-2">
              Create free account
            </Link>
            <Link
              to="/hospitals"
              className="inline-flex items-center gap-1.5 rounded-md border border-white/25 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 transition"
            >
              Browse hospitals <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
