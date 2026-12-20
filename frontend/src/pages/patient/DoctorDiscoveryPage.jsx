import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Building2, Clock, Languages, Search, Stethoscope } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import {
  DisclaimerBanner,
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
    <div className="space-y-5 fade-in">
      <PageHeader
        title="Doctor Discovery"
        subtitle="Search sample physician profiles by specialty, hospital category, or spoken language."
      />

      <DisclaimerBanner variant="info" title="Sample Doctor Profile Notice">
        All initial profiles are labeled <code>SAMPLE_DEMO</code> and represent placeholder profiles—no real doctor credentials, ratings, or contact numbers are invented.
      </DisclaimerBanner>

      <form
        onSubmit={(e) => { e.preventDefault(); search(); }}
        className="hn-card p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6 items-end"
      >
        <div className="lg:col-span-2">
          <label className="hn-label" htmlFor="doc-q">Search Name, Specialty, or Hospital</label>
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
            <input id="doc-q" className="hn-input pl-9" placeholder="e.g., Cardiology, Pediatrics..."
              value={query.q} onChange={(e) => setQuery({ ...query, q: e.target.value })} />
          </div>
        </div>
        <div>
          <label className="hn-label" htmlFor="doc-spec">Specialty</label>
          <select id="doc-spec" className="hn-input" value={query.specialty} onChange={(e) => setQuery({ ...query, specialty: e.target.value })}>
            <option value="">All Specialties</option>
            {filtersMeta.doctorSpecialties.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className="hn-label" htmlFor="doc-type">Hospital Type</label>
          <select id="doc-type" className="hn-input" value={query.hospitalType} onChange={(e) => setQuery({ ...query, hospitalType: e.target.value })}>
            <option value="">All Types</option>
            {Object.entries(HOSPITAL_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div>
          <label className="hn-label" htmlFor="doc-lang">Language</label>
          <select id="doc-lang" className="hn-input" value={query.language} onChange={(e) => setQuery({ ...query, language: e.target.value })}>
            <option value="">Any Language</option>
            <option value="Hindi">Hindi</option>
            <option value="English">English</option>
          </select>
        </div>
        <button type="submit" className="hn-btn-primary">Search Doctors</button>
      </form>

      {loading ? (
        <LoadingState message="Loading doctor directory..." />
      ) : doctors.length === 0 ? (
        <EmptyState icon={Stethoscope} title="No matching doctors found" description="Try broadening your search filters." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {doctors.map((d) => (
            <div key={d.id} className="hn-card p-5 flex flex-col gap-3 hover:border-brand-300 transition">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-11 w-11 rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center shrink-0">
                    <Stethoscope className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 leading-snug truncate">{d.fullName}</h3>
                    <p className="text-xs font-semibold text-brand-700">{d.specialty}</p>
                  </div>
                </div>
                <VerificationBadge status={d.verificationStatus} />
              </div>

              <div className="space-y-1.5 text-xs text-slate-600 flex-1">
                <p>{d.qualifications || 'Qualifications not listed'}</p>
                {d.hospitalName && (
                  <p className="flex items-start gap-1.5"><Building2 className="h-3.5 w-3.5 mt-0.5 shrink-0 text-slate-400" /> {d.hospitalName}</p>
                )}
                {d.languagesSpoken && (
                  <p className="flex items-center gap-1.5"><Languages className="h-3.5 w-3.5 shrink-0 text-slate-400" /> {d.languagesSpoken}</p>
                )}
                {d.availabilitySchedule && (
                  <p className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" /> {d.availabilitySchedule}</p>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <div className="text-xs">
                  <span className="text-slate-500 block text-[11px]">Indicative Fee (Demo)</span>
                  <span className="font-bold text-slate-900">
                    {formatINR(d.consultationFeeMin)} – {formatINR(d.consultationFeeMax)}
                  </span>
                </div>
                <button onClick={() => setSelected(d)} className="hn-btn-secondary py-1.5 px-3 text-xs">
                  View Profile
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.fullName || 'Doctor Profile'}
        subtitle={selected ? `${selected.specialty} · ${selected.hospitalName || 'Independent'}` : ''}
      >
        {selected && (
          <div className="space-y-4 text-sm text-slate-700">
            <div className="flex flex-wrap items-center gap-2">
              <VerificationBadge status={selected.verificationStatus} />
              {selected.hospitalType && (
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                  {HOSPITAL_TYPE_LABELS[selected.hospitalType]}
                </span>
              )}
              {selected.experienceYears != null && (
                <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-800">
                  {selected.experienceYears} yrs (sample)
                </span>
              )}
            </div>
            <p className="leading-relaxed">{selected.bio}</p>
            <dl className="grid gap-3 sm:grid-cols-2 rounded-xl bg-slate-50 p-4 text-xs">
              <div><dt className="text-slate-500">Qualifications</dt><dd className="font-semibold text-slate-900 mt-0.5">{selected.qualifications || '—'}</dd></div>
              <div><dt className="text-slate-500">Languages Spoken</dt><dd className="font-semibold text-slate-900 mt-0.5">{selected.languagesSpoken || '—'}</dd></div>
              <div><dt className="text-slate-500">Schedule</dt><dd className="font-semibold text-slate-900 mt-0.5">{selected.availabilitySchedule || '—'}</dd></div>
              <div><dt className="text-slate-500">Contact Info</dt><dd className="font-semibold text-slate-900 mt-0.5">{selected.contactInfo || 'Not available'}</dd></div>
              <div><dt className="text-slate-500">Indicative Consultation Fee</dt><dd className="font-semibold text-slate-900 mt-0.5">{formatINR(selected.consultationFeeMin)} – {formatINR(selected.consultationFeeMax)}</dd></div>
              <div><dt className="text-slate-500">Data Source</dt><dd className="font-semibold text-slate-900 mt-0.5">{selected.dataSource}</dd></div>
            </dl>
          </div>
        )}
      </Modal>
    </div>
  );
}
