import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Building2, Calculator, Info } from 'lucide-react';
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

  const selectedTreatment = treatments.find((t) => String(t.id) === String(treatmentId));

  return (
    <div className="space-y-5 fade-in">
      <PageHeader
        eyebrow="Transparent Cost Planning"
        title="Medical Cost Estimator"
        subtitle="Explore indicative INR ranges, itemized expenses, and government, charitable, and private hospital comparisons."
        actions={
          <Link to="/hospitals" className="hn-btn-secondary py-2 text-xs">
            <Building2 className="h-4 w-4 text-[#0D9488]" /> Explore Bhopal Hospitals
          </Link>
        }
      />

      <DisclaimerBanner variant="warning" title="Indicative Estimate Disclaimer">
        <strong>These are indicative estimates, not guaranteed hospital quotations.</strong> Records are database-driven and tagged with source and verification status. Always confirm pricing directly with your hospital.
      </DisclaimerBanner>

      {/* Step-Based Input Card */}
      <form onSubmit={handleSubmit} className="hn-card overflow-hidden">
        <div className="grid sm:grid-cols-3 border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs">
          {[
            ['01', 'Select Treatment', selectedTreatment?.name || 'Choose procedure'],
            ['02', 'Location & Category', `${city} · ${category ? (HOSPITAL_TYPE_LABELS[category] || category) : 'All Categories'}`],
            ['03', 'Estimate Results', estimate?.matchingRecords?.length ? `${estimate.matchingRecords.length} matched record(s)` : 'Ready to estimate'],
          ].map(([num, title, sub], idx) => (
            <div key={num} className={`px-5 py-3 flex items-center gap-3 ${idx > 0 ? 'border-t sm:border-t-0 sm:border-l border-[#E2E8F0]' : ''}`}>
              <span className={`h-7 w-7 rounded-lg text-[11px] font-bold flex items-center justify-center shrink-0 ${
                idx === 2 && estimate?.matchingRecords?.length ? 'bg-[#0D9488] text-white' : 'bg-[#F0FDFA] border border-[#CCFBF1] text-[#0F766E]'
              }`}>
                {num}
              </span>
              <div className="min-w-0">
                <p className="font-semibold text-[#0F172A]">{title}</p>
                <p className="text-[11px] text-[#64748B] truncate">{sub}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="p-5 grid gap-4 md:grid-cols-12 items-end">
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
            <label className="hn-label" htmlFor="cost-notes">Optional Context (e.g., ward preference, personal budget note)</label>
            <input
              id="cost-notes"
              className="hn-input"
              placeholder="Optional personal note (not stored or sent externally)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>
      </form>

      {error && <DisclaimerBanner variant="warning">{error}</DisclaimerBanner>}

      {calculating ? (
        <LoadingState message="Fetching database cost records..." />
      ) : !estimate || estimate.matchingRecords.length === 0 ? (
        <EmptyState
          illustration="search"
          title="No cost records found for this selection"
          description="Try switching to Bhopal or selecting All Categories to view available sample demonstration estimates."
        />
      ) : (
        <div className="space-y-5">
          {/* Range Summary Cards */}
          <div className="grid gap-4 md:grid-cols-3">
            <div className="hn-card-hover p-5 border-t-[3px] border-t-[#14B8A6] bg-gradient-to-b from-[#F0FDFA]/65 to-white hn-reveal hn-stagger-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#0F766E]">Estimated Minimum</p>
              <p className="mt-2 text-3xl font-extrabold tracking-tight text-[#0F766E] tabular-nums">{formatINR(estimate.estimatedMin)}</p>
              <p className="mt-1 text-xs text-[#64748B]">Lower end across matched records</p>
            </div>
            <div className="hn-card-hover p-5 border-t-[3px] border-t-[#0D9488] bg-gradient-to-b from-[#ECFDF5]/60 to-white hn-reveal hn-stagger-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#0B2336]">Estimated Average</p>
              <p className="mt-2 text-3xl font-extrabold tracking-tight text-[#0B2336] tabular-nums">{formatINR(estimate.estimatedAvg)}</p>
              <p className="mt-1 text-xs text-[#64748B]">Indicative midpoint reference</p>
            </div>
            <div className="hn-card-hover p-5 border-t-[3px] border-t-[#0369A1] bg-gradient-to-b from-[#F0F9FF]/70 to-white hn-reveal hn-stagger-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#0369A1]">Estimated Maximum</p>
              <p className="mt-2 text-3xl font-extrabold tracking-tight text-[#0369A1] tabular-nums">{formatINR(estimate.estimatedMax)}</p>
              <p className="mt-1 text-xs text-[#64748B]">Upper end across matched records</p>
            </div>
          </div>

          {/* Real Data-Driven Cost Spread Visualizer */}
          {(() => {
            const minV = Number(estimate.estimatedMin) || 0;
            const avgV = Number(estimate.estimatedAvg) || 0;
            const maxV = Number(estimate.estimatedMax) || 0;
            const span = Math.max(maxV - minV, 1);
            const avgPct = Math.min(Math.max(((avgV - minV) / span) * 100, 6), 94);
            return (
              <div className="hn-card p-5 space-y-3 hn-reveal hn-stagger-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-[#0B2336]">Indicative INR Spread ({estimate.treatment.name})</h2>
                    <p className="text-[11px] text-[#64748B]">Computed directly from {estimate.matchingRecords.length} matched database record(s) in {estimate.city}.</p>
                  </div>
                  <span className="rounded-full bg-[#F0FDFA] border border-[#CCFBF1] px-2.5 py-0.5 text-[11px] font-semibold text-[#0F766E] tabular-nums">
                    Avg Marker: {formatINR(avgV)}
                  </span>
                </div>
                <div className="relative pt-5 pb-1 px-1">
                  <div className="h-3 w-full rounded-full bg-slate-100 border border-[#E2E8F0] overflow-hidden">
                    <div className="h-full w-full rounded-full bg-gradient-to-r from-[#5EEAD4] via-[#0D9488] to-[#0369A1] opacity-90" />
                  </div>
                  <div
                    className="absolute top-0 -translate-x-1/2 flex flex-col items-center pointer-events-none"
                    style={{ left: `${avgPct}%` }}
                  >
                    <span className="rounded-md bg-[#0B2336] px-2 py-0.5 text-[10px] font-bold text-white shadow-sm tabular-nums whitespace-nowrap">
                      Avg
                    </span>
                    <span className="h-5 w-0.5 bg-[#0B2336]" />
                    <span className="h-3 w-3 -mt-2 rounded-full bg-white border-[2.5px] border-[#0B2336] shadow-sm" />
                  </div>
                </div>
                <div className="flex items-center justify-between text-[11px] font-semibold tabular-nums text-[#475569]">
                  <span>Min · {formatINR(minV)}</span>
                  <span>Max · {formatINR(maxV)}</span>
                </div>
              </div>
            );
          })()}

          <div className="grid gap-5 lg:grid-cols-12 items-start">
            {/* Comparison Chart + Factors */}
            <div className="lg:col-span-5 hn-card p-5 space-y-5">
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">Category Comparison ({estimate.city})</h2>
                <p className="text-xs text-[#64748B]">Average indicative cost across hospital categories</p>
              </div>
              <SimpleBarChart
                data={estimate.categoryComparison.map((r) => ({
                  label: `${HOSPITAL_TYPE_LABELS[r.hospitalCategory] || r.hospitalCategory}`,
                  value: r.avgCost,
                  color: r.hospitalCategory === 'GOVERNMENT' ? 'bg-[#14B8A6]' : r.hospitalCategory === 'TRUST_CHARITABLE' ? 'bg-[#0D9488]' : 'bg-[#0369A1]',
                }))}
                valueFormatter={formatINR}
              />
              {estimate.treatment.factorsAffectingCost && (
                <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 text-xs text-[#475569] space-y-1.5">
                  <p className="font-bold text-[#0F172A] flex items-center gap-1.5">
                    <Info className="h-3.5 w-3.5 text-[#0D9488]" /> Factors Affecting Cost
                  </p>
                  <p className="leading-relaxed">{estimate.treatment.factorsAffectingCost}</p>
                  {estimate.treatment.typicalDuration && (
                    <p className="pt-1 text-[#334155]"><strong>Typical Duration:</strong> {estimate.treatment.typicalDuration}</p>
                  )}
                </div>
              )}
              <Link
                to={category ? `/hospitals?type=${encodeURIComponent(category)}` : '/hospitals'}
                className="hn-btn-secondary w-full text-xs"
              >
                Discover Relevant Hospitals <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Itemized Breakdowns */}
            <div className="lg:col-span-7 space-y-4">
              {estimate.matchingRecords.map((rec) => (
                <div key={rec.id} className="hn-card overflow-hidden">
                  <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#0F172A]">
                        {HOSPITAL_TYPE_LABELS[rec.hospitalCategory] || rec.hospitalCategory}
                        {rec.hospitalName ? ` · ${rec.hospitalName}` : ''}
                      </p>
                      <p className="text-[11px] text-[#64748B]">
                        Source: {rec.dataSource} · Updated: {formatDate(rec.lastUpdatedDate)}
                      </p>
                    </div>
                    <VerificationBadge status={rec.verificationStatus} />
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-white text-[#64748B] border-b border-[#E2E8F0]">
                        <tr>
                          <th className="px-5 py-2.5 font-semibold">Expense Category</th>
                          <th className="px-3 py-2.5 font-semibold">Item</th>
                          <th className="px-3 py-2.5 font-semibold text-right">Min</th>
                          <th className="px-3 py-2.5 font-semibold text-right">Avg</th>
                          <th className="px-5 py-2.5 font-semibold text-right">Max</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0]">
                        {rec.items.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="px-5 py-4 text-[#64748B]">Aggregate estimate only (no itemized breakdown recorded).</td>
                          </tr>
                        ) : (
                          rec.items.map((item) => (
                            <tr key={item.id} className="hover:bg-[#F8FAFC]">
                              <td className="px-5 py-2.5 font-medium text-[#334155]">{COST_ITEM_CATEGORY_LABELS[item.category] || item.category}</td>
                              <td className="px-3 py-2.5 text-[#475569]">{item.itemName}</td>
                              <td className="px-3 py-2.5 text-right text-[#475569] tabular-nums">{formatINR(item.minAmount)}</td>
                              <td className="px-3 py-2.5 text-right font-semibold text-[#0F172A] tabular-nums">{formatINR(item.avgAmount)}</td>
                              <td className="px-5 py-2.5 text-right text-[#475569] tabular-nums">{formatINR(item.maxAmount)}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                      <tfoot className="bg-[#F0FDFA] font-bold text-[#0F172A] border-t border-[#CCFBF1]">
                        <tr>
                          <td colSpan={2} className="px-5 py-2.5">Total Indicative Range ({rec.currency})</td>
                          <td className="px-3 py-2.5 text-right text-[#0F766E] tabular-nums">{formatINR(rec.minCost)}</td>
                          <td className="px-3 py-2.5 text-right text-[#0B2336] tabular-nums">{formatINR(rec.avgCost)}</td>
                          <td className="px-5 py-2.5 text-right text-[#0369A1] tabular-nums">{formatINR(rec.maxCost)}</td>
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
