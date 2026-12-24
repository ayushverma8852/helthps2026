import React from 'react';

const BAR_HEIGHTS = [14, 24, 34, 20, 38, 26, 18, 30, 16];

export default function VoiceWaveform({ mode = 'idle', className = '' }) {
  const isAnimated = mode === 'listening' || mode === 'speaking' || mode === 'processing';
  const colorClass =
    mode === 'listening'
      ? 'bg-rose-600'
      : mode === 'speaking'
        ? 'bg-brand-700'
        : mode === 'processing'
          ? 'bg-accent'
          : 'bg-line-strong';

  const label =
    mode === 'listening'
      ? 'Listening for speech'
      : mode === 'speaking'
        ? 'Speaking response'
        : mode === 'processing'
          ? 'Processing request'
          : 'Voice ready';

  return (
    <div
      className={`inline-flex items-center justify-center gap-1 h-10 ${className}`}
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      {BAR_HEIGHTS.map((maxH, idx) => (
        <span
          key={idx}
          className={`w-1.5 rounded-full transition-all duration-200 ${colorClass} ${
            isAnimated ? 'hn-wave-bar' : 'opacity-50'
          }`}
          style={{
            height: isAnimated ? `${maxH}px` : '8px',
            animationDelay: `${idx * 90}ms`,
            animationDuration: mode === 'processing' ? '1.3s' : '0.85s',
          }}
        />
      ))}
    </div>
  );
}
