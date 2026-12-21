import React, { useId } from 'react';
import { AlertTriangle, CheckCircle2, Info, Loader2, ShieldAlert, X } from 'lucide-react';
import { VERIFICATION_LABELS } from '../utils/format.js';
import { EmptyStateIllustration } from './MedicalVisuals.jsx';

export function BrandMark({ className = 'h-9 w-9' }) {
  const uid = useId().replace(/:/g, '');
  const mainGrad = `hn-logo-main-${uid}`;
  const headGrad = `hn-logo-head-${uid}`;
  const foldGrad = `hn-logo-fold-${uid}`;
  return (
    <svg viewBox="0 0 64 60" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={mainGrad} x1="8" y1="22" x2="56" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0D9488" />
          <stop offset="52%" stopColor="#14B8A6" />
          <stop offset="100%" stopColor="#0EA5E9" />
        </linearGradient>
        <linearGradient id={headGrad} x1="17" y1="8" x2="29" y2="18" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22C55E" />
          <stop offset="100%" stopColor="#0D9488" />
        </linearGradient>
        <linearGradient id={foldGrad} x1="10" y1="12" x2="14" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4ADE80" />
          <stop offset="100%" stopColor="#0F766E" />
        </linearGradient>
      </defs>
      <circle cx="22.8" cy="11.6" r="6.1" fill={`url(#${headGrad})`} />
      <path
        d="M12.6 10.6 C8.4 16.4, 8.2 23.6, 11.4 30.2 C10.4 22.8, 12.6 18.6, 15.6 15.2 Z"
        fill={`url(#${foldGrad})`}
      />
      <path
        d="M12.6 11.2 C12.4 21.8, 22.8 25.4, 30.4 18.6 C36.2 12.6, 42.4 8.8, 48.2 11.4 C57.2 15.4, 57.6 28.4, 48.2 38.2 L32 53.8 L16.2 39.2 C8.2 31.6, 7.2 21.2, 12.6 11.2"
        stroke={`url(#${mainGrad})`}
        strokeWidth="5.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BrandLogo({ compact = false, dark = false }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${dark ? 'bg-white p-0.5 shadow-sm' : 'bg-[#F0FDFA] border border-[#CCFBF1] p-0.5'}`}>
        <BrandMark className="h-7 w-7" />
      </div>
      {!compact && (
        <div className="leading-tight">
          <span className={`block text-[15px] font-bold tracking-tight ${dark ? 'text-white' : 'text-[#0B2336]'}`}>
            HealthNavigator <span className={dark ? 'text-[#5EEAD4]' : 'text-[#0D9488]'}>AI</span>
          </span>
          <span className={`block text-[10px] font-medium ${dark ? 'text-slate-300' : 'text-[#64748B]'}`}>
            Healthcare Navigation
          </span>
        </div>
      )}
    </div>
  );
}

