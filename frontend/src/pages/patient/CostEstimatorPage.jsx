import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calculator, Info, RefreshCw } from 'lucide-react';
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

  const loadInitialData = () => {
    const paramTreatment = searchParams.get('treatmentId');
    const paramCity = searchParams.get('city');
    const paramCategory = searchParams.get('category') || '';

    setLoadingInit(true);
    setError('');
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
  };

  useEffect(() => {
    loadInitialData();
    const handleRestored = () => loadInitialData();
    window.addEventListener('hn:connection-restored', handleRestored);
    return () => window.removeEventListener('hn:connection-restored', handleRestored);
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
        title="Cost estimator"
        subtitle="Indicative INR treatment ranges and itemized expenses across hospital categories."
        note="These are indicative estimates, not guaranteed hospital quotes. Always request an official written estimate from your chosen hospital."
      />

      <form onSubmit={handleSubmit} className="pb-6 border-b border-line grid gap-4 md:grid-cols-12 items-end">
        <div className="md:col-span-4">
          <label className="hn-label" htmlFor="cost-treatment">Treatment / procedure</label>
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
          <label className="hn-label" htmlFor="cost-cat">Hospital category</label>
          <select id="cost-cat" className="hn-input" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories (compare)</option>
            {Object.entries(HOSPITAL_TYPE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <button type="submit" disabled={calculating} className="hn-btn-primary w-full">
            <Calculator className="h-4 w-4" />
            {calculating ? 'Calculating...' : 'Generate estimate'}
          </button>
        </div>

        <div className="md:col-span-12">
          <label className="hn-label" htmlFor="cost-notes">Optional notes (room preference, insurance)</label>
          <input id="cost-notes" className="hn-input" placeholder="Personal context only — not stored or sent externally"
            value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
      </form>

      {error && (
        <DisclaimerBanner variant="warning" title="Unable to load estimates">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => (treatments.length > 0 ? fetchEstimate(treatmentId, city, category, notes) : loadInitialData())}
              className="hn-btn-secondary py-1 px-3 text-xs"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Retry
            </button>
          </div>
        </DisclaimerBanner>
      )}

      {calculating ? (
        <LoadingState message="Fetching database cost records..." />
      ) : !estimate || estimate.matchingRecords.length === 0 ? (
        <EmptyState
          icon={Calculator}
          title="No cost records found for this selection"
          description="Try switching to Bhopal or selecting All categories to see available sample estimates."
        />
      ) : (
        <div className="space-y-8">
          {/* Flat Summary Strip */}
          <div className="py-5 border-b border-line grid gap-6 sm:grid-cols-3 sm:divide-x divide-line">
            <div className="pr-4">
              <p className="text-xs font-medium text-ink-muted">Estimated minimum</p>
              <p className="mt-1 text-3xl font-semibold text-ink tabular-nums">{formatINR(estimate.estimatedMin)}</p>
              <p className="mt-1 text-xs text-ink-muted">Lower end across matched records</p>
            </div>
            <div className="sm:pl-6 pr-4">
              <p className="text-xs font-medium text-ink-muted">Estimated average</p>
              <p className="mt-1 text-3xl font-semibold text-brand-700 tabular-nums">{formatINR(estimate.estimatedAvg)}</p>
              <p className="mt-1 text-xs text-ink-muted">Indicative midpoint reference</p>
            </div>
            <div className="sm:pl-6">
              <p className="text-xs font-medium text-ink-muted">Estimated maximum</p>
              <p className="mt-1 text-3xl font-semibold text-ink tabular-nums">{formatINR(estimate.estimatedMax)}</p>
              <p className="mt-1 text-xs text-ink-muted">Upper end across matched records</p>
            </div>
          </div>

          <div className="grid gap-8 lg:grid-cols-12">
            {/* Comparison across categories */}
            <div className="lg:col-span-5 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-ink">Category comparison ({estimate.city})</h2>
                <p className="text-xs text-ink-muted">Average indicative cost by hospital category</p>
              </div>
              <SimpleBarChart
                data={estimate.categoryComparison.map((r) => ({
                  label: `${HOSPITAL_TYPE_LABELS[r.hospitalCategory] || r.hospitalCategory}`,
                  value: r.avgCost,
                  color: r.hospitalCategory === 'GOVERNMENT' ? 'bg-brand-500' : r.hospitalCategory === 'TRUST_CHARITABLE' ? 'bg-accent' : 'bg-brand-700',
                }))}
                valueFormatter={formatINR}
              />
              {estimate.treatment.factorsAffectingCost && (
                <div className="pt-4 border-t border-line text-xs text-ink-secondary space-y-1">
                  <p className="font-semibold text-ink flex items-center gap-1.5"><Info className="h-3.5 w-3.5 text-brand-700" /> Factors affecting cost</p>
                  <p className="leading-relaxed">{estimate.treatment.factorsAffectingCost}</p>
                  {estimate.treatment.typicalDuration && (
                    <p className="pt-1 text-ink-muted"><strong>Typical duration:</strong> {estimate.treatment.typicalDuration}</p>
                  )}
                </div>
              )}
            </div>

            {/* Itemized Breakdowns */}
            <div className="lg:col-span-7 space-y-6">
              {estimate.matchingRecords.map((rec) => (
                <div key={rec.id} className="hn-card overflow-hidden">
                  <div className="border-b border-line bg-subtle/60 px-5 py-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        {HOSPITAL_TYPE_LABELS[rec.hospitalCategory] || rec.hospitalCategory}
                        {rec.hospitalName ? ` · ${rec.hospitalName}` : ''}
                      </p>
                      <p className="text-[11px] text-ink-muted">
                        Source: {rec.dataSource} · Updated: {formatDate(rec.lastUpdatedDate)}
                      </p>
                    </div>
                    <VerificationBadge status={rec.verificationStatus} subtle />
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-surface text-ink-muted border-b border-line">
                        <tr>
                          <th className="px-5 py-2.5 font-medium">Category</th>
                          <th className="px-3 py-2.5 font-medium">Item</th>
                          <th className="px-3 py-2.5 font-medium text-right">Min</th>
                          <th className="px-3 py-2.5 font-medium text-right">Avg</th>
                          <th className="px-5 py-2.5 font-medium text-right">Max</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {rec.items.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="px-5 py-4 text-ink-muted">Aggregate estimate only (no itemized breakdown recorded).</td>
                          </tr>
                        ) : (
                          rec.items.map((item) => (
                            <tr key={item.id} className="hover:bg-subtle/40">
                              <td className="px-5 py-2.5 font-medium text-ink-secondary">{COST_ITEM_CATEGORY_LABELS[item.category] || item.category}</td>
                              <td className="px-3 py-2.5 text-ink-secondary">{item.itemName}</td>
                              <td className="px-3 py-2.5 text-right text-ink-secondary tabular-nums">{formatINR(item.minAmount)}</td>
                              <td className="px-3 py-2.5 text-right font-semibold text-ink tabular-nums">{formatINR(item.avgAmount)}</td>
                              <td className="px-5 py-2.5 text-right text-ink-secondary tabular-nums">{formatINR(item.maxAmount)}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                      <tfoot className="bg-brand-50/70 font-semibold text-ink border-t border-line">
                        <tr>
                          <td colSpan={2} className="px-5 py-2.5">Total indicative range ({rec.currency})</td>
                          <td className="px-3 py-2.5 text-right tabular-nums">{formatINR(rec.minCost)}</td>
                          <td className="px-3 py-2.5 text-right text-brand-700 tabular-nums">{formatINR(rec.avgCost)}</td>
                          <td className="px-5 py-2.5 text-right tabular-nums">{formatINR(rec.maxCost)}</td>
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
