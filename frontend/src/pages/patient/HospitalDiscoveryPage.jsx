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
  DisclaimerBanner,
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
  const [mobileView, setMobileView] = useState('list');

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
    <div className="space-y-5 fade-in">
      <PageHeader
        eyebrow="Interactive Directory"
        title="Hospital Discovery — Bhopal"
        subtitle="Search facilities by name, neighborhood, specialty, or hospital category using the OpenStreetMap directory."
        actions={
          selectedIds.length > 0 && (
            <Link to="/compare" className="hn-btn-primary text-xs py-2">
              <GitCompareArrows className="h-4 w-4" /> Compare Selected ({selectedIds.length})
            </Link>
          )
        }
      />

      <DisclaimerBanner variant="info" title="Sample Directory Disclosure">
        Hospital markers show <strong>approximate neighborhood centers in Bhopal</strong> for demonstration only. Records are tagged <code>SAMPLE_DEMO</code> and do not contain fabricated real-world contact numbers or ratings.
      </DisclaimerBanner>

      {/* Filters */}
      <form
        onSubmit={(e) => { e.preventDefault(); search(); }}
        className="hn-card p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6 items-end"
      >
        <div className="lg:col-span-2">
          <label className="hn-label" htmlFor="hosp-q">Search Hospital or Area</label>
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
            <input id="hosp-q" className="hn-input pl-9" placeholder="e.g., Arera Colony, Cardiac..."
              value={query.q} onChange={(e) => setQuery({ ...query, q: e.target.value })} />
          </div>
        </div>
        <div>
          <label className="hn-label" htmlFor="hosp-area">Area</label>
          <select id="hosp-area" className="hn-input" value={query.area} onChange={(e) => setQuery({ ...query, area: e.target.value })}>
            <option value="">All Areas</option>
            {filtersMeta.areas.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        <div>
          <label className="hn-label" htmlFor="hosp-type">Hospital Type</label>
          <select id="hosp-type" className="hn-input" value={query.type} onChange={(e) => setQuery({ ...query, type: e.target.value })}>
            <option value="">All Types</option>
            {Object.entries(HOSPITAL_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div>
          <label className="hn-label" htmlFor="hosp-spec">Specialty</label>
          <select id="hosp-spec" className="hn-input" value={query.specialty} onChange={(e) => setQuery({ ...query, specialty: e.target.value })}>
            <option value="">All Specialties</option>
            {filtersMeta.hospitalSpecialties.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input type="checkbox" checked={query.emergencyOnly}
              onChange={(e) => setQuery({ ...query, emergencyOnly: e.target.checked })}
              className="rounded border-slate-300 text-brand-600 focus:ring-brand-500" />
            24x7 / Emergency Only
          </label>
          <button type="submit" className="hn-btn-primary py-2 text-xs w-full">Apply Filters</button>
        </div>
      </form>

      {/* Mobile List / Map Toggle */}
      <div className="lg:hidden flex rounded-xl border border-[#E2E8F0] bg-white p-1 gap-1">
        <button
          type="button"
          onClick={() => setMobileView('list')}
          className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
            mobileView === 'list' ? 'bg-[#0D9488] text-white' : 'text-[#475569] hover:bg-slate-50'
          }`}
        >
          List View ({hospitals.length})
        </button>
        <button
          type="button"
          onClick={() => setMobileView('map')}
          className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
            mobileView === 'map' ? 'bg-[#0D9488] text-white' : 'text-[#475569] hover:bg-slate-50'
          }`}
        >
          Map View
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-12 items-start">
        {/* List */}
        <div className={`lg:col-span-5 space-y-3 lg:max-h-[620px] lg:overflow-y-auto pr-0.5 ${mobileView === 'map' ? 'hidden lg:block' : 'block'}`}>
          {loading ? (
            <LoadingState message="Searching facilities..." />
          ) : hospitals.length === 0 ? (
            <EmptyState icon={Building2} title="No matching hospitals" description="Try clearing one of the filters to view more Bhopal sample records." />
          ) : (
            hospitals.map((h) => {
              const inCompare = selectedIds.includes(h.id);
              const isSelected = selected?.id === h.id;
              return (
                <div
                  key={h.id}
                  className={`hn-card p-4 transition space-y-2.5 ${
                    isSelected ? 'border-[#0D9488] ring-2 ring-[#0D9488]/15' : 'hover:border-[#0D9488]/40'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => { handleSelectHospital(h); setMobileView('map'); }}
                    className="w-full text-left space-y-2 focus:outline-none focus:ring-2 focus:ring-[#0D9488]/30 rounded-lg"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-[#0D9488]">
                          {HOSPITAL_TYPE_LABELS[h.hospitalType] || h.hospitalType}
                        </span>
                        <h3 className="text-sm font-bold text-[#0F172A] leading-snug">{h.name}</h3>
                      </div>
                      <VerificationBadge status={h.verificationStatus} />
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
                      <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-[#94A3B8]" /> {h.area}, {h.city}</span>
                      {h.emergencyAvailable && (
                        <span className="inline-flex items-center gap-1 text-[#DC2626] font-semibold"><Siren className="h-3.5 w-3.5" /> Emergency</span>
                      )}
                      {h.open24x7 && (
                        <span className="inline-flex items-center gap-1 text-[#047857] font-medium"><Clock className="h-3.5 w-3.5" /> 24×7</span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(h.specialties || []).slice(0, 4).map((s) => (
                        <span key={s} className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-[#334155]">{s}</span>
                      ))}
                      {(h.specialties || []).length > 4 && (
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-[#64748B]">+{h.specialties.length - 4} more</span>
                      )}
                    </div>
                  </button>
                  <div className="flex items-center justify-between pt-2 border-t border-[#E2E8F0]">
                    <span className="text-[11px] text-[#64748B] truncate pr-2">{h.phone || 'No contact recorded'}</span>
                    <button
                      type="button"
                      onClick={(e) => handleCompareClick(h.id, e)}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                        inCompare ? 'bg-[#0D9488] text-white' : 'bg-[#F1F5F9] text-[#334155] hover:bg-[#F0FDFA] hover:text-[#0F766E]'
                      }`}
                    >
                      {inCompare ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                      {inCompare ? 'Selected' : 'Add to Compare'}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Map & Detail Panel */}
        <div className={`lg:col-span-7 space-y-4 ${mobileView === 'list' ? 'hidden lg:block' : 'block'}`}>
          <Suspense fallback={<MapSkeleton />}>
            <HospitalMap hospitals={hospitals} selectedHospital={selected} onSelect={handleSelectHospital} />
          </Suspense>

          {selected && (
            <div className="hn-card p-5 space-y-4 fade-in">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <VerificationBadge status={selected.verificationStatus} />
                    <span className="text-xs font-semibold text-brand-700">{HOSPITAL_TYPE_LABELS[selected.hospitalType]}</span>
                  </div>
                  <h2 className="text-lg font-bold text-slate-900">{selected.name}</h2>
                  <p className="text-xs text-slate-500 mt-0.5">{selected.address}</p>
                </div>
                <button onClick={() => setSelected(null)} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100">
                  <X className="h-4 w-4" />
                </button>
              </div>

              {selected.description && <p className="text-sm text-slate-600 leading-relaxed">{selected.description}</p>}

              <div className="grid gap-3 sm:grid-cols-2 text-xs">
                <div className="rounded-xl bg-slate-50 p-3 space-y-1.5">
                  <p className="font-bold text-slate-800">Contact & Availability</p>
                  <p className="flex items-center gap-1.5 text-slate-600"><Phone className="h-3.5 w-3.5" /> {selected.phone || 'Not available'}</p>
                  <p className="text-slate-600">Emergency: <strong>{selected.emergencyAvailable ? 'Yes' : 'Not listed'}</strong> · 24×7: <strong>{selected.open24x7 ? 'Yes' : 'No'}</strong></p>
                  <p className="text-slate-500">Updated: {formatDate(selected.lastVerifiedAt)}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 space-y-1.5">
                  <p className="font-bold text-slate-800">Available Facilities</p>
                  <div className="flex flex-wrap gap-1">
                    {(selected.facilities || []).map((f) => (
                      <span key={f} className="rounded-md bg-white border border-slate-200 px-2 py-0.5 text-[11px] text-slate-700">{f}</span>
                    ))}
                  </div>
                </div>
              </div>

              {detail?.doctors?.length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">Linked Sample Doctor Profiles</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {detail.doctors.map((d) => (
                      <div key={d.id} className="rounded-xl border border-slate-200 p-2.5 text-xs">
                        <p className="font-semibold text-slate-900">{d.fullName}</p>
                        <p className="text-slate-500">{d.specialty} · {formatINR(d.consultationFeeMin)}–{formatINR(d.consultationFeeMax)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {detail?.sampleCostRecords?.length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">Indicative Cost Records (Not Guaranteed Quotes)</p>
                  <div className="flex flex-wrap gap-2">
                    {detail.sampleCostRecords.slice(0, 4).map((c) => (
                      <span key={c.id} className="rounded-lg bg-brand-50 border border-brand-200 px-2.5 py-1.5 text-xs text-brand-900">
                        <strong>{c.treatmentName}:</strong> {formatINR(c.minCost)}–{formatINR(c.maxCost)}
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
