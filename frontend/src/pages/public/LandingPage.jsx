import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Calculator, ChevronDown, FileText, MapPin, MessageSquare, Search } from 'lucide-react';
import api from '../../api/client.js';
import heroCarePhoto from '../../assets/hero-care.jpg';

const heroQuickActions = [
  { label: 'Find a hospital', hint: 'Map & 24×7 ER', to: '/hospitals' },
  { label: 'Check treatment costs', hint: 'Indicative INR', to: '/cost-estimator' },
  { label: 'Ask in English or Hindi', hint: 'Health guidance', to: '/assistant' },
  { label: 'Summarize a lab report', hint: 'PDF or photo', to: '/reports' },
];

const commonNeeds = [
  { label: 'General checkup', to: '/hospitals?specialty=General%20Medicine' },
  { label: 'Heart care', to: '/hospitals?specialty=Cardiology' },
  { label: 'Bones & joints', to: '/hospitals?specialty=Orthopedics' },
  { label: 'Child care', to: '/hospitals?specialty=Pediatrics' },
  { label: 'Maternity', to: '/hospitals?specialty=Gynecology' },
  { label: '24×7 Emergency', to: '/hospitals?emergencyOnly=true', urgent: true },
];

const coreTools = [
  {
    icon: MapPin,
    title: 'Hospitals & map',
    desc: 'Search Bhopal hospitals, clinics, and diagnostic centers by specialty, neighborhood, or 24×7 emergency availability.',
    to: '/hospitals',
    cta: 'Browse hospitals',
  },
  {
    icon: Calculator,
    title: 'Treatment cost estimator',
    desc: 'Review indicative INR cost ranges and itemized expenses across government, trust, and private hospitals.',
    to: '/cost-estimator',
    cta: 'Estimate costs',
  },
  {
    icon: MessageSquare,
    title: 'Bilingual assistant (EN / HI)',
    desc: 'Ask general health questions in English or Hindi, clarify medical terms, and see which specialist to consult.',
    to: '/assistant',
    cta: 'Open assistant',
  },
  {
    icon: FileText,
    title: 'Lab report summarizer',
    desc: 'Upload PDF or image lab reports to review extracted values with original units and get a plain-language summary.',
    to: '/reports',
    cta: 'Upload a report',
  },
];

const bilingualPreview = {
  EN: {
    label: 'Example question',
    question: 'Which specialist should I consult for recurring knee pain?',
    replyHeading: 'Suggested specialist: Orthopedics',
    replyBody:
      'An orthopedic doctor evaluates joint, bone, and ligament concerns. Bring any recent X-rays or notes. This is general guidance — not a diagnosis.',
    note: 'Emergency warning signs? Call 108 or 112 immediately.',
  },
  HI: {
    label: 'उदाहरण प्रश्न',
    question: 'लगातार घुटने के दर्द के लिए किस डॉक्टर से मिलना चाहिए?',
    replyHeading: 'सुझावित विशेषज्ञ: हड्डी रोग विशेषज्ञ (Orthopedics)',
    replyBody:
      'हड्डी रोग विशेषज्ञ जोड़ों और घुटनों से जुड़ी समस्याओं की जांच करते हैं। पुरानी जांच रिपोर्ट साथ रखें। यह केवल सामान्य जानकारी है — निदान नहीं।',
    note: 'आपातकालीन लक्षण होने पर तुरंत 108 या 112 पर कॉल करें।',
  },
};

const costIllustrationRows = [
  { label: 'Government', width: 'w-[28%]', color: 'bg-brand-500', note: 'Lowest out-of-pocket' },
  { label: 'Charitable trust', width: 'w-[54%]', color: 'bg-accent', note: 'Mid indicative range' },
  { label: 'Private hospital', width: 'w-[88%]', color: 'bg-brand-700', note: 'Higher indicative range' },
];

const steps = [
  {
    num: '1',
    title: 'Look up local care',
    desc: 'Filter facilities and doctors in Bhopal by specialty, hospital type, area, and spoken language.',
  },
  {
    num: '2',
    title: 'Check costs and reports',
    desc: 'Compare indicative INR breakdowns side by side and read plain-language summaries of your lab reports.',
  },
  {
    num: '3',
    title: 'Prepare for your visit',
    desc: 'Keep questions, appointments, and reminders together before you speak with a doctor.',
  },
];