export function VerificationBadge({ status }) {
  const label = VERIFICATION_LABELS[status] || status || 'Sample Demo';
  const styles = {
    VERIFIED: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]',
    PENDING_REVIEW: 'bg-amber-50 text-amber-800 border-amber-200',
    SAMPLE_DEMO: 'bg-slate-50 text-[#475569] border-[#E2E8F0]',
  }[status] || 'bg-slate-50 text-[#475569] border-[#E2E8F0]';

  return (
    <span className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${styles}`}>
      {status === 'VERIFIED' ? <CheckCircle2 className="h-3 w-3" /> : <Info className="h-3 w-3" />}
      {label}
    </span>
  );
}

export function DisclaimerBanner({ variant = 'info', title, children, className = '' }) {
  const config = {
    info: {
      wrap: 'bg-[#F0FDFA] border-[#CCFBF1] text-[#115E59]',
      icon: Info,
      iconColor: 'text-[#0D9488]',
    },
    warning: {
      wrap: 'bg-amber-50/90 border-amber-200/90 text-amber-950',
      icon: AlertTriangle,
      iconColor: 'text-amber-600',
    },
    emergency: {
      wrap: 'bg-[#FEF2F2] border-red-200 text-red-950',
      icon: ShieldAlert,
      iconColor: 'text-[#DC2626]',
    },
  }[variant] || {
    wrap: 'bg-white border-[#E2E8F0] text-[#334155]',
    icon: Info,
    iconColor: 'text-[#64748B]',
  };

  const Icon = config.icon;
  return (
    <div className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${config.wrap} ${className}`} role={variant === 'emergency' ? 'alert' : 'note'}>
      <Icon className={`h-4 w-4 shrink-0 mt-0.5 ${config.iconColor}`} />
      <div className="leading-relaxed">
        {title && <p className="font-semibold text-[13px] mb-0.5">{title}</p>}
        <div className="text-[12.5px] opacity-95">{children}</div>
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, eyebrow, actions }) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1">
        {eyebrow && <p className="hn-eyebrow">{eyebrow}</p>}
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">{title}</h1>
        {subtitle && <p className="text-sm text-[#64748B] max-w-2xl">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, hint, accent = 'brand', className = '' }) {
  const accentMap = {
    brand: {
      box: 'bg-[#F0FDFA] text-[#0D9488] border border-[#CCFBF1]',
      bar: 'bg-[#0D9488]',
    },
    blue: {
      box: 'bg-[#F0F9FF] text-[#0369A1] border border-[#E0F2FE]',
      bar: 'bg-[#0369A1]',
    },
    emerald: {
      box: 'bg-[#ECFDF5] text-[#047857] border border-[#D1FAE5]',
      bar: 'bg-[#059669]',
    },
    amber: {
      box: 'bg-amber-50 text-amber-700 border border-amber-200/70',
      bar: 'bg-amber-500',
    },
    slate: {
      box: 'bg-slate-100 text-[#475569] border border-[#E2E8F0]',
      bar: 'bg-[#0B2336]',
    },
    red: {
      box: 'bg-[#FEF2F2] text-[#DC2626] border border-red-200/70',
      bar: 'bg-[#DC2626]',
    },
  };
  const chosen = accentMap[accent] || accentMap.brand;
  return (
    <div className={`hn-card-hover group relative overflow-hidden p-5 flex items-start justify-between gap-3 ${className}`}>
      <span className={`absolute inset-x-0 top-0 h-[2px] opacity-0 group-hover:opacity-100 transition-opacity duration-200 ${chosen.bar}`} aria-hidden="true" />
      <div className="min-w-0">
        <p className="text-xs font-medium text-[#64748B]">{label}</p>
        <p className="mt-2 text-2xl sm:text-[28px] font-bold tracking-tight text-[#0B2336] tabular-nums leading-none">{value}</p>
        {hint && <p className="mt-2 text-xs text-[#64748B]">{hint}</p>}
      </div>
      {Icon && (
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${chosen.box}`}>
          <Icon className="h-[18px] w-[18px]" />
        </div>
      )}
    </div>
  );
}

export function LoadingState({ message = 'Loading data...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 text-[#64748B] gap-2.5">
      <Loader2 className="h-6 w-6 animate-spin text-[#0D9488]" />
      <span className="text-sm font-medium">{message}</span>
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="w-full space-y-6" aria-busy="true" aria-label="Loading page">
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8 flex items-center justify-between gap-6">
        <div className="space-y-3 flex-1 max-w-xl">
          <div className="h-5 w-44 rounded-full hn-shimmer" />
          <div className="h-8 w-72 max-w-full rounded-lg hn-shimmer" />
          <div className="h-4 w-96 max-w-full rounded-md hn-shimmer" />
          <div className="flex gap-3 pt-1">
            <div className="h-10 w-36 rounded-xl hn-shimmer" />
            <div className="h-10 w-40 rounded-xl hn-shimmer" />
          </div>
        </div>
        <div className="hidden lg:block h-36 w-64 rounded-2xl hn-shimmer shrink-0" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="hn-card p-5 flex items-start justify-between">
            <div className="space-y-2.5 flex-1">
              <div className="h-3 w-28 rounded hn-shimmer" />
              <div className="h-7 w-14 rounded-md hn-shimmer" />
              <div className="h-3 w-32 rounded hn-shimmer" />
            </div>
            <div className="h-10 w-10 rounded-xl hn-shimmer shrink-0" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="hn-card p-6 space-y-4">
            <div className="flex justify-between">
              <div className="h-11 w-11 rounded-xl hn-shimmer" />
              <div className="h-5 w-20 rounded-full hn-shimmer" />
            </div>
            <div className="h-5 w-44 rounded hn-shimmer" />
            <div className="h-3 w-full rounded hn-shimmer" />
            <div className="h-10 w-full rounded-xl hn-shimmer" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function MapSkeleton() {
  return (
    <div className="h-[420px] lg:h-[560px] rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] relative overflow-hidden flex flex-col items-center justify-center text-[#64748B] gap-2.5">
      <div className="absolute inset-0 hn-grid-pattern opacity-60" aria-hidden="true" />
      <div className="relative flex flex-col items-center gap-2 rounded-2xl bg-white/90 border border-[#E2E8F0] px-5 py-4 shadow-sm">
        <Loader2 className="h-6 w-6 animate-spin text-[#0D9488]" />
        <span className="text-xs font-semibold text-[#334155]">Loading interactive Bhopal map...</span>
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, illustration, title, description, action }) {
  return (
    <div className="hn-card flex flex-col items-center justify-center px-6 py-12 text-center bg-gradient-to-b from-white to-[#F8FAFC]/70">
      {illustration ? (
        <EmptyStateIllustration variant={illustration} />
      ) : Icon ? (
        <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F0FDFA] border border-[#CCFBF1] text-[#0D9488] shadow-sm">
          <Icon className="h-6 w-6" />
        </div>
      ) : null}
      <h3 className="text-base font-bold text-[#0B2336]">{title}</h3>
      {description && <p className="mt-1.5 text-sm text-[#64748B] max-w-md leading-relaxed">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, subtitle, children, size = 'md' }) {
  if (!open) return null;
  const maxWidth = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' }[size] || 'max-w-xl';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B2336]/50 p-4 backdrop-blur-[3px]" onClick={onClose}>
      <div
        className={`w-full ${maxWidth} max-h-[90vh] flex flex-col rounded-2xl bg-white border border-[#E2E8F0] hn-modal-in`}
        style={{ boxShadow: '0 24px 60px -15px rgba(11, 35, 54, 0.3)' }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start justify-between border-b border-[#E2E8F0] px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-[#0B2336]">{title}</h2>
            {subtitle && <p className="text-xs text-[#64748B] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A] transition"
            aria-label="Close dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

export function SimpleBarChart({ data, valueFormatter = (v) => v, color = 'bg-[#0D9488]' }) {
  const max = Math.max(...data.map((d) => Number(d.value) || 0), 1);
  return (
    <div className="space-y-3.5">
      {data.map((item) => {
        const pct = Math.max(((Number(item.value) || 0) / max) * 100, item.value > 0 ? 5 : 0);
        return (
          <div key={item.label} className="space-y-1.5 group">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="text-[#334155] truncate pr-2 group-hover:text-[#0B2336] transition-colors">{item.label}</span>
              <span className="text-[#0B2336] font-bold tabular-nums shrink-0">{valueFormatter(item.value)}</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-100 border border-[#E2E8F0]/70 overflow-hidden">
              <div className={`h-full rounded-full transition-all duration-500 ease-out ${item.color || color}`} style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
