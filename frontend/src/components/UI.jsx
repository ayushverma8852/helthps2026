import React, { useId } from 'react';
import { AlertTriangle, CheckCircle2, Info, Loader2, ShieldAlert, X } from 'lucide-react';
import { VERIFICATION_LABELS } from '../utils/format.js';

export function BrandMark({ className = 'h-9 w-9' }) {
  const uid = useId().replace(/:/g, '');
  const mainGrad = `hn-logo-main-${uid}`;
  const headGrad = `hn-logo-head-${uid}`;
  const foldGrad = `hn-logo-fold-${uid}`;
  return (
    <svg viewBox="0 0 64 60" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={mainGrad} x1="8" y1="22" x2="56" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#58ad45" />
          <stop offset="48%" stopColor="#43b581" />
          <stop offset="100%" stopColor="#149fb0" />
        </linearGradient>
        <linearGradient id={headGrad} x1="17" y1="8" x2="29" y2="18" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#72bf44" />
          <stop offset="100%" stopColor="#1aa6b7" />
        </linearGradient>
        <linearGradient id={foldGrad} x1="10" y1="12" x2="14" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7ac143" />
          <stop offset="100%" stopColor="#3b8d36" />
        </linearGradient>
      </defs>
      {/* Caring head accent inside heart cradle */}
      <circle cx="22.8" cy="11.6" r="6.1" fill={`url(#${headGrad})`} />
      {/* Subtle folded ribbon crescent on left shoulder */}
      <path
        d="M12.6 10.6 C8.4 16.4, 8.2 23.6, 11.4 30.2 C10.4 22.8, 12.6 18.6, 15.6 15.2 Z"
        fill={`url(#${foldGrad})`}
      />
      {/* Flowing green-to-teal heart ribbon */}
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
    <div className="inline-flex items-center gap-2 select-none">
      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${dark ? 'bg-white/95 p-0.5 shadow-sm' : 'bg-transparent'}`}>
        <BrandMark className="h-8 w-8" />
      </div>
      {!compact && (
        <div className="leading-tight">
          <span className={`block text-[15px] font-bold tracking-tight ${dark ? 'text-white' : 'text-slate-900'}`}>
            HealthNavigator<span className={dark ? 'text-[#5cc9b6]' : 'text-brand-600'}>.ai</span>
          </span>
          <span className={`block text-[10px] font-medium ${dark ? 'text-slate-300' : 'text-slate-500'}`}>Bhopal Healthcare Guide</span>
        </div>
      )}
    </div>
  );
}

export function VerificationBadge({ status }) {
  const label = VERIFICATION_LABELS[status] || status || 'Sample Demo';
  const styles = {
    VERIFIED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    PENDING_REVIEW: 'bg-amber-50 text-amber-800 border-amber-200',
    SAMPLE_DEMO: 'bg-sky-50 text-sky-700 border-sky-200',
  }[status] || 'bg-sky-50 text-sky-700 border-sky-200';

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
      wrap: 'bg-brand-50/70 border-brand-200/80 text-brand-900',
      icon: Info,
      iconColor: 'text-brand-600',
    },
    warning: {
      wrap: 'bg-amber-50 border-amber-200 text-amber-950',
      icon: AlertTriangle,
      iconColor: 'text-amber-600',
    },
    emergency: {
      wrap: 'bg-rose-50 border-rose-300 text-rose-950',
      icon: ShieldAlert,
      iconColor: 'text-rose-600',
    },
  }[variant] || {
    wrap: 'bg-slate-50 border-slate-200 text-slate-800',
    icon: Info,
    iconColor: 'text-slate-600',
  };

  const Icon = config.icon;
  return (
    <div className={`flex items-start gap-3 rounded-xl border p-3.5 text-sm ${config.wrap} ${className}`} role={variant === 'emergency' ? 'alert' : 'note'}>
      <Icon className={`h-5 w-5 shrink-0 mt-0.5 ${config.iconColor}`} />
      <div className="leading-relaxed">
        {title && <p className="font-semibold mb-0.5">{title}</p>}
        <div className="text-[13px] opacity-95">{children}</div>
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-600 max-w-2xl">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, hint, accent = 'brand' }) {
  const accentMap = {
    brand: 'bg-brand-50 text-brand-700',
    blue: 'bg-clinical-50 text-clinical-600',
    emerald: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700',
    slate: 'bg-slate-100 text-slate-700',
  };
  return (
    <div className="hn-card p-5 flex items-start justify-between gap-3">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
        <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">{value}</p>
        {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      </div>
      {Icon && (
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${accentMap[accent] || accentMap.brand}`}>
          <Icon className="h-5 w-5" />
        </div>
      )}
    </div>
  );
}

export function LoadingState({ message = 'Loading data...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 text-slate-500 gap-2.5">
      <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
      <span className="text-sm font-medium">{message}</span>
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6 animate-pulse" aria-busy="true" aria-label="Loading page">
      <div className="space-y-2">
        <div className="h-7 w-64 rounded-lg bg-slate-200" />
        <div className="h-4 w-96 max-w-full rounded-md bg-slate-100" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="hn-card p-5 space-y-3">
            <div className="h-3 w-24 rounded bg-slate-200" />
            <div className="h-7 w-16 rounded bg-slate-200" />
            <div className="h-3 w-28 rounded bg-slate-100" />
          </div>
        ))}
      </div>
      <div className="hn-card p-6 space-y-3">
        <div className="h-4 w-48 rounded bg-slate-200" />
        <div className="h-24 w-full rounded-xl bg-slate-100" />
      </div>
    </div>
  );
}

export function MapSkeleton() {
  return (
    <div className="h-[420px] lg:h-[520px] rounded-2xl border border-slate-200 bg-slate-100 animate-pulse flex flex-col items-center justify-center text-slate-400 gap-2">
      <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
      <span className="text-xs font-medium">Loading interactive Bhopal map...</span>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="hn-card flex flex-col items-center justify-center px-6 py-12 text-center">
      {Icon && (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      {description && <p className="mt-1 text-sm text-slate-500 max-w-md">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, subtitle, children, size = 'md' }) {
  if (!open) return null;
  const maxWidth = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' }[size] || 'max-w-xl';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]" onClick={onClose}>
      <div
        className={`w-full ${maxWidth} max-h-[90vh] flex flex-col rounded-2xl bg-white shadow-2xl border border-slate-200 fade-in`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{title}</h2>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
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

export function SimpleBarChart({ data, valueFormatter = (v) => v, color = 'bg-brand-600' }) {
  const max = Math.max(...data.map((d) => Number(d.value) || 0), 1);
  return (
    <div className="space-y-3">
      {data.map((item) => {
        const pct = Math.max(((Number(item.value) || 0) / max) * 100, item.value > 0 ? 4 : 0);
        return (
          <div key={item.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="text-slate-700 truncate pr-2">{item.label}</span>
              <span className="text-slate-900 font-semibold shrink-0">{valueFormatter(item.value)}</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div className={`h-full rounded-full transition-all duration-300 ${item.color || color}`} style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
