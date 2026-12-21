import React, { useState } from 'react';
import { Lock, Save } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { InlineNotice, PageHeader } from '../../components/UI.jsx';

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
    <div className="space-y-8 max-w-2xl fade-in">
      <PageHeader title="Profile & account settings" subtitle="Manage your language preference, contact details, and password." />

      <form onSubmit={saveAccount} className="space-y-4 pb-8 border-b border-line">
        <h2 className="text-base font-semibold text-ink">Account information</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="hn-label">Email address</label>
            <input disabled className="hn-input bg-subtle text-ink-muted" value={user?.email || ''} />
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

      <form onSubmit={changePassword} className="space-y-4 pb-8 border-b border-line">
        <h2 className="text-base font-semibold text-ink flex items-center gap-2"><Lock className="h-4 w-4 text-ink-muted" /> Change password</h2>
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

      <InlineNotice>
        Passwords are stored with BCrypt hashing. Uploaded medical reports are stored privately and automatically purged after the retention policy window, or immediately when deleted.
      </InlineNotice>
    </div>
  );
}
