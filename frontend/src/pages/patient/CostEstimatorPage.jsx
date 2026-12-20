import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calculator, Info } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import {
  DisclaimerBanner,
  EmptyState,
  LoadingState,
  PageHeader,
  SimpleBarChart,
  VerificationBadge,
} from '../../components/UI.jsx';
import {
  COST_ITEM_CATEGORY_LABELS,
  formatDate,
  formatINR,
  HOSPITAL_TYPE_LABELS,
} from '../../utils/format.js';

export default function CostEstimatorPage() {
  const [searchParams] = useSearchParams();
  const [treatments, setTreatments] = useState([]);
  const [cities, setCities] = useState(['Bhopal']);
  const [treatmentId, setTreatmentId] = useState('');
  const [city, setCity] = useState('Bhopal');
  const [category, setCategory] = useState('');
  const [notes, setNotes] = useState('');
  const [estimate, setEstimate] = useState(null);
  const [loadingInit, setLoadingInit] = useState(true);
  const [calculating, setCalculating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const paramTreatment = searchParams.get('treatmentId');
    const paramCity = searchParams.get('city');
    const paramCategory = searchParams.get('category') || '';

    Promise.all([api.get('/costs/treatments'), api.get('/costs/cities')])
      .then(([tRes, cRes]) => {
        setTreatments(tRes.data);
        const availableCities = cRes.data.length > 0 ? cRes.data : ['Bhopal'];
        const defaultCity = paramCity && availableCities.includes(paramCity)
          ? paramCity
          : availableCities.includes('Bhopal') ? 'Bhopal' : availableCities[0];
        setCities(availableCities);
        setCity(defaultCity);
        setCategory(paramCategory);
        if (tRes.data.length > 0) {
          const validParam = paramTreatment && tRes.data.some((t) => String(t.id) === paramTreatment);
          const chosenId = validParam ? paramTreatment : String(tRes.data[0].id);
          setTreatmentId(chosenId);
          fetchEstimate(chosenId, defaultCity, paramCategory, '');
        }
      })
      .catch((err) => setError(getApiError(err)))
      .finally(() => setLoadingInit(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchEstimate = async (tId, cVal, catVal, nVal) => {
    if (!tId) return;
    setCalculating(true);
    setError('');
    try {
      const params = { treatmentId: tId, city: cVal || 'Bhopal' };
      if (catVal) params.category = catVal;
      if (nVal) params.notes = nVal;
      const res = await api.get('/costs/estimate', { params });
      setEstimate(res.data);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setCalculating(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    fetchEstimate(treatmentId, city, category, notes);
  };

  if (loadingInit) return <LoadingState message="Loading treatments and pricing database..." />;

  return (
    <div className="space-y-6 fade-in">
      <PageHeader
        title="Medical Cost Estimator"
        subtitle="Explore indicative INR cost ranges, itemized expense categories, and differences across hospital types."
      />

      <DisclaimerBanner variant="warning" title="Indicative Estimate Disclaimer">
        <strong>These are indicative estimates, not guaranteed hospital quotations.</strong> All demonstration records are database-driven and tagged with source and verification status. Always request an official written estimate directly from your chosen hospital.
      </DisclaimerBanner>

      <form onSubmit={handleSubmit} className="hn-card p-5 grid gap-4 md:grid-cols-12 items-end">
        <div className="md:col-span-4">
          <label className="hn-label" htmlFor="cost-treatment">Treatment / Procedure</label>
          <select id="cost-treatment" className="hn-input" value={treatmentId} onChange={(e) => setTreatmentId(e.target.value)}>
            {treatments.map((t) => (
              <option key={t.id} value={t.id}>{t.name} ({t.category})</option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label className="hn-label" htmlFor="cost-city">City</label>
          <select id="cost-city" className="hn-input" value={city} onChange={(e) => setCity(e.target.value)}>
            {cities.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="md:col-span-3">
          <label className="hn-label" htmlFor="cost-cat">Hospital Category</label>
          <select id="cost-cat" className="hn-input" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All Categories (Compare)</option>
            {Object.entries(HOSPITAL_TYPE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <button type="submit" disabled={calculating} className="hn-btn-primary w-full">
            <Calculator className="h-4 w-4" />
            {calculating ? 'Calculating...' : 'Generate Estimate'}
          </button>
        </div>

        <div className="md:col-span-12">
          <label className="hn-label" htmlFor="cost-notes">Optional Treatment Details (e.g., room preference, insurance notes)</label>
          <input id="cost-notes" className="hn-input" placeholder="Optional personal context (not stored or sent externally)"
            value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
      </form>

      {error && <DisclaimerBanner variant="warning">{error}</DisclaimerBanner>}

      {calculating ? (
        <LoadingState message="Fetching database cost records..." />
      ) : !estimate || estimate.matchingRecords.length === 0 ? (
        <EmptyState
          icon={Calculator}
          title="No cost records found for this selection"
          description="Try switching to Bhopal or selecting All Categories to see available sample demonstration estimates."
        />
      ) : (
        <div className="space-y-6">
          {/* Summary Range Cards */}
          <div className="grid gap-4 md:grid-cols-3">
            <div className="hn-card p-5 border-l-4 border-l-emerald-500">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Estimated Minimum</p>
              <p className="mt-1.5 text-3xl font-extrabold text-emerald-700">{formatINR(estimate.estimatedMin)}</p>
              <p className="mt-1 text-xs text-slate-500">Lower end across matched records</p>
            </div>
            <div className="hn-card p-5 border-l-4 border-l-brand-600">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Estimated Average</p>
              <p className="mt-1.5 text-3xl font-extrabold text-brand-700">{formatINR(estimate.estimatedAvg)}</p>
              <p className="mt-1 text-xs text-slate-500">Indicative midpoint reference</p>
            </div>
            <div className="hn-card p-5 border-l-4 border-l-clinical-600">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Estimated Maximum</p>
              <p className="mt-1.5 text-3xl font-extrabold text-clinical-700">{formatINR(estimate.estimatedMax)}</p>
              <p className="mt-1 text-xs text-slate-500">Upper end across matched records</p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Comparison across categories */}
            <div className="lg:col-span-5 hn-card p-5 space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Category Comparison ({estimate.city})</h2>
                <p className="text-xs text-slate-500">Average indicative cost by hospital category</p>
              </div>
              <SimpleBarChart
                data={estimate.categoryComparison.map((r) => ({
                  label: `${HOSPITAL_TYPE_LABELS[r.hospitalCategory] || r.hospitalCategory}`,
                  value: r.avgCost,
                  color: r.hospitalCategory === 'GOVERNMENT' ? 'bg-clinical-600' : r.hospitalCategory === 'TRUST_CHARITABLE' ? 'bg-emerald-600' : 'bg-brand-600',
                }))}
                valueFormatter={formatINR}
              />
              {estimate.treatment.factorsAffectingCost && (
                <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5 text-xs text-slate-600 space-y-1">
                  <p className="font-bold text-slate-800 flex items-center gap-1.5"><Info className="h-3.5 w-3.5 text-brand-600" /> Factors Affecting Cost</p>
                  <p className="leading-relaxed">{estimate.treatment.factorsAffectingCost}</p>
                  {estimate.treatment.typicalDuration && (
                    <p className="pt-1 text-slate-500"><strong>Typical Duration:</strong> {estimate.treatment.typicalDuration}</p>
                  )}
                </div>
              )}
            </div>

            {/* Itemized Breakdowns */}
            <div className="lg:col-span-7 space-y-4">
              {estimate.matchingRecords.map((rec) => (
                <div key={rec.id} className="hn-card overflow-hidden">
                  <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {HOSPITAL_TYPE_LABELS[rec.hospitalCategory] || rec.hospitalCategory}
                        {rec.hospitalName ? ` · ${rec.hospitalName}` : ''}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Source: {rec.dataSource} · Updated: {formatDate(rec.lastUpdatedDate)}
                      </p>
                    </div>
                    <VerificationBadge status={rec.verificationStatus} />
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-white text-slate-500 border-b border-slate-100">
                        <tr>
                          <th className="px-5 py-2.5 font-semibold">Expense Category</th>
                          <th className="px-3 py-2.5 font-semibold">Item</th>
                          <th className="px-3 py-2.5 font-semibold text-right">Min</th>
                          <th className="px-3 py-2.5 font-semibold text-right">Avg</th>
                          <th className="px-5 py-2.5 font-semibold text-right">Max</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {rec.items.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="px-5 py-4 text-slate-500">Aggregate estimate only (no itemized breakdown recorded).</td>
                          </tr>
                        ) : (
                          rec.items.map((item) => (
                            <tr key={item.id} className="hover:bg-slate-50/70">
                              <td className="px-5 py-2.5 font-medium text-slate-700">{COST_ITEM_CATEGORY_LABELS[item.category] || item.category}</td>
                              <td className="px-3 py-2.5 text-slate-600">{item.itemName}</td>
                              <td className="px-3 py-2.5 text-right text-slate-600">{formatINR(item.minAmount)}</td>
                              <td className="px-3 py-2.5 text-right font-semibold text-slate-900">{formatINR(item.avgAmount)}</td>
                              <td className="px-5 py-2.5 text-right text-slate-600">{formatINR(item.maxAmount)}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                      <tfoot className="bg-brand-50/40 font-bold text-slate-900 border-t border-slate-200">
                        <tr>
                          <td colSpan={2} className="px-5 py-2.5">Total Indicative Range ({rec.currency})</td>
                          <td className="px-3 py-2.5 text-right text-emerald-700">{formatINR(rec.minCost)}</td>
                          <td className="px-3 py-2.5 text-right text-brand-700">{formatINR(rec.avgCost)}</td>
                          <td className="px-5 py-2.5 text-right text-clinical-700">{formatINR(rec.maxCost)}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
