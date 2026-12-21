import React, { useEffect, useState } from 'react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import { LoadingState, PageHeader } from '../../components/UI.jsx';
import { formatDateTime } from '../../utils/format.js';

export default function AdminActivityPage() {
  const toast = useToast();
  const [logs, setLogs] = useState([]);
  const [actionType, setActionType] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get('/admin/activity', { params: actionType ? { actionType } : {} })
      .then((res) => setLogs(res.data))
      .catch((err) => toast.error(getApiError(err)))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actionType]);

  return (
    <div className="space-y-5 fade-in">
      <PageHeader
        title="Application Activity Logs"
        subtitle="Audit trail of authentication events, report operations, and administrative directory updates."
        actions={
          <select className="hn-input py-2 text-xs w-52" value={actionType} onChange={(e) => setActionType(e.target.value)}>
            <option value="">All Actions</option>
            <option value="USER_REGISTER">USER_REGISTER</option>
            <option value="USER_LOGIN">USER_LOGIN</option>
            <option value="HOSPITAL_CREATE">HOSPITAL_CREATE</option>
            <option value="HOSPITAL_UPDATE">HOSPITAL_UPDATE</option>
            <option value="COST_RECORD_CREATE">COST_RECORD_CREATE</option>
            <option value="REPORT_UPLOAD">REPORT_UPLOAD</option>
            <option value="REPORT_DELETE">REPORT_DELETE</option>
            <option value="SYSTEM_SEED">SYSTEM_SEED</option>
          </select>
        }
      />

      {loading ? <LoadingState /> : (
        <div className="hn-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-100 text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Action</th>
                  <th className="px-3 py-2.5">Actor</th>
                  <th className="px-3 py-2.5">Entity</th>
                  <th className="px-3 py-2.5">Description</th>
                  <th className="px-4 py-2.5 text-right whitespace-nowrap">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No activity logs found.</td></tr>
                ) : (
                  logs.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-semibold text-brand-800 whitespace-nowrap">{l.actionType}</td>
                      <td className="px-3 py-2.5 text-slate-600 max-w-[190px] truncate">{l.actorEmail || 'system'}</td>
                      <td className="px-3 py-2.5 text-slate-500 whitespace-nowrap">{l.entityType || '—'}{l.entityId ? ` #${l.entityId}` : ''}</td>
                      <td className="px-3 py-2.5 text-slate-700 max-w-[280px] truncate" title={l.description}>{l.description}</td>
                      <td className="px-4 py-2.5 text-slate-500 text-right whitespace-nowrap tabular-nums">{formatDateTime(l.createdAt)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
