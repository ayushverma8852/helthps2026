import React from 'react';
import { AlertTriangle, Info, Loader2, ShieldAlert, X } from 'lucide-react';
import { VERIFICATION_LABELS } from '../utils/format.js';

export function BrandMark({ className = 'h-7 w-7', inverted = false }) {
  return (
    <svg viewBox="0 0 64 60" className={className} fill="none" aria-hidden="true">
      <circle cx="22.8" cy="11.6" r="5.8" fill="#FEC700" />
      <path
        d="M12.6 11.2 C12.4 21.8, 22.8 25.4, 30.4 18.6 C36.2 12.6, 42.4 8.8, 48.2 11.4 C57.2 15.4, 57.6 28.4, 48.2 38.2 L32 53.8 L16.2 39.2 C8.2 31.6, 7.2 21.2, 12.6 11.2"
        stroke={inverted ? '#FFFFFF' : '#02462E'}
        strokeWidth="5.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BrandLogo({ compact = false, inverted = false }) {
  return (
    <span className="inline-flex items-center gap-2 select-none">
      <BrandMark className="h-7 w-7 shrink-0" inverted={inverted} />
      {!compact && (
        <span className={`text-[15px] font-semibold tracking-tight ${inverted ? 'text-white' : 'text-brand-700'}`}>
          AyuSetu
        </span>
      )}
    </span>
  );
}

export function VerificationBadge({ status, subtle = false }) {
  const label = VERIFICATION_LABELS[status] || status || 'Sample Demo';
  if (subtle || status === 'SAMPLE_DEMO' || !status) {
    const dotColor =
      status === 'VERIFIED'
        ? 'bg-brand-700'
        : status === 'OSM_COMMUNITY_DATA'
          ? 'bg-emerald-600'
          : status === 'PENDING_REVIEW'
            ? 'bg-accent'
            : 'bg-amber-500/80';
    return (
      <span className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 text-[11px] font-medium text-ink-muted">
        <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
        {label}
      </span>
    );
  }
  const styles = {
    VERIFIED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    OSM_COMMUNITY_DATA: 'bg-teal-50 text-teal-800 border-teal-200',
    PENDING_REVIEW: 'bg-amber-50 text-amber-800 border-amber-200',
  }[status] || 'bg-subtle text-ink-secondary border-line';

  return (
    <span className={`inline-flex shrink-0 whitespace-nowrap items-center rounded border px-2 py-0.5 text-[11px] font-medium ${styles}`}>
      {label}
    </span>
  );
}

export function InlineNotice({ children, className = '' }) {
  return (
    <p className={`text-xs text-ink-muted leading-relaxed flex items-start gap-1.5 ${className}`} role="note">
      <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-ink-muted" />
      <span>{children}</span>
    </p>
  );
}

export function DisclaimerBanner({ variant = 'info', title, children, className = '' }) {
  const config = {
    info: {
      wrap: 'bg-subtle border-line text-ink-secondary',
      icon: Info,
      iconColor: 'text-brand-600',
    },
    warning: {
      wrap: 'bg-amber-50/80 border-amber-200 text-amber-950',
      icon: AlertTriangle,
      iconColor: 'text-amber-700',
    },
    emergency: {
      wrap: 'bg-rose-50 border-rose-200 text-rose-950',
      icon: ShieldAlert,
      iconColor: 'text-rose-700',
    },
  }[variant] || {
    wrap: 'bg-subtle border-line text-ink-secondary',
    icon: Info,
    iconColor: 'text-ink-muted',
  };

  const Icon = config.icon;
  return (
    <div
      className={`flex items-start gap-3 rounded-md border px-3.5 py-2.5 text-sm ${config.wrap} ${className}`}
      role={variant === 'emergency' ? 'alert' : 'note'}
    >
      <Icon className={`h-4 w-4 shrink-0 mt-0.5 ${config.iconColor}`} />
      <div className="leading-relaxed">
        {title && <p className="font-semibold text-[13px] mb-0.5">{title}</p>}
        <div className="text-[13px]">{children}</div>
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, actions, note }) {
  return (
    <div className="pb-5 border-b border-line flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1">
        <h1 className="font-serif text-3xl font-medium tracking-tight text-ink leading-tight">{title}</h1>
        {subtitle && <p className="text-sm text-ink-secondary max-w-2xl leading-relaxed">{subtitle}</p>}
        {note && <p className="text-xs text-ink-muted pt-0.5 max-w-2xl leading-relaxed">{note}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="hn-card p-5 flex items-start justify-between gap-3">
      <div>
        <p className="text-xs font-medium text-ink-muted">{label}</p>
        <p className="mt-1.5 text-2xl font-semibold tracking-tight text-ink tabular-nums">{value}</p>
        {hint && <p className="mt-1 text-xs text-ink-muted">{hint}</p>}
      </div>
      {Icon && <Icon className="h-4 w-4 shrink-0 text-ink-muted mt-1" />}
    </div>
  );
}

export function LoadingState({ message = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-ink-muted gap-2.5">
      <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
      <span className="text-sm">{message}</span>
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-6 animate-pulse" aria-busy="true" aria-label="Loading page">
      <div className="space-y-2 pb-5 border-b border-line">
        <div className="h-8 w-64 rounded bg-subtle" />
        <div className="h-4 w-96 max-w-full rounded bg-subtle/70" />
      </div>
      <div className="grid gap-4 sm:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="space-y-2 py-2">
            <div className="h-3 w-20 rounded bg-subtle" />
            <div className="h-7 w-12 rounded bg-subtle" />
          </div>
        ))}
      </div>
      <div className="h-32 w-full rounded-2xl bg-subtle/70" />
    </div>
  );
}

export function MapSkeleton() {
  return (
    <div className="h-[420px] lg:h-[520px] rounded-lg border border-line bg-subtle animate-pulse flex flex-col items-center justify-center text-ink-muted gap-2">
      <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
      <span className="text-xs">Loading Bhopal map...</span>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-line-strong bg-surface/60 flex flex-col items-center justify-center px-6 py-12 text-center">
      {Icon && <Icon className="h-6 w-6 text-ink-muted mb-3" />}
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      {description && <p className="mt-1 text-sm text-ink-muted max-w-md">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, subtitle, children, size = 'md' }) {
  if (!open) return null;
  const maxWidth = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' }[size] || 'max-w-xl';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4" onClick={onClose}>
      <div
        className={`w-full ${maxWidth} max-h-[90vh] flex flex-col rounded-2xl bg-surface shadow-pop border border-line/80 fade-in`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start justify-between border-b border-line px-6 py-4">
          <div>
            <h2 className="font-serif text-xl font-medium text-ink">{title}</h2>
            {subtitle && <p className="text-xs text-ink-muted mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1.5 text-ink-muted hover:bg-subtle hover:text-ink transition"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

export function SimpleBarChart({ data, valueFormatter = (v) => v, color = 'bg-brand-700' }) {
  const max = Math.max(...data.map((d) => Number(d.value) || 0), 1);
  return (
    <div className="space-y-3.5">
      {data.map((item) => {
        const pct = Math.max(((Number(item.value) || 0) / max) * 100, item.value > 0 ? 4 : 0);
        return (
          <div key={item.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-ink-secondary truncate pr-2">{item.label}</span>
              <span className="text-ink font-medium tabular-nums shrink-0">{valueFormatter(item.value)}</span>
            </div>
            <div className="h-2 w-full rounded-sm bg-subtle overflow-hidden">
              <div className={`h-full rounded-sm transition-all duration-300 ${item.color || color}`} style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
