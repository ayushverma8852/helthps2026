import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Save, ShieldCheck, UserCircle } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { DisclaimerBanner, PageHeader } from '../../components/UI.jsx';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const [account, setAccount] = useState({
    fullName: user?.fullName || '',
    preferredLanguage: user?.preferredLanguage || 'EN',
    phone: user?.phone || '',
  });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [showPw, setShowPw] = useState(false);

  const initials = (user?.fullName || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const saveAccount = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put('/auth/account', account);
      updateUser(res.data);
      toast.success('Account details updated.');
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (pw.newPassword !== pw.confirm) {
      toast.error('New passwords do not match.');
      return;
    }
    try {
      await api.post('/auth/change-password', {
        currentPassword: pw.currentPassword,
        newPassword: pw.newPassword,
      });
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
      toast.success('Password changed successfully.');
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <div className="space-y-6 max-w-4xl fade-in">
      <PageHeader eyebrow="My Health" title="My Profile &amp; Settings" subtitle="Manage your contact details, preferred language, and account security." />

      {/* Identity Card */}
      <div className="hn-card p-6 flex flex-wrap items-center gap-4">
        <div className="h-14 w-14 rounded-2xl bg-[#0B2336] text-white text-lg font-bold flex items-center justify-center shrink-0">
          {initials}
        </div>
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-[#0F172A] truncate">{user?.fullName}</h2>
          <p className="text-sm text-[#64748B] truncate">{user?.email}</p>
        </div>
        <span className="sm:ml-auto rounded-full bg-[#F0FDFA] border border-[#CCFBF1] px-3 py-1 text-xs font-semibold text-[#0F766E]">
          {user?.role === 'ROLE_ADMIN' ? 'Administrator' : 'Patient Account'}
        </span>
      </div>

      <form onSubmit={saveAccount} className="hn-card p-6 space-y-4">
        <h2 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
          <UserCircle className="h-4 w-4 text-[#0D9488]" /> Account Information
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="hn-label" htmlFor="prof-email">Email Address</label>
            <input id="prof-email" disabled className="hn-input" value={user?.email || ''} />
          </div>
          <div>
            <label className="hn-label" htmlFor="prof-name">Full Name</label>
            <input id="prof-name" required className="hn-input" value={account.fullName} onChange={(e) => setAccount({ ...account, fullName: e.target.value })} />
          </div>
          <div>
            <label className="hn-label" htmlFor="prof-phone">Phone</label>
            <input id="prof-phone" className="hn-input" value={account.phone} onChange={(e) => setAccount({ ...account, phone: e.target.value })} />
          </div>
          <div>
            <label className="hn-label" htmlFor="prof-lang">Preferred Language</label>
            <select id="prof-lang" className="hn-input" value={account.preferredLanguage} onChange={(e) => setAccount({ ...account, preferredLanguage: e.target.value })}>
              <option value="EN">English</option>
              <option value="HI">Hindi (हिन्दी)</option>
            </select>
          </div>
        </div>
        <div className="flex justify-end pt-2">
          <button type="submit" className="hn-btn-primary"><Save className="h-4 w-4" /> Save Changes</button>
        </div>
      </form>

      <form onSubmit={changePassword} className="hn-card p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
            <Lock className="h-4 w-4 text-[#0D9488]" /> Change Password
          </h2>
          <button
            type="button"
            onClick={() => setShowPw((s) => !s)}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] hover:text-[#0F172A]"
          >
            {showPw ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {showPw ? 'Hide' : 'Show'}
          </button>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="hn-label" htmlFor="pw-curr">Current Password</label>
            <input id="pw-curr" required type={showPw ? 'text' : 'password'} className="hn-input" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
          </div>
          <div>
            <label className="hn-label" htmlFor="pw-new">New Password</label>
            <input id="pw-new" required minLength={8} type={showPw ? 'text' : 'password'} className="hn-input" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
          </div>
          <div>
            <label className="hn-label" htmlFor="pw-conf">Confirm New</label>
            <input id="pw-conf" required minLength={8} type={showPw ? 'text' : 'password'} className="hn-input" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
          </div>
        </div>
        <div className="flex justify-end pt-2">
          <button type="submit" className="hn-btn-secondary">Update Password</button>
        </div>
      </form>

      <DisclaimerBanner variant="info" title="Privacy &amp; Retention Summary">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-4 w-4 text-[#0D9488] shrink-0" /> Passwords use BCrypt hashing. Medical reports are stored privately and auto-purged after the retention policy window, or immediately when deleted.
        </span>
      </DisclaimerBanner>
    </div>
  );
}
