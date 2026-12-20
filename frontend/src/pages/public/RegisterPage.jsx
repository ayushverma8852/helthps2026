import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { getApiError } from '../../api/client.js';
import { BrandLogo } from '../../components/UI.jsx';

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
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg space-y-5 fade-in">
        <div className="text-center space-y-2">
          <div className="flex justify-center"><BrandLogo /></div>
          <h1 className="text-2xl font-bold text-slate-900">Create your patient account</h1>
          <p className="text-sm text-slate-500">Save AI chat history, organize your healthcare planner, and summarize reports privately.</p>
        </div>

        <form onSubmit={handleSubmit} className="hn-card p-6 sm:p-7 space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800" role="alert">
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
              <input id="reg-pass" type="password" required minLength={8} className="hn-input" placeholder="Min. 8 characters"
                value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </div>

            <div>
              <label className="hn-label" htmlFor="reg-confirm">Confirm Password</label>
              <input id="reg-confirm" type="password" required className="hn-input" placeholder="Re-enter password"
                value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} />
            </div>
          </div>

          <button type="submit" disabled={submitting} className="hn-btn-primary w-full py-2.5">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
            {submitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-sm text-slate-600">
          Already have an account? <Link to="/login" className="font-semibold text-brand-700 hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
