import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Building2, Clock, Languages, Search, Stethoscope } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import {
  EmptyState,
  LoadingState,
  Modal,
  PageHeader,
  VerificationBadge,
} from '../../components/UI.jsx';
import { formatINR, HOSPITAL_TYPE_LABELS } from '../../utils/format.js';

export default function DoctorDiscoveryPage() {
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const [filtersMeta, setFiltersMeta] = useState({ doctorSpecialties: [] });
  const [query, setQuery] = useState(() => ({
    q: searchParams.get('q') || '',
    specialty: searchParams.get('specialty') || '',
    hospitalType: searchParams.get('hospitalType') || '',
    language: searchParams.get('language') || '',
  }));
  const [doctors, setDoctors] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);

  const search = async (qState = query) => {
    setLoading(true);
    try {
      const params = {};
      if (qState.q) params.q = qState.q;
      if (qState.specialty) params.specialty = qState.specialty;
      if (qState.hospitalType) params.hospitalType = qState.hospitalType;
      if (qState.language) params.language = qState.language;
      const res = await api.get('/doctors', { params });
      setDoctors(res.data);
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
    const next = {
      q: searchParams.get('q') || '',
      specialty: searchParams.get('specialty') || '',
      hospitalType: searchParams.get('hospitalType') || '',
      language: searchParams.get('language') || '',
    };
    setQuery(next);
    search(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams.toString()]);

  return (
    <div className="space-y-6 fade-in">
      <PageHeader
        title="Doctors"
        subtitle="Browse physician profiles by specialty, hospital type, or spoken language."
        note="Initial profiles are sample demonstration records with no fabricated credentials, ratings, or phone numbers."
      />

      <form
        onSubmit={(e) => { e.preventDefault(); search(); }}
        className="pb-5 border-b border-line grid gap-3 sm:grid-cols-2 lg:grid-cols-6 items-end"
      >
        <div className="lg:col-span-2">
          <label className="hn-label" htmlFor="doc-q">Search name, specialty, or hospital</label>
          <div className="relative">
            <Search className="h-4 w-4 text-ink-muted absolute left-3 top-2.5" />
            <input id="doc-q" className="hn-input pl-9" placeholder="e.g., Cardiology, Pediatrics..."
              value={query.q} onChange={(e) => setQuery({ ...query, q: e.target.value })} />
          </div>
        </div>
        <div>
          <label className="hn-label" htmlFor="doc-spec">Specialty</label>
          <select id="doc-spec" className="hn-input" value={query.specialty} onChange={(e) => setQuery({ ...query, specialty: e.target.value })}>
            <option value="">All specialties</option>
            {filtersMeta.doctorSpecialties.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className="hn-label" htmlFor="doc-type">Hospital type</label>
          <select id="doc-type" className="hn-input" value={query.hospitalType} onChange={(e) => setQuery({ ...query, hospitalType: e.target.value })}>
            <option value="">All types</option>
            {Object.entries(HOSPITAL_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div>
          <label className="hn-label" htmlFor="doc-lang">Language</label>
          <select id="doc-lang" className="hn-input" value={query.language} onChange={(e) => setQuery({ ...query, language: e.target.value })}>
            <option value="">Any language</option>
            <option value="Hindi">Hindi</option>
            <option value="English">English</option>
          </select>
        </div>
        <button type="submit" className="hn-btn-primary py-2 text-xs">Search doctors</button>
      </form>

      {loading ? (
        <LoadingState message="Loading doctor directory..." />
      ) : doctors.length === 0 ? (
        <EmptyState icon={Stethoscope} title="No matching doctors found" description="Try broadening your search filters." />
      ) : (
        <div className="divide-y divide-line border-b border-line">
          {doctors.map((d) => (
            <div key={d.id} className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <h3 className="text-base font-semibold text-ink">{d.fullName}</h3>
                  <span className="text-xs font-medium text-brand-700">{d.specialty}</span>
                  <VerificationBadge status={d.verificationStatus} subtle />
                </div>
                <p className="text-xs text-ink-secondary">{d.qualifications || 'Qualifications not listed'}</p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
                  {d.hospitalName && (
                    <span className="inline-flex items-center gap-1"><Building2 className="h-3.5 w-3.5" /> {d.hospitalName}</span>
                  )}
                  {d.languagesSpoken && (
                    <span className="inline-flex items-center gap-1"><Languages className="h-3.5 w-3.5" /> {d.languagesSpoken}</span>
                  )}
                  {d.availabilitySchedule && (
                    <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {d.availabilitySchedule}</span>
                  )}
                </div>
              </div>

              <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                <div className="sm:text-right text-xs">
                  <span className="text-ink-muted block text-[11px]">Indicative fee</span>
                  <span className="font-semibold text-ink tabular-nums">
                    {formatINR(d.consultationFeeMin)} – {formatINR(d.consultationFeeMax)}
                  </span>
                </div>
                <button onClick={() => setSelected(d)} className="hn-btn-secondary py-1.5 px-3 text-xs">
                  View profile
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.fullName || 'Doctor profile'}
        subtitle={selected ? `${selected.specialty} · ${selected.hospitalName || 'Independent'}` : ''}
      >
        {selected && (
          <div className="space-y-4 text-sm text-ink-secondary">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <VerificationBadge status={selected.verificationStatus} subtle />
              {selected.hospitalType && (
                <span className="text-ink-secondary">{HOSPITAL_TYPE_LABELS[selected.hospitalType]}</span>
              )}
              {selected.experienceYears != null && (
                <span className="text-ink-muted">{selected.experienceYears} yrs (sample)</span>
              )}
            </div>
            <p className="leading-relaxed">{selected.bio}</p>
            <dl className="grid gap-3 sm:grid-cols-2 border-t border-line pt-4 text-xs">
              <div><dt className="text-ink-muted">Qualifications</dt><dd className="font-medium text-ink mt-0.5">{selected.qualifications || '—'}</dd></div>
              <div><dt className="text-ink-muted">Languages spoken</dt><dd className="font-medium text-ink mt-0.5">{selected.languagesSpoken || '—'}</dd></div>
              <div><dt className="text-ink-muted">Schedule</dt><dd className="font-medium text-ink mt-0.5">{selected.availabilitySchedule || '—'}</dd></div>
              <div><dt className="text-ink-muted">Contact info</dt><dd className="font-medium text-ink mt-0.5">{selected.contactInfo || 'Not available'}</dd></div>
              <div><dt className="text-ink-muted">Indicative consultation fee</dt><dd className="font-medium text-ink mt-0.5 tabular-nums">{formatINR(selected.consultationFeeMin)} – {formatINR(selected.consultationFeeMax)}</dd></div>
              <div><dt className="text-ink-muted">Data source</dt><dd className="font-medium text-ink mt-0.5">{selected.dataSource}</dd></div>
            </dl>
          </div>
        )}
      </Modal>
    </div>
  );
}
