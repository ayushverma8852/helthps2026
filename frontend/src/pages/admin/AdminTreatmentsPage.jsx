import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import { LoadingState, Modal, PageHeader } from '../../components/UI.jsx';

const EMPTY = {
  name: '', category: 'Diagnostics', specialty: '', description: '', typicalDuration: '', factorsAffectingCost: '', active: true,
};

export default function AdminTreatmentsPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY);

  const load = () => {
    setLoading(true);
    api.get('/admin/treatments')
      .then((res) => setItems(res.data))
      .catch((err) => toast.error(getApiError(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/admin/treatments/${editingId}`, form);
        toast.success('Treatment updated.');
      } else {
        await api.post('/admin/treatments', form);
        toast.success('Treatment created.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this treatment and its associated cost records?')) return;
    try {
      await api.delete(`/admin/treatments/${id}`);
      toast.success('Treatment deleted.');
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <div className="space-y-5 fade-in">
      <PageHeader
        title="Treatment Management"
        subtitle="Maintain medical treatments, diagnostic tests, and factors affecting indicative costs."
        actions={<button onClick={() => { setEditingId(null); setForm(EMPTY); setModalOpen(true); }} className="hn-btn-primary text-xs py-2"><Plus className="h-4 w-4" /> Add Treatment</button>}
      />

      {loading ? <LoadingState /> : (
        <div className="hn-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-100 text-slate-500">
                <tr>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-3 py-3">Category</th>
                  <th className="px-3 py-3">Specialty</th>
                  <th className="px-3 py-3">Typical Duration</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3 font-semibold text-slate-900">{t.name}</td>
                    <td className="px-3 py-3 text-slate-600">{t.category}</td>
                    <td className="px-3 py-3 text-slate-600">{t.specialty}</td>
                    <td className="px-3 py-3 text-slate-600">{t.typicalDuration || '—'}</td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <button onClick={() => { setEditingId(t.id); setForm(t); setModalOpen(true); }} className="p-1.5 text-slate-500 hover:text-brand-700"><Pencil className="h-4 w-4" /></button>
                      <button onClick={() => handleDelete(t.id)} className="p-1.5 text-slate-500 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Treatment' : 'Add Treatment'}>
        <form onSubmit={handleSave} className="space-y-3">
          <div><label className="hn-label">Treatment Name</label><input required className="hn-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="hn-label">Category</label><input required className="hn-input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
            <div><label className="hn-label">Specialty</label><input required className="hn-input" value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value })} /></div>
          </div>
          <div><label className="hn-label">Typical Duration</label><input className="hn-input" value={form.typicalDuration || ''} onChange={(e) => setForm({ ...form, typicalDuration: e.target.value })} /></div>
          <div><label className="hn-label">Description</label><textarea rows={2} className="hn-input" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div><label className="hn-label">Factors Affecting Cost</label><textarea rows={2} className="hn-input" value={form.factorsAffectingCost || ''} onChange={(e) => setForm({ ...form, factorsAffectingCost: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="hn-btn-secondary">Cancel</button>
            <button type="submit" className="hn-btn-primary">Save Treatment</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
