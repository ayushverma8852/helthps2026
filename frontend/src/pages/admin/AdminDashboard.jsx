import React, { useEffect, useState } from 'react';
import { Building2, ClipboardList, Database, FileText, Stethoscope, Users } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import { LoadingState, PageHeader, SimpleBarChart, StatCard } from '../../components/UI.jsx';
import { formatDateTime, HOSPITAL_TYPE_LABELS, VERIFICATION_LABELS } from '../../utils/format.js';

export default function AdminDashboard() {
  const toast = useToast();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/stats')
      .then((res) => setStats(res.data))
      .catch((err) => toast.error(getApiError(err)))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading || !stats) return <LoadingState message="Loading admin analytics..." />;

  const hospitalTypeData = Object.entries(stats.hospitalsByType || {}).map(([k, v]) => ({
    label: HOSPITAL_TYPE_LABELS[k] || k,
    value: v,
    color: 'bg-brand-700',
  }));

  const verificationData = Object.entries(stats.costRecordsByVerification || {}).map(([k, v]) => ({
    label: VERIFICATION_LABELS[k] || k,
    value: v,
    color: k === 'VERIFIED' ? 'bg-brand-700' : k === 'PENDING_REVIEW' ? 'bg-accent' : 'bg-brand-400',
  }));

  return (
    <div className="space-y-6 fade-in">
      <PageHeader
        title="Admin Overview"
        subtitle="Platform statistics, data verification status, and recent operational activity."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard icon={Users} label="Registered Users" value={stats.totalUsers} hint={`${stats.activeUsers} active accounts`} accent="brand" />
        <StatCard icon={Building2} label="Hospitals" value={stats.totalHospitals} hint="Directory records" accent="blue" />
        <StatCard icon={Stethoscope} label="Doctors" value={stats.totalDoctors} hint="Linked profiles" accent="emerald" />
        <StatCard icon={ClipboardList} label="Treatments" value={stats.totalTreatments} hint="Estimator catalog" accent="slate" />
        <StatCard icon={Database} label="Cost Records" value={stats.totalCostRecords} hint={`${stats.sampleDemoRecords} total demo entries`} accent="amber" />
        <StatCard icon={FileText} label="Uploaded Reports" value={stats.totalReports} hint="Retention-managed" accent="brand" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="hn-card p-6 space-y-4">
          <h2 className="text-base font-semibold text-ink">Hospitals by Category</h2>
          <SimpleBarChart data={hospitalTypeData} />
        </div>
        <div className="hn-card p-6 space-y-4">
          <h2 className="text-base font-semibold text-ink">Cost Records by Verification Status</h2>
          <SimpleBarChart data={verificationData} />
        </div>
      </div>

      <div className="hn-card overflow-hidden">
        <div className="px-5 py-4 border-b border-line">
          <h2 className="text-base font-semibold text-ink">Recent Platform Activity</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-subtle/60 text-ink-muted border-b border-line">
              <tr>
                <th className="px-5 py-2.5 font-medium">Action</th>
                <th className="px-3 py-2.5 font-medium">Actor</th>
                <th className="px-3 py-2.5 font-medium">Description</th>
                <th className="px-5 py-2.5 font-medium">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {(stats.recentActivity || []).map((log) => (
                <tr key={log.id} className="hover:bg-subtle/40 transition">
                  <td className="px-5 py-2.5 font-semibold text-brand-700">{log.actionType}</td>
                  <td className="px-3 py-2.5 text-ink-secondary">{log.actorEmail}</td>
                  <td className="px-3 py-2.5 text-ink-secondary">{log.description}</td>
                  <td className="px-5 py-2.5 text-ink-muted whitespace-nowrap tabular-nums">{formatDateTime(log.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
