import React, { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Building2,
  Check,
  Clock,
  GitCompareArrows,
  MapPin,
  Phone,
  Plus,
  Search,
  Siren,
  X,
} from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useCompare } from '../../context/CompareContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import {
  EmptyState,
  LoadingState,
  MapSkeleton,
  PageHeader,
  VerificationBadge,
} from '../../components/UI.jsx';
import { formatDate, formatINR, HOSPITAL_TYPE_LABELS } from '../../utils/format.js';

const HospitalMap = lazy(() => import('../../components/HospitalMap.jsx'));

export default function HospitalDiscoveryPage() {
  const { selectedIds, toggleHospital } = useCompare();
  const toast = useToast();
  const [searchParams] = useSearchParams();

  const [filtersMeta, setFiltersMeta] = useState({ cities: ['Bhopal'], areas: [], hospitalSpecialties: [], hospitalTypes: [] });
  const [query, setQuery] = useState(() => ({
    q: searchParams.get('q') || '',
    city: searchParams.get('city') || 'Bhopal',
    area: searchParams.get('area') || '',
    type: searchParams.get('type') || '',
    specialty: searchParams.get('specialty') || '',
    emergencyOnly: searchParams.get('emergencyOnly') === 'true',
  }));
  const [hospitals, setHospitals] = useState([]);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);

  const search = async (qState = query) => {
    setLoading(true);
    try {
      const params = {};
      if (qState.q) params.q = qState.q;
      if (qState.city) params.city = qState.city;
      if (qState.area) params.area = qState.area;
      if (qState.type) params.type = qState.type;
      if (qState.specialty) params.specialty = qState.specialty;
      if (qState.emergencyOnly) params.emergencyOnly = true;
      const res = await api.get('/hospitals', { params });
      setHospitals(res.data);
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api.get('/public/filters').then((r) => setFiltersMeta(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    const nextQuery = {
      q: searchParams.get('q') || '',
      city: searchParams.get('city') || 'Bhopal',
      area: searchParams.get('area') || '',
      type: searchParams.get('type') || '',
      specialty: searchParams.get('specialty') || '',
      emergencyOnly: searchParams.get('emergencyOnly') === 'true',
    };
    setQuery(nextQuery);
    search(nextQuery);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams.toString()]);

  const handleSelectHospital = async (h) => {
    setSelected(h);
    setDetail(null);
    try {
      const res = await api.get(`/hospitals/${h.id}`);
      setDetail(res.data);
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const handleCompareClick = (id, e) => {
    e?.stopPropagation();
    const result = toggleHospital(id);
    if (result === 'ADDED') toast.success('Added to hospital comparison.');
    if (result === 'REMOVED') toast.info('Removed from comparison.');
    if (result === 'LIMIT') toast.error('You can compare up to 4 hospitals at a time.');
  };

  return (
    <div className="space-y-6 fade-in">
      <PageHeader
        title="Hospitals in Bhopal"
        subtitle="Filter facilities by name, neighborhood, specialty, or hospital type on the map."
        note="Map pins mark approximate neighborhood centers (sample data, no fabricated contact numbers or ratings)."
        actions={
          selectedIds.length > 0 && (
            <Link to="/compare" className="hn-btn-primary text-xs">
              <GitCompareArrows className="h-4 w-4" /> Compare ({selectedIds.length})
            </Link>
          )
        }
      />

      {/* Flat Filter Bar */}
      <form
        onSubmit={(e) => { e.preventDefault(); search(); }}
        className="pb-5 border-b border-line grid gap-3 sm:grid-cols-2 lg:grid-cols-6 items-end"
      >
        <div className="lg:col-span-2">
          <label className="hn-label" htmlFor="hosp-q">Search hospital or area</label>
          <div className="relative">
            <Search className="h-4 w-4 text-ink-muted absolute left-3 top-2.5" />
            <input id="hosp-q" className="hn-input pl-9" placeholder="e.g., Arera Colony, Cardiac..."
              value={query.q} onChange={(e) => setQuery({ ...query, q: e.target.value })} />
          </div>
        </div>
        <div>
          <label className="hn-label" htmlFor="hosp-area">Area</label>
          <select id="hosp-area" className="hn-input" value={query.area} onChange={(e) => setQuery({ ...query, area: e.target.value })}>
            <option value="">All areas</option>
            {filtersMeta.areas.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        <div>
          <label className="hn-label" htmlFor="hosp-type">Hospital type</label>
          <select id="hosp-type" className="hn-input" value={query.type} onChange={(e) => setQuery({ ...query, type: e.target.value })}>
            <option value="">All types</option>
            {Object.entries(HOSPITAL_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div>
          <label className="hn-label" htmlFor="hosp-spec">Specialty</label>
          <select id="hosp-spec" className="hn-input" value={query.specialty} onChange={(e) => setQuery({ ...query, specialty: e.target.value })}>
            <option value="">All specialties</option>
            {filtersMeta.hospitalSpecialties.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-ink-secondary cursor-pointer">
            <input type="checkbox" checked={query.emergencyOnly}
              onChange={(e) => setQuery({ ...query, emergencyOnly: e.target.checked })}
              className="rounded border-line-strong text-brand-700 focus:ring-brand-700" />
            24×7 / Emergency only
          </label>
          <button type="submit" className="hn-btn-primary py-2 text-xs w-full">Apply filters</button>
        </div>
      </form>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Hairline List */}
        <div className="lg:col-span-5 max-h-[560px] overflow-y-auto pr-1">
          {loading ? (
            <LoadingState message="Searching facilities..." />
          ) : hospitals.length === 0 ? (
            <EmptyState icon={Building2} title="No matching hospitals" description="Try clearing one of the filters to view more Bhopal records." />
          ) : (
            <div className="divide-y divide-line border-b border-line">
              {hospitals.map((h) => {
                const inCompare = selectedIds.includes(h.id);
                const isSelected = selected?.id === h.id;
                return (
                  <div
                    key={h.id}
                    onClick={() => handleSelectHospital(h)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => e.key === 'Enter' && handleSelectHospital(h)}
                    className={`py-4 px-3 -mx-1 cursor-pointer transition space-y-2 border-l-2 ${
                      isSelected
                        ? 'border-brand-700 bg-brand-50/60'
                        : 'border-transparent hover:bg-subtle/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[11px] font-medium text-brand-700">
                          {HOSPITAL_TYPE_LABELS[h.hospitalType] || h.hospitalType}
                        </span>
                        <h3 className="text-sm font-semibold text-ink leading-snug">{h.name}</h3>
                      </div>
                      <VerificationBadge status={h.verificationStatus} subtle />
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-ink-secondary">
                      <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-ink-muted" /> {h.area}, {h.city}</span>
                      {h.emergencyAvailable && (
                        <span className="inline-flex items-center gap-1 text-rose-700 font-medium"><Siren className="h-3.5 w-3.5" /> Emergency</span>
                      )}
                      {h.open24x7 && (
                        <span className="inline-flex items-center gap-1 text-brand-700"><Clock className="h-3.5 w-3.5" /> 24×7</span>
                      )}
                    </div>
                    {(h.specialties || []).length > 0 && (
                      <p className="text-[11px] text-ink-muted leading-relaxed">
                        {h.specialties.slice(0, 4).join(' · ')}
                        {h.specialties.length > 4 ? ` · +${h.specialties.length - 4} more` : ''}
                      </p>
                    )}
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-ink-muted">{h.phone || 'No contact recorded'}</span>
                      <button
                        type="button"
                        onClick={(e) => handleCompareClick(h.id, e)}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                          inCompare
                            ? 'bg-brand-700 text-white'
                            : 'border border-line-strong bg-surface text-ink-secondary hover:border-brand-700/50 hover:text-brand-700'
                        }`}
                      >
                        {inCompare ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                        {inCompare ? 'Selected' : 'Compare'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Map & Detail Panel */}
        <div className="lg:col-span-7 space-y-5">
          <Suspense fallback={<MapSkeleton />}>
            <HospitalMap hospitals={hospitals} selectedHospital={selected} onSelect={handleSelectHospital} />
          </Suspense>

          {selected && (
            <div className="pt-5 border-t border-line space-y-4 fade-in">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <VerificationBadge status={selected.verificationStatus} subtle />
                    <span className="text-xs font-medium text-brand-700">{HOSPITAL_TYPE_LABELS[selected.hospitalType]}</span>
                  </div>
                  <h2 className="font-serif text-2xl font-medium text-ink">{selected.name}</h2>
                  <p className="text-xs text-ink-muted mt-0.5">{selected.address}</p>
                </div>
                <button onClick={() => setSelected(null)} className="p-1.5 rounded-md text-ink-muted hover:bg-subtle" aria-label="Close hospital details">
                  <X className="h-4 w-4" />
                </button>
              </div>

              {selected.description && <p className="text-sm text-ink-secondary leading-relaxed">{selected.description}</p>}

              <div className="grid gap-5 sm:grid-cols-2 text-xs pt-2 border-t border-line">
                <div className="space-y-1.5">
                  <p className="font-semibold text-ink">Contact &amp; availability</p>
                  <p className="flex items-center gap-1.5 text-ink-secondary"><Phone className="h-3.5 w-3.5 text-ink-muted" /> {selected.phone || 'Not available'}</p>
                  <p className="text-ink-secondary">Emergency: <strong>{selected.emergencyAvailable ? 'Yes' : 'Not listed'}</strong> · 24×7: <strong>{selected.open24x7 ? 'Yes' : 'No'}</strong></p>
                  <p className="text-ink-muted">Updated: {formatDate(selected.lastVerifiedAt)}</p>
                </div>
                <div className="space-y-1.5">
                  <p className="font-semibold text-ink">Available facilities</p>
                  <p className="text-ink-secondary leading-relaxed">
                    {(selected.facilities || []).join(' · ') || 'Not listed'}
                  </p>
                </div>
              </div>

              {detail?.doctors?.length > 0 && (
                <div className="pt-3 border-t border-line">
                  <p className="text-xs font-semibold text-ink mb-2">Linked doctor profiles (sample)</p>
                  <div className="grid gap-3 sm:grid-cols-2 text-xs">
                    {detail.doctors.map((d) => (
                      <div key={d.id} className="pb-2 border-b border-line">
                        <p className="font-medium text-ink">{d.fullName}</p>
                        <p className="text-ink-muted tabular-nums">{d.specialty} · {formatINR(d.consultationFeeMin)}–{formatINR(d.consultationFeeMax)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {detail?.sampleCostRecords?.length > 0 && (
                <div className="pt-3 border-t border-line">
                  <p className="text-xs font-semibold text-ink mb-2">Indicative cost ranges (not quotes)</p>
                  <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-ink-secondary tabular-nums">
                    {detail.sampleCostRecords.slice(0, 4).map((c) => (
                      <span key={c.id}>
                        <strong className="text-ink font-medium">{c.treatmentName}:</strong> {formatINR(c.minCost)}–{formatINR(c.maxCost)}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
