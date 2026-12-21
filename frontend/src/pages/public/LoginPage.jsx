import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff, Loader2, LogIn, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { getApiError } from '../../api/client.js';
import { BrandLogo } from '../../components/UI.jsx';
import { AuthCareIllustration } from '../../components/MedicalVisuals.jsx';

function getSafeRedirectPath(candidate, fallback, userRole) {
  if (typeof candidate !== 'string') return fallback;
  if (!candidate.startsWith('/') || candidate.startsWith('//') || candidate.startsWith('/\\')) {
    return fallback;
  }
  if (/[\t\r\n\\]/.test(candidate)) {
    return fallback;
  }
  if (userRole !== 'ROLE_ADMIN' && candidate.startsWith('/admin')) {
    return fallback;
  }
  return candidate;
}

export default function LoginPage({ adminMode = false }) {
  const { login, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      if (adminMode && user.role !== 'ROLE_ADMIN') {
        logout();
        setError('This account does not have administrator privileges.');
        return;
      }
      toast.success(`Welcome back, ${user.fullName.split(' ')[0]}!`);
      const fallback = user.role === 'ROLE_ADMIN' ? '/admin' : '/dashboard';
      const target = getSafeRedirectPath(location.state?.from?.pathname, fallback, user.role);
      navigate(target, { replace: true });
    } catch (err) {
      setError(getApiError(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail, demoPass) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError('');
  };

  return (
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-10 sm:py-14">
      <div className="w-full max-w-4xl grid lg:grid-cols-12 rounded-2xl overflow-hidden bg-white border border-[#E2E8F0] shadow-elevated fade-in">
        {/* Left Branded Panel */}
        <div className="relative overflow-hidden hidden lg:flex lg:col-span-5 flex-col justify-between hn-mesh-dark text-white p-8">
          <div className="pointer-events-none absolute inset-0 hn-grid-pattern-dark opacity-70" aria-hidden="true" />
          <div className="relative space-y-5">
            <BrandLogo dark />
            <AuthCareIllustration adminMode={adminMode} />
            <div className="space-y-2">
              <h2 className="text-2xl font-bold leading-snug">
                {adminMode ? 'Role-Protected Administration' : 'Your calm workspace for clearer care decisions.'}
              </h2>
              <p className="text-xs text-slate-200 leading-relaxed">
                {adminMode
                  ? 'Manage Bhopal demonstration facilities, doctors, treatments, cost verification status, and audit logs.'
                  : 'Access bilingual AI healthcare guidance, saved report summaries, indicative cost planning, and personal reminders.'}
              </p>
            </div>
            <ul className="space-y-2.5 text-xs text-slate-100">
              {[
                'Signed JWT sessions & BCrypt security',
                'Private medical report storage with deletion',
                'Emergency escalation to 108 / 112 in India',
              ].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#5EEAD4] shrink-0" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="relative text-[11px] text-slate-300/80 pt-4">
            Team CODE WARRIOR · HACKXCRAFT
          </p>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-6 sm:p-10 space-y-6">
          <div className="space-y-1.5">
            <div className="lg:hidden mb-3">
              {adminMode ? (
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B2336] text-[#5EEAD4]">
                  <ShieldCheck className="h-5 w-5" />
                </div>
              ) : (
                <BrandLogo />
              )}
            </div>
            <h1 className="text-2xl font-bold text-[#0F172A]">
              {adminMode ? 'Administrator Sign In' : 'Sign in to your account'}
            </h1>
            <p className="text-sm text-[#64748B]">
              {adminMode
                ? 'Requires an active ROLE_ADMIN account.'
                : 'Continue to your HealthNavigator AI dashboard.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-xl border border-red-200 bg-[#FEF2F2] px-3.5 py-2.5 text-sm text-[#B91C1C]" role="alert">
                {error}
              </div>
            )}

            <div>
              <label className="hn-label" htmlFor="login-email">Email Address</label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                className="hn-input"
                placeholder={adminMode ? 'admin@healthnavigator.demo' : 'you@example.com'}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <label className="hn-label" htmlFor="login-password">Password</label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  className="hn-input pr-10"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-2.5 text-[#64748B] hover:text-[#0F172A]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={submitting} className="hn-btn-primary w-full py-2.5">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
              {submitting ? 'Signing in...' : adminMode ? 'Enter Admin Console' : 'Sign In'}
            </button>

            {import.meta.env.DEV && (
              <div className="pt-3 border-t border-[#E2E8F0] text-xs text-[#64748B] space-y-2">
                <p className="font-semibold text-[#475569]">Local Dev Quick Fill (hidden in production builds):</p>
                <div className="flex flex-wrap gap-2">
                  {adminMode ? (
                    <button type="button" onClick={() => fillDemo('admin@healthnavigator.demo', 'Admin@12345')} className="hn-btn-secondary py-1.5 px-3 text-xs">
                      Fill Demo Admin
                    </button>
                  ) : (
                    <button type="button" onClick={() => fillDemo('patient@healthnavigator.demo', 'Patient@12345')} className="hn-btn-secondary py-1.5 px-3 text-xs">
                      Fill Demo Patient
                    </button>
                  )}
                </div>
              </div>
            )}
          </form>

          <div className="text-sm text-[#64748B] space-y-1 pt-2 border-t border-[#E2E8F0]">
            {!adminMode ? (
              <>
                <p>New here? <Link to="/register" className="font-semibold text-[#0D9488] hover:underline">Create a free account</Link></p>
                <p className="text-xs"><Link to="/admin/login" className="text-[#64748B] hover:text-[#0F172A]">Administrator Portal →</Link></p>
              </>
            ) : (
              <p><Link to="/login" className="font-semibold text-[#0D9488] hover:underline">← Back to Patient Sign In</Link></p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