const faqs = [
  {
    q: 'Are the hospital listings and cost ranges official quotes?',
    a: 'No. Initial Bhopal listings are demonstration records and all cost ranges are indicative INR estimates. Always ask your hospital for an official written quotation.',
  },
  {
    q: 'Does the assistant diagnose illnesses or prescribe medicines?',
    a: 'No. It provides general health education in English and Hindi, explains medical terminology, suggests relevant specialties, and reminds you to call 108 or 112 for emergencies.',
  },
  {
    q: 'How are uploaded medical reports handled?',
    a: 'Files are validated by file signature, stored privately outside public web directories, automatically removed after the retention window, and permanently deletable from your account at any time.',
  },
  {
    q: 'Do I need an account to browse?',
    a: 'No. You can search hospitals, doctors, cost estimates, and comparisons without signing in. A free account lets you save assistant chats, planner entries, and uploaded reports.',
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [openFaq, setOpenFaq] = useState(0);
  const [previewLang, setPreviewLang] = useState('HI');
  const [stats, setStats] = useState({ hospitals: null, doctors: null, treatments: null, error: false });

  useEffect(() => {
    let active = true;
    const loadStats = () => {
      Promise.all([
        api.get('/hospitals'),
        api.get('/doctors'),
        api.get('/costs/treatments'),
      ])
        .then(([hRes, dRes, tRes]) => {
          if (!active) return;
          setStats({
            hospitals: Array.isArray(hRes.data) ? hRes.data.length : null,
            doctors: Array.isArray(dRes.data) ? dRes.data.length : null,
            treatments: Array.isArray(tRes.data) ? tRes.data.length : null,
            error: false,
          });
        })
        .catch(() => {
          if (!active) return;
          setStats((prev) => ({ ...prev, error: true }));
        });
    };

    loadStats();
    window.addEventListener('hn:connection-restored', loadStats);
    return () => {
      active = false;
      window.removeEventListener('hn:connection-restored', loadStats);
    };
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/hospitals?q=${encodeURIComponent(q)}` : '/hospitals');
  };

  const sample = bilingualPreview[previewLang];

  return (
    <div className="fade-in">
      {/* Hero — full-width balanced 12-column split filling the initial viewport */}
      <section className="relative z-[1] bg-brand-700 text-white min-h-[calc(100vh-6rem)] flex flex-col justify-center pb-14">
        <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-12 py-10 sm:py-12">
          <div className="grid gap-8 lg:grid-cols-12 xl:gap-10 items-center">
            {/* Left column: Headline, search, hairline quick actions */}
            <div className="lg:col-span-5 relative z-10">
              <p className="text-xs font-medium text-accent mb-4">
                Bhopal, Madhya Pradesh · Sample directory data
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl xl:text-[54px] font-medium tracking-tight text-white leading-[1.1]">
                Clearer healthcare decisions, before you visit.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-white/80 max-w-xl leading-relaxed">
                Find hospitals and doctors in Bhopal, check indicative treatment costs, ask health questions in English or Hindi, and summarize lab reports privately.
              </p>

              <form onSubmit={handleSearch} className="mt-8 max-w-xl flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search hospital, specialty, or neighborhood"
                    className="w-full rounded-md border border-white/20 bg-surface pl-10 pr-3 py-2.5 text-sm text-ink placeholder-ink-muted focus:outline-none focus:ring-2 focus:ring-accent"
                    aria-label="Search hospitals in Bhopal"
                  />
                </div>
                <button type="submit" className="hn-btn-accent py-2.5 px-6 shrink-0">
                  Search
                </button>
              </form>

              {/* Neat hairline quick-action list */}
              <div className="mt-9 border-t border-white/15 grid sm:grid-cols-2 sm:gap-x-8">
                {heroQuickActions.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="group flex items-center justify-between gap-3 py-3 border-b border-white/15 hover:border-accent transition"
                  >
                    <div>
                      <p className="text-sm font-medium text-white group-hover:text-accent transition">
                        {item.label}
                      </p>
                      <p className="text-xs text-white/60">{item.hint}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-white/50 group-hover:text-accent group-hover:translate-x-0.5 transition" />
                  </Link>
                ))}
              </div>

              {!stats.error && stats.hospitals !== null && (
                <p className="mt-5 text-xs text-white/70 tabular-nums">
                  Currently indexed: <strong className="font-medium text-white">{stats.hospitals}</strong> hospitals ·{' '}
                  <strong className="font-medium text-white">{stats.doctors}</strong> doctors ·{' '}
                  <strong className="font-medium text-white">{stats.treatments}</strong> treatment estimates
                </p>
              )}
            </div>

            {/* Right column: Expanded editorial healthcare photograph dissolving into hero */}
            <figure className="lg:col-span-7 lg:-mr-6 xl:-mr-10 space-y-2">
              <div className="overflow-hidden bg-brand-700">
                <img
                  src={heroCarePhoto}
                  alt="Doctor having a calm, reassuring consultation with a patient in a sunlit clinic"
                  className="hn-hero-photo-fade w-full aspect-[4/3] max-h-[600px] object-cover object-center block"
                />
              </div>
              <figcaption className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1 pr-6 xl:pr-10 text-[11px] text-white/55">
                <span>Guidance in English &amp; Hindi</span>
                <span>·</span>
                <span>No ads · No fake ratings · Private reports</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* Core Tools + Browse by Common Need */}
      <section className="relative z-[2] -mt-6 rounded-t-[2rem] bg-canvas pt-16 pb-24 sm:pt-20 sm:pb-28">
        <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-10">
            <h2 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-ink">
              What you can do
            </h2>
            <p className="text-sm text-ink-secondary max-w-md">
              Four core tools to help you find care, understand costs, and prepare before your visit.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {coreTools.map((tool) => {
              const Icon = tool.icon;
              return (
                <Link
                  key={tool.title}
                  to={tool.to}
                  className="group flex flex-col justify-between rounded-2xl border border-line/75 bg-surface p-6 sm:p-7 shadow-[0_2px_10px_-4px_rgba(2,70,46,0.06)] transition-all duration-200 ease-out hover:-translate-y-1.5 hover:scale-[1.025] hover:border-brand-700/30 hover:shadow-[0_16px_32px_-12px_rgba(2,70,46,0.16)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:-translate-y-1.5 focus-visible:scale-[1.025] active:scale-[0.99] active:-translate-y-0.5 motion-reduce:transform-none motion-reduce:transition-none"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Icon className="h-5 w-5 text-brand-700" strokeWidth={1.75} />
                      <span className="h-1.5 w-1.5 rounded-full bg-accent opacity-0 group-hover:opacity-100 transition" />
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-base font-semibold text-ink group-hover:text-brand-700 transition">
                        {tool.title}
                      </h3>
                      <p className="text-sm text-ink-secondary leading-relaxed">
                        {tool.desc}
                      </p>
                    </div>
                  </div>
                  <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-medium text-brand-700">
                    {tool.cta}
                    <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                  </span>
                </Link>
              );
            })}
          </div>

          {/* Browse by common need strip */}
          <div className="mt-12 flex flex-wrap items-center gap-x-3 gap-y-2.5">
            <span className="text-xs font-medium text-ink-muted mr-2">Browse by common need:</span>
            {commonNeeds.map((need) => (
              <Link
                key={need.label}
                to={need.to}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  need.urgent
                    ? 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                    : 'border border-line bg-surface text-ink-secondary hover:border-brand-700/45 hover:text-brand-700'
                }`}
              >
                {need.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Real-output visual showcase: Cost comparison + Interactive EN/हिन्दी preview */}
      <section className="relative z-[3] -mt-6 rounded-t-[2rem] bg-surface pt-16 pb-24 sm:pt-20 sm:pb-28">
        <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-12 space-y-12">
          <div className="max-w-xl space-y-2">
            <h2 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-ink">
              Built to be understood quickly
            </h2>
            <p className="text-sm text-ink-secondary leading-relaxed">
              See indicative cost differences at a glance and ask everyday questions in the language you are most comfortable with.
            </p>
          </div>

          <div className="grid gap-8 lg:grid-cols-12 items-stretch">
            {/* Indicative Cost Comparison Preview */}
            <div className="lg:col-span-6 rounded-2xl border border-line/75 bg-canvas/70 p-6 sm:p-8 shadow-[0_2px_10px_-4px_rgba(2,70,46,0.06)] transition-all duration-200 ease-out hover:-translate-y-1 hover:border-brand-700/25 hover:shadow-[0_14px_28px_-12px_rgba(2,70,46,0.12)] motion-reduce:transform-none flex flex-col justify-between gap-6">
              <div className="space-y-1">
                <p className="text-[11px] font-medium text-ink-muted">Illustrative comparison · Not a hospital quote</p>
                <h3 className="text-lg font-semibold text-ink">How costs differ by hospital type</h3>
                <p className="text-sm text-ink-secondary">
                  Compare government, charitable trust, and private hospital ranges across consultation, tests, room, and procedure charges.
                </p>
              </div>

              <div className="space-y-4">
                {costIllustrationRows.map((row) => (
                  <div key={row.label} className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="font-medium text-ink">{row.label}</span>
                      <span className="text-ink-muted">{row.note}</span>
                    </div>
                    <div className="h-2.5 w-full rounded-sm bg-subtle overflow-hidden">
                      <div className={`h-full rounded-sm ${row.color} ${row.width}`} />
                    </div>
                  </div>
                ))}
              </div>

              <Link
                to="/cost-estimator"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:text-brand-900 transition w-fit"
              >
                Open cost estimator <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {/* Interactive EN / हिन्दी Assistant Preview */}
            <div className="lg:col-span-6 rounded-2xl border border-line/75 bg-canvas/70 p-6 sm:p-8 shadow-[0_2px_10px_-4px_rgba(2,70,46,0.06)] transition-all duration-200 ease-out hover:-translate-y-1 hover:border-brand-700/25 hover:shadow-[0_14px_28px_-12px_rgba(2,70,46,0.12)] motion-reduce:transform-none flex flex-col justify-between gap-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-[11px] font-medium text-ink-muted">{sample.label}</p>
                  <h3 className="text-lg font-semibold text-ink">English &amp; हिन्दी support</h3>
                </div>
                <div className="inline-flex rounded-md border border-line bg-surface p-0.5 shrink-0" role="group" aria-label="Preview language">
                  {[
                    ['EN', 'English'],
                    ['HI', 'हिन्दी'],
                  ].map(([code, label]) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setPreviewLang(code)}
                      className={`rounded px-3 py-1 text-xs font-medium transition ${
                        previewLang === code
                          ? 'bg-brand-700 text-white'
                          : 'text-ink-secondary hover:text-ink'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <div className="ml-auto max-w-[90%] rounded-lg bg-brand-700 px-4 py-3 text-sm text-white leading-relaxed">
                  {sample.question}
                </div>
                <div className="max-w-[95%] rounded-lg border border-line bg-surface px-4 py-3.5 space-y-1.5">
                  <p className="text-xs font-semibold text-brand-700">{sample.replyHeading}</p>
                  <p className="text-sm text-ink-secondary leading-relaxed">{sample.replyBody}</p>
                  <p className="text-[11px] text-rose-700 pt-1">{sample.note}</p>
                </div>
              </div>

              <Link
                to="/assistant"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:text-brand-900 transition w-fit"
              >
                Ask a health question <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* How it works — warm paper band */}
      <section className="relative z-[4] -mt-6 rounded-t-[2rem] bg-canvas pt-16 pb-24 sm:pt-20 sm:pb-28">
        <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <h2 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-ink">
            How it works
          </h2>
          <div className="mt-10 grid gap-10 md:grid-cols-3">
            {steps.map((step) => (
              <div key={step.num} className="space-y-2.5">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-sm bg-accent text-brand-700 text-xs font-bold tabular-nums">
                  {step.num}
                </span>
                <h3 className="text-base font-semibold text-ink pt-1">{step.title}</h3>
                <p className="text-sm text-ink-secondary leading-relaxed max-w-sm">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQs — clean white surface band */}
      <section className="relative z-[5] -mt-6 rounded-t-[2rem] bg-surface pt-16 pb-24 sm:pt-20 sm:pb-28">
        <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4 space-y-2">
              <h2 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-ink">
                Common questions
              </h2>
              <p className="text-sm text-ink-secondary leading-relaxed max-w-xs">
                Plain answers on data sources, medical limits, and report privacy.
              </p>
            </div>
            <div className="lg:col-span-8 divide-y divide-line">
              {faqs.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      aria-expanded={isOpen}
                      className="w-full flex items-center justify-between gap-4 py-4 text-left text-sm font-medium text-ink hover:text-brand-700 transition"
                    >
                      <span>{item.q}</span>
                      <ChevronDown className={`h-4 w-4 shrink-0 text-ink-muted transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {isOpen && (
                      <p className="pb-4 text-sm text-ink-secondary leading-relaxed pr-6 max-w-2xl">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Closing CTA anchor — deep forest green matching the hero */}
      <section className="relative z-[6] -mt-6 rounded-t-[2rem] bg-brand-700 text-white pt-16 pb-16 sm:pt-20 sm:pb-20">
        <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
            <div className="space-y-1.5 max-w-xl">
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-white leading-tight">
                Save your visits and report summaries
              </h2>
              <p className="text-sm sm:text-base text-white/75">
                Create a free account to keep your Hindi &amp; English chats, reminders, and lab reports organized privately.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link to="/register" className="hn-btn-accent px-6 py-2.5">
                Create free account
              </Link>
              <Link
                to="/about"
                className="inline-flex items-center justify-center rounded-md border border-white/30 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-600 transition"
              >
                About &amp; safety
              </Link>
            </div>
          </div>
          <p className="mt-8 pt-6 border-t border-white/15 text-xs text-white/65">
            Educational guidance only — never diagnoses, prescriptions, or guaranteed quotes. For emergencies in India, call <strong className="font-semibold text-accent">108</strong> or <strong className="font-semibold text-accent">112</strong>.
          </p>
        </div>
      </section>
    </div>
  );
}
