import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bot, Building2, Calculator, FileText, RefreshCw } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCompare } from '../../context/CompareContext.jsx';
import { DisclaimerBanner, LoadingState } from '../../components/UI.jsx';
import { formatDate } from '../../utils/format.js';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function PatientDashboard() {
  const { user } = useAuth();
  const { selectedIds } = useCompare();

  const [summary, setSummary] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = () => {
    setError('');
    setLoading(true);
    Promise.all([
      api.get('/planner/dashboard'),
      api.get('/planner/appointments?status=UPCOMING'),
      api.get('/planner/reminders'),
    ])
      .then(([sRes, aRes, rRes]) => {
        setSummary(sRes.data);
        setAppointments((aRes.data || []).slice(0, 5));
        setReminders((rRes.data || []).filter((r) => !r.completed).slice(0, 5));
      })
      .catch((err) => setError(getApiError(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDashboard();
    const handleRestored = () => loadDashboard();
    window.addEventListener('hn:connection-restored', handleRestored);
    return () => window.removeEventListener('hn:connection-restored', handleRestored);
  }, []);

  if (loading) return <LoadingState message="Loading your overview..." />;

  const firstName = user?.fullName?.split(' ')[0] || 'there';

  const quickActions = [
    { to: '/assistant', label: 'Ask Assistant', icon: Bot },
    { to: '/hospitals', label: 'Find Hospital', icon: Building2 },
    { to: '/cost-estimator', label: 'Estimate Cost', icon: Calculator },
    { to: '/reports', label: 'Upload Report', icon: FileText },
  ];

  const metrics = [
    { label: 'Upcoming visits', value: summary?.upcomingAppointments ?? 0, to: '/planner' },
    { label: 'Active reminders', value: summary?.activeReminders ?? 0, to: '/planner' },
    { label: 'Saved reports', value: summary?.savedReports ?? 0, to: '/reports' },
    { label: 'Saved chats', value: summary?.chatConversations ?? 0, to: '/assistant' },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-10 fade-in">
      {error && (
        <DisclaimerBanner variant="warning" title="Connection issue">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <button type="button" onClick={loadDashboard} className="hn-btn-secondary py-1 px-3 text-xs">
              <RefreshCw className="h-3.5 w-3.5" /> Retry
            </button>
          </div>
        </DisclaimerBanner>
      )}

      {/* Greeting & minimal quick links */}
      <section className="space-y-5">
        <div className="space-y-1">
          <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-ink">
            {getGreeting()}, {firstName}
          </h1>
          <p className="text-sm text-ink-secondary">
            Here is your upcoming care schedule and quick links across Bhopal.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {quickActions.map(({ to, label, icon: Icon }, i) => (
            <Link
              key={to}
              to={to}
              className={`group flex items-center justify-between gap-3 rounded-2xl px-5 py-4 text-sm font-medium transition-all duration-200 ease-out hover:-translate-y-1 hover:scale-[1.02] active:scale-[0.99] motion-reduce:transform-none ${
                i === 0
                  ? 'bg-accent border border-accent text-brand-700 shadow-[0_2px_10px_-4px_rgba(2,70,46,0.14)] hover:bg-accent-hover hover:shadow-[0_14px_26px_-10px_rgba(2,70,46,0.2)]'
                  : 'hn-card-interactive text-ink hover:text-brand-700'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className={`h-4 w-4 ${i === 0 ? 'text-brand-700' : 'text-brand-700/75'}`} />
                {label}
              </span>
              <ArrowRight className="h-4 w-4 opacity-50 group-hover:opacity-100 group-hover:translate-x-0.5 transition" />
            </Link>
          ))}
        </div>
      </section>

      {/* Flat horizontal summary strip */}
      <section
        aria-label="Care summary"
        className="border-y border-line py-5 grid grid-cols-2 sm:grid-cols-4 gap-y-5 sm:gap-y-0 sm:divide-x divide-line"
      >
        {metrics.map((m, i) => (
          <Link
            key={m.label}
            to={m.to}
            className={`group block ${i > 0 ? 'sm:pl-6' : ''} pr-4`}
          >
            <p className="text-3xl font-semibold tracking-tight text-brand-700 tabular-nums group-hover:text-brand-900 transition">
              {m.value}
            </p>
            <p className="text-xs text-ink-muted mt-1">{m.label}</p>
          </Link>
        ))}
      </section>

      {/* Two clean lists: Appointments & Reminders */}
      <section className="grid gap-10 md:grid-cols-2">
        <div>
          <div className="flex items-baseline justify-between pb-3 border-b border-line">
            <h2 className="text-base font-semibold text-ink">Upcoming appointments</h2>
            <Link to="/planner" className="text-xs font-medium text-brand-700 hover:text-brand-900 inline-flex items-center gap-1">
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          {appointments.length === 0 ? (
            <p className="py-6 text-sm text-ink-muted">
              No upcoming appointments yet.{' '}
              <Link to="/planner" className="text-brand-700 underline underline-offset-2">Add one in your planner</Link>.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {appointments.map((a) => (
                <li key={a.id} className="py-3.5 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink truncate">{a.title}</p>
                    <p className="text-xs text-ink-muted mt-0.5 truncate">
                      {a.specialty || 'Consultation'}{a.location ? ` · ${a.location}` : ''}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-ink-secondary tabular-nums pt-0.5">
                    {formatDate(a.appointmentDate)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <div className="flex items-baseline justify-between pb-3 border-b border-line">
            <h2 className="text-base font-semibold text-ink">Active reminders</h2>
            <Link to="/planner" className="text-xs font-medium text-brand-700 hover:text-brand-900 inline-flex items-center gap-1">
              Manage <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          {reminders.length === 0 ? (
            <p className="py-6 text-sm text-ink-muted">
              No active reminders.{' '}
              <Link to="/planner" className="text-brand-700 underline underline-offset-2">Add a checkup reminder</Link>.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {reminders.map((r) => (
                <li key={r.id} className="py-3.5 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink truncate">{r.title}</p>
                    <p className="text-xs text-ink-muted mt-0.5">
                      {r.frequency} · User-entered
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-ink-secondary tabular-nums pt-0.5">
                    {formatDate(r.dueDate)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Secondary links & quiet emergency note */}
      <section className="pt-5 border-t border-line flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-ink-muted">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <Link to="/doctors" className="text-ink-secondary hover:text-brand-700 transition">Doctor directory</Link>
          <Link to="/compare" className="text-ink-secondary hover:text-brand-700 transition">
            Compare hospitals{selectedIds.length > 0 ? ` (${selectedIds.length})` : ''}
          </Link>
          <Link to="/profile" className="text-ink-secondary hover:text-brand-700 transition">Account settings</Link>
        </div>
        <p>
          Educational aid only · Emergency (India): <strong className="font-semibold text-rose-700">108 / 112</strong>
        </p>
      </section>
    </div>
  );
}
