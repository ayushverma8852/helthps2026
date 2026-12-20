import React, { useState } from 'react';
import { Lock, Save, ShieldCheck } from 'lucide-react';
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
    <div className="space-y-6 max-w-3xl fade-in">
      <PageHeader title="Profile & Account Settings" subtitle="Manage your language preference, contact details, and password." />

      <form onSubmit={saveAccount} className="hn-card p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900">Account Information</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="hn-label">Email Address</label>
            <input disabled className="hn-input bg-slate-50 text-slate-500" value={user?.email || ''} />
          </div>
          <div>
            <label className="hn-label">Full Name</label>
            <input required className="hn-input" value={account.fullName} onChange={(e) => setAccount({ ...account, fullName: e.target.value })} />
          </div>
          <div>
            <label className="hn-label">Phone</label>
            <input className="hn-input" value={account.phone} onChange={(e) => setAccount({ ...account, phone: e.target.value })} />
          </div>
          <div>
            <label className="hn-label">Preferred Language</label>
            <select className="hn-input" value={account.preferredLanguage} onChange={(e) => setAccount({ ...account, preferredLanguage: e.target.value })}>
              <option value="EN">English</option>
              <option value="HI">Hindi (हिन्दी)</option>
            </select>
          </div>
        </div>
        <div className="flex justify-end">
          <button type="submit" className="hn-btn-primary"><Save className="h-4 w-4" /> Save Changes</button>
        </div>
      </form>

      <form onSubmit={changePassword} className="hn-card p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2"><Lock className="h-4 w-4 text-brand-600" /> Change Password</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="hn-label">Current Password</label>
            <input required type="password" className="hn-input" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
          </div>
          <div>
            <label className="hn-label">New Password</label>
            <input required minLength={8} type="password" className="hn-input" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
          </div>
          <div>
            <label className="hn-label">Confirm New</label>
            <input required minLength={8} type="password" className="hn-input" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
          </div>
        </div>
        <div className="flex justify-end">
          <button type="submit" className="hn-btn-secondary">Update Password</button>
        </div>
      </form>

      <DisclaimerBanner variant="info" title="Privacy & Retention Summary">
        <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-brand-600" /> Passwords are stored with BCrypt hashing. Medical reports are stored privately and automatically purged after the retention policy window, or immediately when deleted.</span>
      </DisclaimerBanner>
    </div>
  );
}
