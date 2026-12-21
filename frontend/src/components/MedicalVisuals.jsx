import React from 'react';
import {
  Bot,
  Building2,
  Calculator,
  FileText,
  MapPin,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from 'lucide-react';

/**
 * Refined animated clinical AI orb (pure CSS + SVG, respects prefers-reduced-motion).
 */
export function AiOrb({ size = 'md', active = false, className = '' }) {
  const dims = {
    xs: 'h-7 w-7',
    sm: 'h-9 w-9',
    md: 'h-12 w-12',
    lg: 'h-16 w-16',
  }[size] || 'h-12 w-12';

  const iconDims = {
    xs: 'h-3.5 w-3.5',
    sm: 'h-4 w-4',
    md: 'h-5 w-5',
    lg: 'h-7 w-7',
  }[size] || 'h-5 w-5';

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center ${dims} ${active ? 'hn-ai-orb-active' : ''} ${className}`}
      aria-hidden="true"
    >
      <span className="hn-ai-orb-ring" />
      <span className={`hn-ai-orb relative flex h-full w-full items-center justify-center ${active ? 'hn-ai-orb-breathe' : ''}`}>
        <Sparkles className={`${iconDims} text-white drop-shadow-sm`} />
      </span>
    </div>
  );
}

/**
 * Sleek assistant typing indicator pill combining AiOrb and staggered wave dots.
 */
export function TypingIndicator({ label = 'Preparing safe guidance...' }) {
  return (
    <div className="flex items-start gap-3 fade-in" role="status" aria-live="polite">
      <AiOrb size="xs" active className="mt-0.5" />
      <div className="rounded-2xl rounded-tl-sm bg-white border border-[#CCFBF1] px-4 py-3 shadow-sm flex items-center gap-3">
        <div className="flex items-center gap-1" aria-hidden="true">
          <span className="hn-typing-dot h-2 w-2 rounded-full bg-[#0D9488]" style={{ animationDelay: '0ms' }} />
          <span className="hn-typing-dot h-2 w-2 rounded-full bg-[#14B8A6]" style={{ animationDelay: '160ms' }} />
          <span className="hn-typing-dot h-2 w-2 rounded-full bg-[#0EA5E9]" style={{ animationDelay: '320ms' }} />
        </div>
        <span className="text-xs font-medium text-[#475569]">{label}</span>
      </div>
    </div>
  );
}

/**
 * Lightweight layered medical SaaS illustration for the Patient Dashboard hero.
 */
export function HeroCareScene() {
  return (
    <div className="relative hidden lg:flex items-center justify-center shrink-0 w-[290px] h-[176px]" aria-hidden="true">
      {/* Ambient soft glow */}
      <div className="absolute inset-4 rounded-full bg-[#14B8A6]/15 blur-2xl" />

      <svg viewBox="0 0 290 176" className="relative w-full h-full overflow-visible" fill="none">
        {/* Back architectural card */}
        <rect x="26" y="18" width="218" height="132" rx="18" fill="#FFFFFF" stroke="#CCFBF1" strokeWidth="1.4" />
        <rect x="26" y="18" width="218" height="28" rx="18" fill="#F0FDFA" />
        <rect x="26" y="34" width="218" height="12" fill="#F0FDFA" />
        <circle cx="44" cy="32" r="3.5" fill="#99F6E4" />
        <circle cx="56" cy="32" r="3.5" fill="#BAE6FD" />
        <circle cx="68" cy="32" r="3.5" fill="#CBD5E1" />
        <rect x="166" y="28" width="60" height="8" rx="4" fill="#CCFBF1" />

        {/* ECG waveform card */}
        <rect x="42" y="60" width="118" height="44" rx="10" fill="#F8FAFC" stroke="#E2E8F0" />
        <path
          d="M52 84h16l6-12 7 22 7-18 5 8h16l5-6 4 6h30"
          stroke="#0D9488"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="42" y="114" width="54" height="22" rx="7" fill="#ECFDF5" stroke="#A7F3D0" />
        <circle cx="55" cy="125" r="4" fill="#10B981" />
        <rect x="65" y="122" width="22" height="6" rx="3" fill="#047857" fillOpacity="0.35" />

        <rect x="104" y="114" width="56" height="22" rx="7" fill="#F0F9FF" stroke="#BAE6FD" />
        <circle cx="117" cy="125" r="4" fill="#0284C7" />
        <rect x="127" y="122" width="24" height="6" rx="3" fill="#0369A1" fillOpacity="0.32" />

        {/* Right mini bars */}
        <rect x="172" y="60" width="56" height="76" rx="10" fill="#F0FDFA" stroke="#CCFBF1" />
        <rect x="184" y="106" width="8" height="18" rx="3" fill="#5EEAD4" />
        <rect x="197" y="92" width="8" height="32" rx="3" fill="#14B8A6" />
        <rect x="210" y="76" width="8" height="48" rx="3" fill="#0B2336" />
        <rect x="184" y="70" width="22" height="5" rx="2.5" fill="#0F766E" fillOpacity="0.25" />

        {/* Floating safety shield badge */}
        <g className="hn-float-slow">
          <rect x="218" y="4" width="56" height="52" rx="14" fill="#0B2336" stroke="#10314B" strokeWidth="1.5" />
          <path
            d="M246 18l11 4.5v8.8c0 6.5-4.7 11.7-11 13.7-6.3-2-11-7.2-11-13.7v-8.8L246 18z"
            fill="#0D9488"
            fillOpacity="0.25"
            stroke="#5EEAD4"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M241.5 30.8l3.2 3.2 6.2-6.4"
            stroke="#5EEAD4"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {/* Floating bilingual pill */}
        <rect x="6" y="128" width="66" height="28" rx="14" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.2" />
        <circle cx="21" cy="142" r="6" fill="#CCFBF1" />
        <circle cx="21" cy="142" r="2.5" fill="#0D9488" />
        <rect x="32" y="139" width="28" height="6" rx="3" fill="#0B2336" fillOpacity="0.22" />
      </svg>
    </div>
  );
}

/**
 * Interactive-styled product preview window for the Landing Page powered by REAL database stats.
 */
export function LandingProductPreview({ liveStats }) {
  return (
    <div className="relative">
      {/* Subtle aura behind window */}
      <div className="absolute -inset-3 rounded-[28px] bg-gradient-to-br from-[#14B8A6]/18 via-transparent to-[#0EA5E9]/14 blur-2xl pointer-events-none" aria-hidden="true" />

      <div className="relative rounded-2xl bg-white border border-[#E2E8F0] overflow-hidden" style={{ boxShadow: '0 24px 60px -18px rgba(11, 35, 54, 0.22), 0 4px 16px -4px rgba(13, 148, 136, 0.08)' }}>
        {/* Window Chrome */}
        <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-[#0B2336] border-b border-white/10">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#14B8A6]/70" />
          </div>
          <div className="rounded-md bg-white/10 px-2.5 py-0.5 text-[10px] font-medium text-slate-300 tracking-wide truncate">
            healthnavigator.ai / dashboard
          </div>
          <span className="rounded-full bg-[#14B8A6]/20 border border-[#5EEAD4]/30 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#5EEAD4]">
            Live DB
          </span>
        </div>

        {/* Mini App Shell Layout */}
        <div className="grid grid-cols-12 min-h-[300px]">
          {/* Mini Dark Sidebar */}
          <div className="hidden sm:flex col-span-3 flex-col justify-between bg-[#0B2336] p-3 text-slate-300 border-r border-white/10">
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 px-1.5 pb-2 mb-1 border-b border-white/10">
                <span className="h-5 w-5 rounded-md bg-[#0D9488] flex items-center justify-center text-[9px] font-bold text-white">H</span>
                <span className="text-[10px] font-bold text-white truncate">Workspace</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-2 py-1.5 text-[10px] font-semibold text-white">
                <ShieldCheck className="h-3 w-3 shrink-0" />
                <span className="truncate">Overview</span>
              </div>
              {[
                [Bot, 'AI Assistant'],
                [Calculator, 'Estimator'],
                [FileText, 'OCR Reports'],
                [Building2, 'Hospitals'],
              ].map(([Icon, label]) => (
                <div key={label} className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[10px] text-slate-400">
                  <Icon className="h-3 w-3 shrink-0" />
                  <span className="truncate">{label}</span>
                </div>
              ))}
            </div>
            <div className="rounded-lg bg-[#DC2626]/15 border border-[#DC2626]/30 px-2 py-1.5 text-[9px] font-semibold text-red-200 text-center">
              108 / 112
            </div>
          </div>

          {/* Mini Workspace Canvas */}
          <div className="col-span-12 sm:col-span-9 p-4 space-y-3.5 bg-[#F8FAFC]">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#0F766E]">Bhopal Care Directory</p>
                <p className="text-sm font-bold text-[#0B2336]">Live Database Snapshot</p>
              </div>
              <span className="rounded-full bg-white border border-[#E2E8F0] px-2 py-0.5 text-[10px] font-semibold text-[#475569]">
                SAMPLE_DEMO
              </span>
            </div>

            {/* Real Backend Counts */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { icon: Building2, label: 'Hospitals', val: liveStats.hospitals ?? '—', tone: 'text-[#0D9488]' },
                { icon: Stethoscope, label: 'Doctors', val: liveStats.doctors ?? '—', tone: 'text-[#0369A1]' },
                { icon: Calculator, label: 'Treatments', val: liveStats.treatments ?? '—', tone: 'text-[#047857]' },
                { icon: ShieldCheck, label: 'Modules', val: '6', tone: 'text-[#0B2336]' },
              ].map(({ icon: Icon, label, val, tone }) => (
                <div key={label} className="rounded-xl bg-white border border-[#E2E8F0] p-2.5">
                  <Icon className={`h-3.5 w-3.5 ${tone} mb-1`} />
                  <p className="text-base font-bold text-[#0F172A] tabular-nums leading-none">{val}</p>
                  <p className="text-[10px] text-[#64748B] mt-1">{label}</p>
                </div>
              ))}
            </div>

            {/* Preview Snippets (clearly labeled illustrative UI preview) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-white border border-[#E2E8F0] p-3 space-y-2">
                <div className="flex items-center justify-between gap-1">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#0B2336]">
                    <Bot className="h-3 w-3 text-[#0D9488]" /> EN / HI Assistant
                  </span>
                  <span className="text-[9px] font-semibold text-[#64748B]">UI Preview</span>
                </div>
                <div className="rounded-lg bg-[#0B2336] text-white text-[10px] px-2.5 py-1.5 ml-4 leading-snug">
                  Which specialist handles knee stiffness?
                </div>
                <div className="rounded-lg bg-[#F0FDFA] border border-[#CCFBF1] text-[#115E59] text-[10px] px-2.5 py-1.5 mr-3 leading-snug">
                  Suggested specialty: <strong>Orthopedics</strong>. Not a diagnosis.
                </div>
              </div>

              <div className="rounded-xl bg-white border border-[#E2E8F0] p-3 space-y-2">
                <div className="flex items-center justify-between gap-1">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#0B2336]">
                    <FileText className="h-3 w-3 text-[#047857]" /> Cost &amp; OCR Flow
                  </span>
                  <span className="text-[9px] font-semibold text-[#64748B]">Indicative</span>
                </div>
                <div className="space-y-1.5 pt-0.5">
                  <div className="flex items-center gap-2 text-[9px] text-[#475569]">
                    <span className="w-10 shrink-0 font-medium">Govt</span>
                    <div className="h-1.5 flex-1 rounded-full bg-slate-100 overflow-hidden"><div className="h-full w-1/4 rounded-full bg-[#14B8A6]" /></div>
                  </div>
                  <div className="flex items-center gap-2 text-[9px] text-[#475569]">
                    <span className="w-10 shrink-0 font-medium">Trust</span>
                    <div className="h-1.5 flex-1 rounded-full bg-slate-100 overflow-hidden"><div className="h-full w-1/2 rounded-full bg-[#0D9488]" /></div>
                  </div>
                  <div className="flex items-center gap-2 text-[9px] text-[#475569]">
                    <span className="w-10 shrink-0 font-medium">Private</span>
                    <div className="h-1.5 flex-1 rounded-full bg-slate-100 overflow-hidden"><div className="h-full w-5/6 rounded-full bg-[#0369A1]" /></div>
                  </div>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-1 text-[9px] font-mono text-[#334155]">
                  <span>Units preserved</span>
                  <span className="font-bold text-[#0F766E]">10^3/uL</span>
                </div>
              </div>
            </div>

            {/* Live Subsystem Readiness Pills */}
            {liveStats.error ? (
              <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                Live backend statistics are temporarily unavailable.
              </p>
            ) : liveStats.groqConfigured !== null ? (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[10px] font-semibold">
                <div className="flex flex-wrap gap-1.5">
                  <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 ${liveStats.groqConfigured ? 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${liveStats.groqConfigured ? 'bg-emerald-500 hn-live-dot' : 'bg-amber-500'}`} />
                    Groq AI: {liveStats.groqConfigured ? 'Ready' : 'Not configured'}
                  </span>
                  <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 ${liveStats.tesseractAvailable ? 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${liveStats.tesseractAvailable ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                    Tesseract OCR: {liveStats.tesseractAvailable ? 'Ready' : 'PDF mode'}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 text-[#64748B]">
                  <MapPin className="h-3 w-3 text-[#0D9488]" /> Bhopal, MP
                </span>
              </div>
            ) : (
              <div className="h-5 w-44 rounded-full hn-shimmer" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Crisp architectural medical network SVG for Login / Register dark panels.
 */
export function AuthCareIllustration({ adminMode = false }) {
  return (
    <div className="my-2" aria-hidden="true">
      <svg viewBox="0 0 260 112" className="w-full max-w-[260px] h-auto" fill="none">
        <path d="M36 56h188" stroke="rgba(94,234,212,0.22)" strokeWidth="1.5" strokeDasharray="4 4" />
        <path d="M130 16v80" stroke="rgba(94,234,212,0.16)" strokeWidth="1.5" strokeDasharray="4 4" />
        <circle cx="52" cy="56" r="22" fill="rgba(255,255,255,0.06)" stroke="rgba(94,234,212,0.35)" strokeWidth="1.2" />
        <circle cx="208" cy="56" r="22" fill="rgba(255,255,255,0.06)" stroke="rgba(56,189,248,0.38)" strokeWidth="1.2" />

        {/* Left pulse glyph */}
        <path d="M40 56h6l3-8 4 15 3-7h8" stroke="#5EEAD4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

        {/* Center shield / lock node */}
        <rect x="102" y="28" width="56" height="56" rx="16" fill="rgba(13,148,136,0.24)" stroke="#5EEAD4" strokeWidth="1.5" />
        {adminMode ? (
          <>
            <rect x="119" y="54" width="22" height="16" rx="4" stroke="#FFFFFF" strokeWidth="1.8" />
            <path d="M124 54v-5a6 6 0 0 1 12 0v5" stroke="#5EEAD4" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="130" cy="62" r="2" fill="#5EEAD4" />
          </>
        ) : (
          <>
            <path d="M130 40l14 5.5v10.5c0 8-5.8 14.5-14 17-8.2-2.5-14-9-14-17V45.5L130 40z" fill="rgba(255,255,255,0.12)" stroke="#FFFFFF" strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M130 50v12M124 56h12" stroke="#5EEAD4" strokeWidth="2.2" strokeLinecap="round" />
          </>
        )}

        {/* Right document glyph */}
        <rect x="199" y="45" width="18" height="22" rx="3.5" stroke="#BAE6FD" strokeWidth="1.6" />
        <path d="M203 52h10M203 57h10M203 62h6" stroke="#7DD3FC" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </div>
  );
}

/**
 * Polished minimal medical SVG illustrations for empty states.
 */
export function EmptyStateIllustration({ variant = 'default' }) {
  return (
    <div className="mb-4 flex items-center justify-center" aria-hidden="true">
      <svg viewBox="0 0 120 92" className="w-28 h-[86px]" fill="none">
        <ellipse cx="60" cy="80" rx="42" ry="7" fill="#E2E8F0" fillOpacity="0.65" />
        {variant === 'reports' && (
          <>
            <rect x="28" y="14" width="54" height="62" rx="10" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
            <rect x="38" y="26" width="24" height="5" rx="2.5" fill="#99F6E4" />
            <rect x="38" y="37" width="34" height="4" rx="2" fill="#E2E8F0" />
            <rect x="38" y="46" width="28" height="4" rx="2" fill="#E2E8F0" />
            <rect x="38" y="55" width="32" height="4" rx="2" fill="#E2E8F0" />
            <circle cx="80" cy="56" r="16" fill="#0D9488" />
            <path d="M80 49v14M73 56h14" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
          </>
        )}
        {variant === 'planner' && (
          <>
            <rect x="24" y="20" width="72" height="54" rx="11" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
            <rect x="24" y="20" width="72" height="16" rx="11" fill="#F0FDFA" />
            <rect x="24" y="30" width="72" height="6" fill="#F0FDFA" />
            <rect x="39" y="12" width="6" height="14" rx="3" fill="#0D9488" />
            <rect x="75" y="12" width="6" height="14" rx="3" fill="#0D9488" />
            <circle cx="44" cy="50" r="4" fill="#CCFBF1" />
            <circle cx="60" cy="50" r="4" fill="#BAE6FD" />
            <circle cx="76" cy="50" r="4" fill="#E2E8F0" />
            <rect x="39" y="61" width="42" height="4" rx="2" fill="#E2E8F0" />
          </>
        )}
        {variant === 'compare' && (
          <>
            <rect x="18" y="20" width="38" height="52" rx="9" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
            <rect x="64" y="14" width="38" height="58" rx="9" fill="#F0FDFA" stroke="#5EEAD4" strokeWidth="1.5" />
            <rect x="27" y="31" width="20" height="4" rx="2" fill="#CBD5E1" />
            <rect x="27" y="42" width="16" height="4" rx="2" fill="#E2E8F0" />
            <rect x="73" y="27" width="20" height="4" rx="2" fill="#0D9488" />
            <rect x="73" y="38" width="18" height="4" rx="2" fill="#99F6E4" />
            <circle cx="60" cy="48" r="11" fill="#0B2336" />
            <path d="M55.5 48h9M61 44.5l3.5 3.5-3.5 3.5" stroke="#5EEAD4" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}
        {(variant === 'search' || variant === 'default') && (
          <>
            <rect x="26" y="18" width="68" height="52" rx="12" fill="#F0FDFA" stroke="#CCFBF1" strokeWidth="1.5" />
            <circle cx="57" cy="42" r="14" fill="#FFFFFF" stroke="#0D9488" strokeWidth="2.2" />
            <path d="M67 52l9 9" stroke="#0B2336" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M57 36v12M51 42h12" stroke="#14B8A6" strokeWidth="2" strokeLinecap="round" />
          </>
        )}
      </svg>
    </div>
  );
}
