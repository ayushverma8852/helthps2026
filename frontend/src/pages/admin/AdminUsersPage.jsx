import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { LoadingState, PageHeader } from '../../components/UI.jsx';

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async (query = q) => {
    setLoading(true);
    try {
      const res = await api.get('/admin/users', { params: query ? { q: query } : {} });
      setUsers(res.data);
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleStatus = async (target) => {
    try {
      const res = await api.patch(`/admin/users/${target.id}/status`, { active: !target.active });
      setUsers((prev) => prev.map((u) => (u.id === target.id ? res.data : u)));
      toast.success(`${target.email} is now ${res.data.active ? 'active' : 'deactivated'}.`);
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <div className="space-y-5 fade-in">
      <PageHeader title="User Management" subtitle="Review registered accounts, roles, and activate or deactivate access." />

      <form onSubmit={(e) => { e.preventDefault(); load(); }} className="flex gap-2 max-w-md">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-ink-muted absolute left-3 top-2.5" />
          <input className="hn-input pl-9" placeholder="Search name or email..." value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <button type="submit" className="hn-btn-primary">Search</button>
      </form>

      {loading ? <LoadingState /> : (
        <div className="hn-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-subtle/60 border-b border-line text-ink-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Name</th>
                  <th className="px-3 py-3 font-medium">Email</th>
                  <th className="px-3 py-3 font-medium">Role</th>
                  <th className="px-3 py-3 font-medium">Language</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-subtle/40 transition">
                    <td className="px-5 py-3 font-semibold text-ink">{u.fullName}</td>
                    <td className="px-3 py-3 text-ink-secondary">{u.email}</td>
                    <td className="px-3 py-3"><span className="rounded-md bg-subtle border border-line px-2 py-0.5 text-[11px] font-medium text-ink-secondary">{u.role}</span></td>
                    <td className="px-3 py-3 text-ink-secondary">{u.preferredLanguage}</td>
                    <td className="px-3 py-3">
                      <span className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${u.active ? 'bg-brand-50 text-brand-700 border border-brand-200' : 'bg-rose-50 text-rose-700 border border-rose-200'}`}>
                        {u.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        disabled={u.id === currentUser?.id}
                        onClick={() => toggleStatus(u)}
                        className="hn-btn-secondary py-1 px-2.5 text-xs"
                      >
                        {u.active ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
