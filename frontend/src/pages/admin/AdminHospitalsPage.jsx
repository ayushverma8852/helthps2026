import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import { LoadingState, Modal, PageHeader, VerificationBadge } from '../../components/UI.jsx';
import { HOSPITAL_TYPE_LABELS } from '../../utils/format.js';

const EMPTY = {
  name: '', hospitalType: 'PRIVATE', city: 'Bhopal', area: '', address: '',
  latitude: '23.2329', longitude: '77.4195', phone: '', email: '', website: '',
  emergencyAvailable: false, open24x7: false, specialtiesText: '', facilitiesText: '',
  description: '', verificationStatus: 'PENDING_REVIEW', dataSource: 'Admin Entry', active: true,
};

export default function AdminHospitalsPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY);

  const load = () => {
    setLoading(true);
    api.get('/admin/hospitals')
      .then((res) => setItems(res.data))
      .catch((err) => toast.error(getApiError(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  const openNew = () => { setEditingId(null); setForm(EMPTY); setModalOpen(true); };
  const openEdit = (h) => {
    setEditingId(h.id);
    setForm({
      ...h,
      latitude: h.latitude ?? '',
      longitude: h.longitude ?? '',
      phone: h.phone || '',
      email: h.email || '',
      website: h.website || '',
      specialtiesText: (h.specialties || []).join(', '),
      facilitiesText: (h.facilities || []).join(', '),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = {
      name: form.name,
      hospitalType: form.hospitalType,
      city: form.city,
      area: form.area,
      address: form.address,
      latitude: form.latitude !== '' ? Number(form.latitude) : null,
      longitude: form.longitude !== '' ? Number(form.longitude) : null,
      phone: form.phone,
      email: form.email,
      website: form.website,
      emergencyAvailable: Boolean(form.emergencyAvailable),
      open24x7: Boolean(form.open24x7),
      specialties: form.specialtiesText.split(',').map((s) => s.trim()).filter(Boolean),
      facilities: form.facilitiesText.split(',').map((s) => s.trim()).filter(Boolean),
      description: form.description,
      verificationStatus: form.verificationStatus,
      dataSource: form.dataSource,
      active: Boolean(form.active),
    };
    try {
      if (editingId) {
        await api.put(`/admin/hospitals/${editingId}`, payload);
        toast.success('Hospital updated.');
      } else {
        await api.post('/admin/hospitals', payload);
        toast.success('Hospital created.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this hospital record?')) return;
    try {
      await api.delete(`/admin/hospitals/${id}`);
      toast.success('Hospital deleted.');
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <div className="space-y-5 fade-in">
      <PageHeader
        title="Hospital Management"
        subtitle="Add, edit, delete, and verify directory records shown in Bhopal Discovery and Comparison."
        actions={<button onClick={openNew} className="hn-btn-primary text-xs py-2"><Plus className="h-4 w-4" /> Add Hospital</button>}
      />

      {loading ? <LoadingState /> : (
        <div className="hn-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-subtle/60 border-b border-line text-ink-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Name</th>
                  <th className="px-3 py-3 font-medium">Type</th>
                  <th className="px-3 py-3 font-medium">Location</th>
                  <th className="px-3 py-3 font-medium">Verification</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((h) => (
                  <tr key={h.id} className="hover:bg-subtle/40 transition">
                    <td className="px-5 py-3 font-semibold text-ink">{h.name}</td>
                    <td className="px-3 py-3 text-ink-secondary">{HOSPITAL_TYPE_LABELS[h.hospitalType]}</td>
                    <td className="px-3 py-3 text-ink-secondary">{h.area ? `${h.area}, ` : ''}{h.city}</td>
                    <td className="px-3 py-3"><VerificationBadge status={h.verificationStatus} subtle /></td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <button onClick={() => openEdit(h)} className="p-1.5 text-ink-muted hover:text-brand-700"><Pencil className="h-4 w-4" /></button>
                      <button onClick={() => handleDelete(h.id)} className="p-1.5 text-ink-muted hover:text-rose-700"><Trash2 className="h-4 w-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Hospital' : 'Add Hospital'} size="lg">
        <form onSubmit={handleSave} className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className="hn-label">Name</label><input required className="hn-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className="hn-label">Type</label>
            <select className="hn-input" value={form.hospitalType} onChange={(e) => setForm({ ...form, hospitalType: e.target.value })}>
              {Object.entries(HOSPITAL_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div><label className="hn-label">Verification Status</label>
            <select className="hn-input" value={form.verificationStatus} onChange={(e) => setForm({ ...form, verificationStatus: e.target.value })}>
              <option value="SAMPLE_DEMO">Sample Demo</option>
              <option value="PENDING_REVIEW">Pending Review</option>
              <option value="VERIFIED">Verified</option>
            </select>
          </div>
          <div><label className="hn-label">City</label><input required className="hn-input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
          <div><label className="hn-label">Area</label><input className="hn-input" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} /></div>
          <div className="sm:col-span-2"><label className="hn-label">Address</label><input className="hn-input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
          <div><label className="hn-label">Latitude</label><input type="number" step="any" className="hn-input" value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} /></div>
          <div><label className="hn-label">Longitude</label><input type="number" step="any" className="hn-input" value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} /></div>
          <div><label className="hn-label">Phone</label><input className="hn-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div><label className="hn-label">Data Source</label><input required className="hn-input" value={form.dataSource} onChange={(e) => setForm({ ...form, dataSource: e.target.value })} /></div>
          <div className="sm:col-span-2"><label className="hn-label">Specialties (comma-separated)</label><input className="hn-input" value={form.specialtiesText} onChange={(e) => setForm({ ...form, specialtiesText: e.target.value })} /></div>
          <div className="sm:col-span-2"><label className="hn-label">Facilities (comma-separated)</label><input className="hn-input" value={form.facilitiesText} onChange={(e) => setForm({ ...form, facilitiesText: e.target.value })} /></div>
          <div className="sm:col-span-2"><label className="hn-label">Description</label><textarea rows={2} className="hn-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div className="sm:col-span-2 flex flex-wrap gap-5 text-xs font-medium">
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={form.emergencyAvailable} onChange={(e) => setForm({ ...form, emergencyAvailable: e.target.checked })} /> Emergency Available</label>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={form.open24x7} onChange={(e) => setForm({ ...form, open24x7: e.target.checked })} /> Open 24×7</label>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Active</label>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="hn-btn-secondary">Cancel</button>
            <button type="submit" className="hn-btn-primary">Save Hospital</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
