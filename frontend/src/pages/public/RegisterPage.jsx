import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff, Loader2, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { getApiError } from '../../api/client.js';
import { BrandLogo } from '../../components/UI.jsx';
import { AuthCareIllustration } from '../../components/MedicalVisuals.jsx';

export default function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    preferredLanguage: 'EN',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await register({
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        preferredLanguage: form.preferredLanguage,
        password: form.password,
      });
      toast.success('Account created! Welcome to HealthNavigator AI.');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(getApiError(err, 'Could not create account.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-10 sm:py-14">
      <div className="w-full max-w-5xl grid lg:grid-cols-12 rounded-2xl overflow-hidden bg-white border border-[#E2E8F0] shadow-elevated fade-in">
        {/* Left Branded Panel */}
        <div className="relative overflow-hidden hidden lg:flex lg:col-span-5 flex-col justify-between hn-mesh-dark text-white p-8">
          <div className="pointer-events-none absolute inset-0 hn-grid-pattern-dark opacity-70" aria-hidden="true" />
          <div className="relative space-y-5">
            <BrandLogo dark />
            <AuthCareIllustration />
            <div className="space-y-2">
              <h2 className="text-2xl font-bold leading-snug">One place to understand, compare, and plan care.</h2>
              <p className="text-xs text-slate-200 leading-relaxed">
                Free personal account to save bilingual AI chat threads, organize checkup reminders, and keep report summaries private.
              </p>
            </div>
            <ul className="space-y-2.5 text-xs text-slate-100">
              {[
                'English & Hindi healthcare assistant',
                'Indicative INR treatment cost breakdowns',
                'OCR lab summaries with preserved units',
                'Full control to delete uploaded reports',
              ].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#5EEAD4] shrink-0" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="relative text-[11px] text-slate-300/80 pt-4">Not a substitute for licensed medical care.</p>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-6 sm:p-10 space-y-5">
          <div className="space-y-1.5">
            <div className="lg:hidden mb-3"><BrandLogo /></div>
            <h1 className="text-2xl font-bold text-[#0F172A]">Create your patient account</h1>
            <p className="text-sm text-[#64748B]">Start navigating healthcare with clarity.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-xl border border-red-200 bg-[#FEF2F2] px-3.5 py-2.5 text-sm text-[#B91C1C]" role="alert">
                {error}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="hn-label" htmlFor="reg-name">Full Name</label>
                <input id="reg-name" required className="hn-input" placeholder="e.g., Priya Sharma"
                  value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
              </div>

              <div className="sm:col-span-2">
                <label className="hn-label" htmlFor="reg-email">Email Address</label>
                <input id="reg-email" type="email" required className="hn-input" placeholder="you@example.com"
                  value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>

              <div>
                <label className="hn-label" htmlFor="reg-phone">Phone (Optional)</label>
                <input id="reg-phone" className="hn-input" placeholder="+91 ..."
                  value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>

              <div>
                <label className="hn-label" htmlFor="reg-lang">Preferred Language</label>
                <select id="reg-lang" className="hn-input" value={form.preferredLanguage}
                  onChange={(e) => setForm({ ...form, preferredLanguage: e.target.value })}>
                  <option value="EN">English</option>
                  <option value="HI">Hindi (हिन्दी)</option>
                </select>
              </div>

              <div>
                <label className="hn-label" htmlFor="reg-pass">Password</label>
                <div className="relative">
                  <input id="reg-pass" type={showPassword ? 'text' : 'password'} required minLength={8} className="hn-input pr-10" placeholder="Min. 8 characters"
                    value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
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

              <div>
                <label className="hn-label" htmlFor="reg-confirm">Confirm Password</label>
                <input id="reg-confirm" type={showPassword ? 'text' : 'password'} required className="hn-input" placeholder="Re-enter password"
                  value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} />
              </div>
            </div>

            <button type="submit" disabled={submitting} className="hn-btn-primary w-full py-2.5">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
              {submitting ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="text-sm text-[#64748B] pt-2 border-t border-[#E2E8F0]">
            Already have an account? <Link to="/login" className="font-semibold text-[#0D9488] hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
