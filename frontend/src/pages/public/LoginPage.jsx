import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Loader2, LogIn, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { getApiError } from '../../api/client.js';
import { BrandLogo } from '../../components/UI.jsx';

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
    <div className="min-h-[calc(100vh-180px)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6 fade-in">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            {adminMode ? (
              <div className="flex h-11 w-11 items-center justify-center rounded-md bg-brand-700 text-accent">
                <ShieldCheck className="h-5 w-5" />
              </div>
            ) : (
              <BrandLogo />
            )}
          </div>
          <h1 className="font-serif text-3xl font-medium text-ink">
            {adminMode ? 'Administrator sign in' : 'Sign in'}
          </h1>
          <p className="text-sm text-ink-secondary">
            {adminMode
              ? 'Manage directory listings, treatments, and cost verification.'
              : 'Access your assistant history, planner, and saved lab reports.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="hn-card p-6 sm:p-7 space-y-4">
          {error && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800" role="alert">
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
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              className="hn-input"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" disabled={submitting} className="hn-btn-primary w-full py-2.5">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
            {submitting ? 'Signing in...' : adminMode ? 'Enter Admin Console' : 'Sign In'}
          </button>

          {import.meta.env.DEV && (
            <div className="pt-3 border-t border-line text-xs text-ink-muted space-y-2">
              <p className="font-medium text-ink-secondary">Demo quick fill (local preview only):</p>
              <div className="flex flex-wrap gap-2">
                {adminMode ? (
                  <button type="button" onClick={() => fillDemo('admin@healthnavigator.demo', 'Admin@12345')} className="hn-btn-secondary py-1.5 px-3 text-xs">
                    Fill demo admin
                  </button>
                ) : (
                  <button type="button" onClick={() => fillDemo('patient@healthnavigator.demo', 'Patient@12345')} className="hn-btn-secondary py-1.5 px-3 text-xs">
                    Fill demo patient
                  </button>
                )}
              </div>
            </div>
          )}
        </form>

        <div className="text-center text-sm text-ink-secondary space-y-1.5">
          {!adminMode ? (
            <>
              <p>New to AyuSetu? <Link to="/register" className="font-medium text-brand-700 hover:underline">Create an account</Link></p>
              <p className="text-xs"><Link to="/admin/login" className="text-ink-muted hover:text-ink">Administrator portal →</Link></p>
            </>
          ) : (
            <p><Link to="/login" className="font-medium text-brand-700 hover:underline">← Back to patient sign in</Link></p>
          )}
        </div>
      </div>
    </div>
  );
}
