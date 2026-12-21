import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { GitCompareArrows, Plus, Trash2, X } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useCompare } from '../../context/CompareContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import {
  DisclaimerBanner,
  EmptyState,
  LoadingState,
  PageHeader,
  VerificationBadge,
} from '../../components/UI.jsx';
import { formatINR, HOSPITAL_TYPE_LABELS } from '../../utils/format.js';

export default function HospitalComparisonPage() {
  const { selectedIds, addHospital, removeHospital, clearAll, pruneInvalid } = useCompare();
  const toast = useToast();

  const [allHospitals, setAllHospitals] = useState([]);
  const [treatments, setTreatments] = useState([]);
  const [selectedTreatmentId, setSelectedTreatmentId] = useState('');
  const [costMap, setCostMap] = useState({});
  const [highlightDiff, setHighlightDiff] = useState(true);
  const [pickerId, setPickerId] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/hospitals'), api.get('/costs/treatments')])
      .then(([hRes, tRes]) => {
        setAllHospitals(hRes.data);
        pruneInvalid(hRes.data.map((h) => h.id));
        setTreatments(tRes.data);
        if (tRes.data.length > 0) setSelectedTreatmentId(String(tRes.data[0].id));
      })
      .catch((err) => toast.error(getApiError(err)))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedTreatmentId) return;
    api.get('/costs/compare', { params: { treatmentId: selectedTreatmentId, city: 'Bhopal' } })
      .then((res) => {
        const byCat = {};
        res.data.forEach((r) => {
          if (!byCat[r.hospitalCategory]) byCat[r.hospitalCategory] = r;
        });
        setCostMap(byCat);
      })
      .catch(() => setCostMap({}));
  }, [selectedTreatmentId]);

  const compared = selectedIds.map((id) => allHospitals.find((h) => h.id === id)).filter(Boolean);
  const availableToAdd = allHospitals.filter((h) => !selectedIds.includes(h.id));

  const handleAdd = () => {
    if (!pickerId) return;
    const res = addHospital(Number(pickerId));
    if (res === 'LIMIT') toast.error('Maximum of 4 hospitals can be compared.');
    setPickerId('');
  };

  const rows = [
    {
      label: 'Hospital Type',
      getVal: (h) => HOSPITAL_TYPE_LABELS[h.hospitalType] || h.hospitalType,
    },
    {
      label: 'Location (Area, City)',
      getVal: (h) => `${h.area ? `${h.area}, ` : ''}${h.city}`,
    },
    {
      label: 'Emergency Unit',
      getVal: (h) => (h.emergencyAvailable ? 'Available' : 'Not listed'),
    },
    {
      label: '24×7 Operation',
      getVal: (h) => (h.open24x7 ? 'Yes' : 'No / Not listed'),
    },
    {
      label: 'Available Specialties',
      getVal: (h) => (h.specialties || []).join(', ') || 'Not listed',
    },
    {
      label: 'Available Facilities',
      getVal: (h) => (h.facilities || []).join(', ') || 'Not listed',
    },
    {
      label: 'Indicative Cost Range (Selected Treatment)',
      getVal: (h) => {
        const rec = costMap[h.hospitalType];
        return rec ? `${formatINR(rec.minCost)} – ${formatINR(rec.maxCost)} (Avg: ${formatINR(rec.avgCost)})` : 'Not available in database';
      },
    },
    {
      label: 'Available Contact Info',
      getVal: (h) => h.phone || 'Not available',
    },
    {
      label: 'Data Verification Status',
      isBadge: true,
      getVal: (h) => h.verificationStatus,
    },
  ];

  const hasDifference = (row) => {
    if (compared.length < 2) return false;
    const vals = new Set(compared.map((h) => String(row.getVal(h))));
    return vals.size > 1;
  };

  if (loading) return <LoadingState message="Loading comparison tool..." />;

  return (
    <div className="space-y-5 fade-in">
      <PageHeader
        eyebrow="Side-by-Side Matrix"
        title="Hospital Comparison"
        subtitle="Compare up to 4 facilities using recorded database facts — no fake ratings, rankings, or unsupported recommendations."
        actions={
          compared.length > 0 && (
            <button onClick={clearAll} className="hn-btn-secondary text-xs py-2">
              <Trash2 className="h-4 w-4" /> Clear All
            </button>
          )
        }
      />

      {compared.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#64748B]">Selected ({compared.length}/4):</span>
          {compared.map((h) => (
            <span key={h.id} className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#E2E8F0] pl-3 pr-1.5 py-1 text-xs font-medium text-[#0F172A] shadow-card">
              <span className="truncate max-w-[200px]">{h.name}</span>
              <button
                type="button"
                onClick={() => removeHospital(h.id)}
                className="p-0.5 rounded-full text-[#94A3B8] hover:text-[#DC2626] hover:bg-red-50"
                aria-label={`Remove ${h.name}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}

      <DisclaimerBanner variant="warning" title="Objective Comparison Notice">
        Treatment costs shown are <strong>indicative category-based estimates, not guaranteed hospital quotations</strong>. HealthNavigator AI does not generate fake ratings or unsupported rankings.
      </DisclaimerBanner>

      {/* Controls */}
      <div className="hn-card p-4 grid gap-4 md:grid-cols-12 items-end">
        <div className="md:col-span-5 flex gap-2 items-end">
          <div className="flex-1">
            <label className="hn-label" htmlFor="comp-add">Add Hospital to Compare (max 4)</label>
            <select id="comp-add" className="hn-input" value={pickerId} onChange={(e) => setPickerId(e.target.value)} disabled={selectedIds.length >= 4}>
              <option value="">Select a Bhopal sample hospital...</option>
              {availableToAdd.map((h) => (
                <option key={h.id} value={h.id}>{h.name}</option>
              ))}
            </select>
          </div>
          <button type="button" onClick={handleAdd} disabled={!pickerId || selectedIds.length >= 4} className="hn-btn-primary">
            <Plus className="h-4 w-4" /> Add
          </button>
        </div>

        <div className="md:col-span-4">
          <label className="hn-label" htmlFor="comp-treat">Treatment for Cost Row</label>
          <select id="comp-treat" className="hn-input" value={selectedTreatmentId} onChange={(e) => setSelectedTreatmentId(e.target.value)}>
            {treatments.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>

        <div className="md:col-span-3 flex items-center h-10">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input type="checkbox" checked={highlightDiff} onChange={(e) => setHighlightDiff(e.target.checked)}
              className="rounded border-slate-300 text-brand-600 focus:ring-brand-500" />
            Highlight differences
          </label>
        </div>
      </div>

      {compared.length === 0 ? (
        <EmptyState
          illustration="compare"
          title="No hospitals selected for comparison"
          description="Use the dropdown above or click 'Compare' on any hospital card in Bhopal Hospital Discovery."
          action={<Link to="/hospitals" className="hn-btn-primary">Browse Hospitals</Link>}
        />
      ) : (
        <div className="hn-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[680px]">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="w-48 px-5 py-4 text-xs font-bold uppercase tracking-wide text-slate-500 align-top">Criteria</th>
                  {compared.map((h) => (
                    <th key={h.id} className="px-4 py-4 align-top border-l border-slate-200 min-w-[210px]">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-bold text-slate-900 leading-snug">{h.name}</span>
                        <button onClick={() => removeHospital(h.id)} className="p-1 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label={`Remove ${h.name}`}>
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => {
                  const diff = highlightDiff && hasDifference(row);
                  return (
                    <tr key={row.label} className={diff ? 'bg-[#F0FDFA]/65' : 'bg-white'}>
                      <td className="px-5 py-3.5 font-semibold text-[#334155] align-top">
                        {row.label}
                        {diff && <span className="block text-[10px] font-bold text-[#0F766E] mt-0.5">Differs</span>}
                      </td>
                      {compared.map((h) => (
                        <td key={h.id} className="px-4 py-3.5 text-slate-700 border-l border-slate-100 align-top leading-relaxed">
                          {row.isBadge ? <VerificationBadge status={row.getVal(h)} /> : row.getVal(h)}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
