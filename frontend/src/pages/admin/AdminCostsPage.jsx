import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import { LoadingState, Modal, PageHeader, VerificationBadge } from '../../components/UI.jsx';
import {
  COST_ITEM_CATEGORY_LABELS,
  formatDate,
  formatINR,
  HOSPITAL_TYPE_LABELS,
} from '../../utils/format.js';

const EMPTY = {
  treatmentId: '', hospitalId: '', city: 'Bhopal', hospitalCategory: 'PRIVATE',
  minCost: '', avgCost: '', maxCost: '', currency: 'INR', costNotes: '',
  verificationStatus: 'PENDING_REVIEW', dataSource: 'Admin Indicative Entry',
  lastUpdatedDate: new Date().toISOString().slice(0, 10), items: [],
};

export default function AdminCostsPage() {
  const toast = useToast();
  const [records, setRecords] = useState([]);
  const [treatments, setTreatments] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY);

  const load = async () => {
    setLoading(true);
    try {
      const [cRes, tRes, hRes] = await Promise.all([
        api.get('/admin/costs'),
        api.get('/admin/treatments'),
        api.get('/admin/hospitals'),
      ]);
      setRecords(cRes.data);
      setTreatments(tRes.data);
      setHospitals(hRes.data);
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  const openNew = () => {
    setEditingId(null);
    setForm({ ...EMPTY, treatmentId: treatments[0]?.id ?? '' });
    setModalOpen(true);
  };

  const openEdit = (r) => {
    setEditingId(r.id);
    setForm({
      ...EMPTY, ...r,
      treatmentId: r.treatmentId ?? '',
      hospitalId: r.hospitalId ?? '',
      items: (r.items || []).map((i) => ({ ...i })),
    });
    setModalOpen(true);
  };

  const addLineItem = () => {
    setForm((prev) => ({
      ...prev,
      items: [...prev.items, { category: 'CONSULTATION', itemName: '', minAmount: 0, avgAmount: 0, maxAmount: 0, notes: '' }],
    }));
  };

  const updateLineItem = (idx, field, value) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((item, i) => (i === idx ? { ...item, [field]: value } : item)),
    }));
  };

  const removeLineItem = (idx) => {
    setForm((prev) => ({ ...prev, items: prev.items.filter((_, i) => i !== idx) }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = {
      treatmentId: Number(form.treatmentId),
      hospitalId: form.hospitalId ? Number(form.hospitalId) : null,
      city: form.city,
      hospitalCategory: form.hospitalCategory,
      minCost: Number(form.minCost),
      avgCost: Number(form.avgCost),
      maxCost: Number(form.maxCost),
      currency: form.currency || 'INR',
      costNotes: form.costNotes,
      verificationStatus: form.verificationStatus,
      dataSource: form.dataSource,
      lastUpdatedDate: form.lastUpdatedDate,
      items: form.items.filter((i) => i.itemName.trim()).map((i) => ({
        category: i.category,
        itemName: i.itemName,
        minAmount: Number(i.minAmount),
        avgAmount: Number(i.avgAmount),
        maxAmount: Number(i.maxAmount),
        notes: i.notes || '',
      })),
    };
    try {
      if (editingId) {
        await api.put(`/admin/costs/${editingId}`, payload);
        toast.success('Cost record updated.');
      } else {
        await api.post('/admin/costs', payload);
        toast.success('Cost record created.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this medical cost record?')) return;
    try {
      await api.delete(`/admin/costs/${id}`);
      toast.success('Cost record deleted.');
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <div className="space-y-5 fade-in">
      <PageHeader
        title="Medical Cost Records"
        subtitle="Manage database-driven indicative cost ranges, itemized expenses, sources, and verification labels."
        actions={<button onClick={openNew} className="hn-btn-primary text-xs py-2"><Plus className="h-4 w-4" /> Add Cost Record</button>}
      />

      {loading ? <LoadingState /> : (
        <div className="hn-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-subtle/60 border-b border-line text-ink-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Treatment</th>
                  <th className="px-3 py-3 font-medium">City / Category</th>
                  <th className="px-3 py-3 font-medium">Range (INR)</th>
                  <th className="px-3 py-3 font-medium">Verification</th>
                  <th className="px-3 py-3 font-medium">Updated</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {records.map((r) => (
                  <tr key={r.id} className="hover:bg-subtle/40 transition">
                    <td className="px-5 py-3 font-semibold text-ink">{r.treatmentName}</td>
                    <td className="px-3 py-3 text-ink-secondary">{r.city} · {HOSPITAL_TYPE_LABELS[r.hospitalCategory]}</td>
                    <td className="px-3 py-3 font-medium text-ink tabular-nums">{formatINR(r.minCost)} – {formatINR(r.maxCost)}</td>
                    <td className="px-3 py-3"><VerificationBadge status={r.verificationStatus} subtle /></td>
                    <td className="px-3 py-3 text-ink-muted tabular-nums">{formatDate(r.lastUpdatedDate)}</td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <button onClick={() => openEdit(r)} className="p-1.5 text-ink-muted hover:text-brand-700"><Pencil className="h-4 w-4" /></button>
                      <button onClick={() => handleDelete(r.id)} className="p-1.5 text-ink-muted hover:text-rose-700"><Trash2 className="h-4 w-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Cost Record' : 'Add Cost Record'} size="xl">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div><label className="hn-label">Treatment</label>
              <select required className="hn-input" value={form.treatmentId} onChange={(e) => setForm({ ...form, treatmentId: e.target.value })}>
                {treatments.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            <div><label className="hn-label">Hospital (Optional)</label>
              <select className="hn-input" value={form.hospitalId} onChange={(e) => setForm({ ...form, hospitalId: e.target.value })}>
                <option value="">Category-level estimate</option>
                {hospitals.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
              </select>
            </div>
            <div><label className="hn-label">Hospital Category</label>
              <select className="hn-input" value={form.hospitalCategory} onChange={(e) => setForm({ ...form, hospitalCategory: e.target.value })}>
                {Object.entries(HOSPITAL_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div><label className="hn-label">City</label><input required className="hn-input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
            <div><label className="hn-label">Verification Status</label>
              <select className="hn-input" value={form.verificationStatus} onChange={(e) => setForm({ ...form, verificationStatus: e.target.value })}>
                <option value="SAMPLE_DEMO">Sample Demo</option>
                <option value="PENDING_REVIEW">Pending Review</option>
                <option value="VERIFIED">Verified</option>
              </select>
            </div>
            <div><label className="hn-label">Last Updated Date</label><input type="date" className="hn-input" value={form.lastUpdatedDate} onChange={(e) => setForm({ ...form, lastUpdatedDate: e.target.value })} /></div>
            <div><label className="hn-label">Min Cost (INR)</label><input required type="number" min="0" className="hn-input" value={form.minCost} onChange={(e) => setForm({ ...form, minCost: e.target.value })} /></div>
            <div><label className="hn-label">Avg Cost (INR)</label><input required type="number" min="0" className="hn-input" value={form.avgCost} onChange={(e) => setForm({ ...form, avgCost: e.target.value })} /></div>
            <div><label className="hn-label">Max Cost (INR)</label><input required type="number" min="0" className="hn-input" value={form.maxCost} onChange={(e) => setForm({ ...form, maxCost: e.target.value })} /></div>
          </div>

          <div><label className="hn-label">Data Source Label</label><input required className="hn-input" value={form.dataSource} onChange={(e) => setForm({ ...form, dataSource: e.target.value })} /></div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-ink-secondary">Itemized Breakdown</p>
              <button type="button" onClick={addLineItem} className="hn-btn-secondary py-1 px-2.5 text-xs"><Plus className="h-3.5 w-3.5" /> Add Item</button>
            </div>
            {form.items.map((item, idx) => (
              <div key={idx} className="grid gap-2 sm:grid-cols-12 items-center bg-subtle/60 p-2.5 rounded-xl border border-line">
                <select className="hn-input py-1.5 text-xs sm:col-span-3" value={item.category} onChange={(e) => updateLineItem(idx, 'category', e.target.value)}>
                  {Object.entries(COST_ITEM_CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
                <input className="hn-input py-1.5 text-xs sm:col-span-3" placeholder="Item name" value={item.itemName} onChange={(e) => updateLineItem(idx, 'itemName', e.target.value)} />
                <input type="number" className="hn-input py-1.5 text-xs sm:col-span-2" placeholder="Min" value={item.minAmount} onChange={(e) => updateLineItem(idx, 'minAmount', e.target.value)} />
                <input type="number" className="hn-input py-1.5 text-xs sm:col-span-2" placeholder="Avg" value={item.avgAmount} onChange={(e) => updateLineItem(idx, 'avgAmount', e.target.value)} />
                <input type="number" className="hn-input py-1.5 text-xs sm:col-span-1" placeholder="Max" value={item.maxAmount} onChange={(e) => updateLineItem(idx, 'maxAmount', e.target.value)} />
                <button type="button" onClick={() => removeLineItem(idx)} className="sm:col-span-1 p-1.5 text-ink-muted hover:text-rose-700 justify-self-center"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="hn-btn-secondary">Cancel</button>
            <button type="submit" className="hn-btn-primary">Save Cost Record</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
