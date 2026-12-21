import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import { LoadingState, Modal, PageHeader, VerificationBadge } from '../../components/UI.jsx';

const EMPTY = {
  hospitalId: '', fullName: '', specialty: '', qualifications: '', experienceYears: '',
  languagesSpoken: 'Hindi, English', consultationFeeMin: '', consultationFeeMax: '',
  availabilitySchedule: '', contactInfo: '', bio: '', verificationStatus: 'PENDING_REVIEW',
  dataSource: 'Admin Entry', active: true,
};

export default function AdminDoctorsPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY);

  const load = async () => {
    setLoading(true);
    try {
      const [dRes, hRes] = await Promise.all([api.get('/admin/doctors'), api.get('/admin/hospitals')]);
      setItems(dRes.data);
      setHospitals(hRes.data);
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  const openEdit = (d) => {
    setEditingId(d.id);
    setForm({
      ...EMPTY, ...d,
      hospitalId: d.hospitalId ?? '',
      experienceYears: d.experienceYears ?? '',
      consultationFeeMin: d.consultationFeeMin ?? '',
      consultationFeeMax: d.consultationFeeMax ?? '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = {
      hospitalId: form.hospitalId ? Number(form.hospitalId) : null,
      fullName: form.fullName,
      specialty: form.specialty,
      qualifications: form.qualifications,
      experienceYears: form.experienceYears !== '' ? Number(form.experienceYears) : null,
      languagesSpoken: form.languagesSpoken,
      consultationFeeMin: form.consultationFeeMin !== '' ? Number(form.consultationFeeMin) : null,
      consultationFeeMax: form.consultationFeeMax !== '' ? Number(form.consultationFeeMax) : null,
      availabilitySchedule: form.availabilitySchedule,
      contactInfo: form.contactInfo,
      bio: form.bio,
      verificationStatus: form.verificationStatus,
      dataSource: form.dataSource,
      active: Boolean(form.active),
    };
    try {
      if (editingId) {
        await api.put(`/admin/doctors/${editingId}`, payload);
        toast.success('Doctor updated.');
      } else {
        await api.post('/admin/doctors', payload);
        toast.success('Doctor created.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this doctor profile?')) return;
    try {
      await api.delete(`/admin/doctors/${id}`);
      toast.success('Doctor deleted.');
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <div className="space-y-5 fade-in">
      <PageHeader
        title="Doctor Management"
        subtitle="Manage linked physician profiles and their verification status."
        actions={<button onClick={() => { setEditingId(null); setForm(EMPTY); setModalOpen(true); }} className="hn-btn-primary text-xs py-2"><Plus className="h-4 w-4" /> Add Doctor</button>}
      />

      {loading ? <LoadingState /> : (
        <div className="hn-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-subtle/60 border-b border-line text-ink-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Name</th>
                  <th className="px-3 py-3 font-medium">Specialty</th>
                  <th className="px-3 py-3 font-medium">Hospital</th>
                  <th className="px-3 py-3 font-medium">Verification</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((d) => (
                  <tr key={d.id} className="hover:bg-subtle/40 transition">
                    <td className="px-5 py-3 font-semibold text-ink">{d.fullName}</td>
                    <td className="px-3 py-3 text-ink-secondary">{d.specialty}</td>
                    <td className="px-3 py-3 text-ink-secondary">{d.hospitalName || '—'}</td>
                    <td className="px-3 py-3"><VerificationBadge status={d.verificationStatus} subtle /></td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <button onClick={() => openEdit(d)} className="p-1.5 text-ink-muted hover:text-brand-700"><Pencil className="h-4 w-4" /></button>
                      <button onClick={() => handleDelete(d.id)} className="p-1.5 text-ink-muted hover:text-rose-700"><Trash2 className="h-4 w-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Doctor' : 'Add Doctor'} size="lg">
        <form onSubmit={handleSave} className="grid gap-3 sm:grid-cols-2">
          <div><label className="hn-label">Full Name</label><input required className="hn-input" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></div>
          <div><label className="hn-label">Specialty</label><input required className="hn-input" value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value })} /></div>
          <div><label className="hn-label">Hospital</label>
            <select className="hn-input" value={form.hospitalId} onChange={(e) => setForm({ ...form, hospitalId: e.target.value })}>
              <option value="">Independent / Unlinked</option>
              {hospitals.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
            </select>
          </div>
          <div><label className="hn-label">Verification</label>
            <select className="hn-input" value={form.verificationStatus} onChange={(e) => setForm({ ...form, verificationStatus: e.target.value })}>
              <option value="SAMPLE_DEMO">Sample Demo</option>
              <option value="PENDING_REVIEW">Pending Review</option>
              <option value="VERIFIED">Verified</option>
            </select>
          </div>
          <div><label className="hn-label">Qualifications</label><input className="hn-input" value={form.qualifications} onChange={(e) => setForm({ ...form, qualifications: e.target.value })} /></div>
          <div><label className="hn-label">Languages</label><input className="hn-input" value={form.languagesSpoken} onChange={(e) => setForm({ ...form, languagesSpoken: e.target.value })} /></div>
          <div><label className="hn-label">Fee Min (INR)</label><input type="number" className="hn-input" value={form.consultationFeeMin} onChange={(e) => setForm({ ...form, consultationFeeMin: e.target.value })} /></div>
          <div><label className="hn-label">Fee Max (INR)</label><input type="number" className="hn-input" value={form.consultationFeeMax} onChange={(e) => setForm({ ...form, consultationFeeMax: e.target.value })} /></div>
          <div><label className="hn-label">Availability Schedule</label><input className="hn-input" value={form.availabilitySchedule} onChange={(e) => setForm({ ...form, availabilitySchedule: e.target.value })} /></div>
          <div><label className="hn-label">Data Source</label><input className="hn-input" value={form.dataSource} onChange={(e) => setForm({ ...form, dataSource: e.target.value })} /></div>
          <div className="sm:col-span-2"><label className="hn-label">Bio</label><textarea rows={2} className="hn-input" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} /></div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="hn-btn-secondary">Cancel</button>
            <button type="submit" className="hn-btn-primary">Save Doctor</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
