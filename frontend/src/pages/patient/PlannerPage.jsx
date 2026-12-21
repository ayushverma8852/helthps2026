import React, { useEffect, useState } from 'react';
import { Bell, CalendarCheck, CheckCircle2, Circle, NotebookPen, Pencil, Plus, Trash2, User } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import { DisclaimerBanner, EmptyState, LoadingState, Modal, PageHeader } from '../../components/UI.jsx';
import { formatDate, REMINDER_TYPE_LABELS } from '../../utils/format.js';

export default function PlannerPage() {
  const toast = useToast();
  const [tab, setTab] = useState('appointments');
  const [profile, setProfile] = useState({});
  const [appointments, setAppointments] = useState([]);
  const [apptFilter, setApptFilter] = useState('UPCOMING');
  const [reminders, setReminders] = useState([]);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);

  const [apptModal, setApptModal] = useState(false);
  const [remModal, setRemModal] = useState(false);
  const [noteModal, setNoteModal] = useState(false);
  const [editingApptId, setEditingApptId] = useState(null);
  const [editingRemId, setEditingRemId] = useState(null);
  const [editingNoteId, setEditingNoteId] = useState(null);

  const emptyAppt = { hospitalId: null, doctorId: null, title: '', providerName: '', specialty: '', appointmentDate: '', appointmentTime: '10:00', status: 'UPCOMING', location: '', notes: '' };
  const emptyRem = { reminderType: 'HEALTH_CHECKUP', title: '', details: '', dueDate: '', reminderTime: '09:00', frequency: 'ONCE', completed: false };
  const emptyNote = () => ({ title: '', category: 'DOCTOR_QUESTION', content: '', noteDate: new Date().toISOString().slice(0, 10) });

  const [apptForm, setApptForm] = useState(emptyAppt);
  const [remForm, setRemForm] = useState(emptyRem);
  const [noteForm, setNoteForm] = useState(emptyNote);

  const loadAll = async () => {
    const [p, a, r, n] = await Promise.all([
      api.get('/planner/profile'),
      api.get('/planner/appointments'),
      api.get('/planner/reminders'),
      api.get('/planner/notes'),
    ]);
    setProfile(p.data);
    setAppointments(a.data);
    setReminders(r.data);
    setNotes(n.data);
  };

  useEffect(() => {
    loadAll()
      .catch((err) => toast.error(getApiError(err)))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put('/planner/profile', profile);
      setProfile(res.data);
      toast.success('Health profile saved.');
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const openNewAppointment = () => {
    setEditingApptId(null);
    setApptForm(emptyAppt);
    setApptModal(true);
  };

  const openEditAppointment = (a) => {
    setEditingApptId(a.id);
    setApptForm({
      hospitalId: a.hospitalId ?? null,
      doctorId: a.doctorId ?? null,
      title: a.title || '',
      providerName: a.providerName || '',
      specialty: a.specialty || '',
      appointmentDate: a.appointmentDate || '',
      appointmentTime: a.appointmentTime ? a.appointmentTime.slice(0, 5) : '',
      status: a.status || 'UPCOMING',
      location: a.location || '',
      notes: a.notes || '',
    });
    setApptModal(true);
  };

  const saveAppointment = async (e) => {
    e.preventDefault();
    const payload = {
      ...apptForm,
      appointmentTime: apptForm.appointmentTime || null,
    };
    try {
      if (editingApptId) {
        const res = await api.put(`/planner/appointments/${editingApptId}`, payload);
        setAppointments((prev) => prev.map((x) => (x.id === editingApptId ? res.data : x)));
        toast.success('Appointment updated.');
      } else {
        const res = await api.post('/planner/appointments', payload);
        setAppointments((prev) => [...prev, res.data]);
        toast.success('Appointment added.');
      }
      setApptModal(false);
      setEditingApptId(null);
      setApptForm(emptyAppt);
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const updateApptStatus = async (a, status) => {
    try {
      const res = await api.put(`/planner/appointments/${a.id}`, {
        hospitalId: a.hospitalId,
        doctorId: a.doctorId,
        title: a.title,
        providerName: a.providerName,
        specialty: a.specialty,
        appointmentDate: a.appointmentDate,
        appointmentTime: a.appointmentTime,
        status,
        location: a.location,
        notes: a.notes,
      });
      setAppointments((prev) => prev.map((x) => (x.id === a.id ? res.data : x)));
      toast.success(`Marked as ${status.toLowerCase()}.`);
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const deleteAppt = async (id) => {
    try {
      await api.delete(`/planner/appointments/${id}`);
      setAppointments((prev) => prev.filter((x) => x.id !== id));
      toast.success('Appointment deleted.');
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const openNewReminder = () => {
    setEditingRemId(null);
    setRemForm(emptyRem);
    setRemModal(true);
  };

  const openEditReminder = (r) => {
    setEditingRemId(r.id);
    setRemForm({
      reminderType: r.reminderType || 'HEALTH_CHECKUP',
      title: r.title || '',
      details: r.details || '',
      dueDate: r.dueDate || '',
      reminderTime: r.reminderTime ? r.reminderTime.slice(0, 5) : '',
      frequency: r.frequency || 'ONCE',
      completed: Boolean(r.completed),
    });
    setRemModal(true);
  };

  const saveReminder = async (e) => {
    e.preventDefault();
    const payload = {
      ...remForm,
      dueDate: remForm.dueDate || null,
      reminderTime: remForm.reminderTime || null,
    };
    try {
      if (editingRemId) {
        const res = await api.put(`/planner/reminders/${editingRemId}`, payload);
        setReminders((prev) => prev.map((x) => (x.id === editingRemId ? res.data : x)));
        toast.success('Reminder updated.');
      } else {
        const res = await api.post('/planner/reminders', payload);
        setReminders((prev) => [res.data, ...prev]);
        toast.success('Reminder added.');
      }
      setRemModal(false);
      setEditingRemId(null);
      setRemForm(emptyRem);
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const toggleReminder = async (r) => {
    try {
      const res = await api.patch(`/planner/reminders/${r.id}/toggle`, { completed: !r.completed });
      setReminders((prev) => prev.map((x) => (x.id === r.id ? res.data : x)));
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const deleteReminder = async (id) => {
    try {
      await api.delete(`/planner/reminders/${id}`);
      setReminders((prev) => prev.filter((x) => x.id !== id));
      toast.success('Reminder deleted.');
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const openNewNote = () => {
    setEditingNoteId(null);
    setNoteForm(emptyNote());
    setNoteModal(true);
  };

  const openEditNote = (n) => {
    setEditingNoteId(n.id);
    setNoteForm({
      title: n.title || '',
      category: n.category || 'GENERAL',
      content: n.content || '',
      noteDate: n.noteDate || new Date().toISOString().slice(0, 10),
    });
    setNoteModal(true);
  };

  const saveNote = async (e) => {
    e.preventDefault();
    try {
      if (editingNoteId) {
        const res = await api.put(`/planner/notes/${editingNoteId}`, noteForm);
        setNotes((prev) => prev.map((x) => (x.id === editingNoteId ? res.data : x)));
        toast.success('Health note updated.');
      } else {
        const res = await api.post('/planner/notes', noteForm);
        setNotes((prev) => [res.data, ...prev]);
        toast.success('Health note saved.');
      }
      setNoteModal(false);
      setEditingNoteId(null);
      setNoteForm(emptyNote());
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const deleteNote = async (id) => {
    try {
      await api.delete(`/planner/notes/${id}`);
      setNotes((prev) => prev.filter((x) => x.id !== id));
      toast.success('Note deleted.');
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  if (loading) return <LoadingState message="Loading your healthcare planner..." />;

  const filteredAppts = appointments.filter((a) => apptFilter === 'ALL' || a.status === apptFilter);

  const tabs = [
    { id: 'appointments', label: 'Appointments', icon: CalendarCheck },
    { id: 'reminders', label: 'Reminders', icon: Bell },
    { id: 'notes', label: 'Health Notes', icon: NotebookPen },
    { id: 'profile', label: 'Health Profile', icon: User },
  ];

  return (
    <div className="space-y-5 fade-in">
      <PageHeader
        eyebrow="My Health"
        title="Personalized Healthcare Planner"
        subtitle="Organize your visits, preventive checkups, user-entered reminders, and private notes in one calm workspace."
      />

      <div className="flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-3">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === id ? 'bg-[#0D9488] text-white shadow-sm' : 'bg-white border border-[#E2E8F0] text-[#334155] hover:bg-slate-50'
            }`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {/* Appointments Tab */}
      {tab === 'appointments' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-1.5 rounded-xl bg-slate-100 p-1">
              {['UPCOMING', 'COMPLETED', 'ALL'].map((st) => (
                <button key={st} onClick={() => setApptFilter(st)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${apptFilter === st ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}>
                  {st === 'ALL' ? 'All' : st === 'UPCOMING' ? 'Upcoming' : 'Completed'}
                </button>
              ))}
            </div>
            <button onClick={openNewAppointment} className="hn-btn-primary text-xs py-2">
              <Plus className="h-4 w-4" /> Add Appointment
            </button>
          </div>

          <div className="grid gap-3">
            {filteredAppts.length === 0 ? (
              <EmptyState
                illustration="planner"
                title="No appointments in this view"
                description="Add a visit or switch the filter to view past or completed appointments."
                action={<button onClick={openNewAppointment} className="hn-btn-primary text-xs py-2"><Plus className="h-4 w-4" /> Add Appointment</button>}
              />
            ) : (
              [...filteredAppts].sort((a, b) => (a.appointmentDate || '').localeCompare(b.appointmentDate || '')).map((a) => (
                <div key={a.id} className="hn-card-hover p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="hidden sm:flex flex-col items-center justify-center w-14 h-14 rounded-xl bg-[#F0FDFA] border border-[#CCFBF1] text-[#0F766E] shrink-0">
                      <span className="text-[10px] font-bold uppercase leading-none">
                        {a.appointmentDate ? new Date(`${a.appointmentDate}T00:00:00`).toLocaleDateString('en-IN', { month: 'short' }) : '—'}
                      </span>
                      <span className="text-lg font-extrabold leading-tight tabular-nums">
                        {a.appointmentDate ? new Date(`${a.appointmentDate}T00:00:00`).getDate() : ''}
                      </span>
                    </div>
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-[#0F172A]">{a.title}</h3>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          a.status === 'COMPLETED' ? 'bg-[#ECFDF5] text-[#047857]' : a.status === 'CANCELLED' ? 'bg-slate-100 text-[#64748B]' : 'bg-[#F0FDFA] text-[#0F766E]'
                        }`}>{a.status}</span>
                      </div>
                      <p className="text-xs text-[#475569]">
                        {a.providerName || 'Provider not specified'} {a.specialty ? `· ${a.specialty}` : ''} {a.location ? `· ${a.location}` : ''}
                      </p>
                      {a.notes && <p className="text-xs text-[#64748B]">{a.notes}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700">
                      {formatDate(a.appointmentDate)} {a.appointmentTime ? `· ${a.appointmentTime.slice(0, 5)}` : ''}
                    </span>
                    {a.status === 'UPCOMING' && (
                      <button onClick={() => updateApptStatus(a, 'COMPLETED')} className="hn-btn-secondary py-1.5 px-2.5 text-xs">
                        Complete
                      </button>
                    )}
                    <button onClick={() => openEditAppointment(a)} className="p-2 rounded-lg text-slate-400 hover:text-brand-700 hover:bg-brand-50" aria-label="Edit appointment">
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button onClick={() => deleteAppt(a.id)} className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50" aria-label="Delete">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Reminders Tab */}
      {tab === 'reminders' && (
        <div className="space-y-4">
          <DisclaimerBanner variant="info">
            HealthNavigator AI never creates prescriptions or alters medication instructions. Any medication reminders below are strictly <strong>user-entered</strong> personal notes.
          </DisclaimerBanner>
          <div className="flex justify-end">
            <button onClick={openNewReminder} className="hn-btn-primary text-xs py-2">
              <Plus className="h-4 w-4" /> Add Reminder
            </button>
          </div>
          <div className="space-y-2.5">
            {reminders.length === 0 ? (
              <EmptyState
                illustration="planner"
                title="No reminders yet"
                description="Create a preventive checkup or user-entered reminder to keep routine care organized."
                action={<button onClick={openNewReminder} className="hn-btn-primary text-xs py-2"><Plus className="h-4 w-4" /> Add Reminder</button>}
              />
            ) : (
              reminders.map((r) => (
                <div key={r.id} className={`hn-card-hover p-4 flex items-start justify-between gap-3 ${r.completed ? 'opacity-65' : ''}`}>
                  <div className="flex items-start gap-3">
                    <button onClick={() => toggleReminder(r)} className="mt-0.5 text-brand-600 hover:text-brand-800" aria-label="Toggle completed">
                      {r.completed ? <CheckCircle2 className="h-5 w-5 text-emerald-600" /> : <Circle className="h-5 w-5 text-slate-400" />}
                    </button>
                    <div>
                      <p className={`text-sm font-bold ${r.completed ? 'line-through text-slate-500' : 'text-slate-900'}`}>{r.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {REMINDER_TYPE_LABELS[r.reminderType] || r.reminderType} · {r.frequency}
                        {r.dueDate ? ` · Due ${formatDate(r.dueDate)}` : ''}
                      </p>
                      {r.details && <p className="text-xs text-slate-600 mt-1">{r.details}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button onClick={() => openEditReminder(r)} className="p-2 rounded-lg text-slate-400 hover:text-brand-700 hover:bg-brand-50" aria-label="Edit reminder">
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button onClick={() => deleteReminder(r.id)} className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50" aria-label="Delete reminder">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Notes Tab */}
      {tab === 'notes' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={openNewNote} className="hn-btn-primary text-xs py-2">
              <Plus className="h-4 w-4" /> Add Note
            </button>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {notes.length === 0 ? (
              <div className="md:col-span-2">
                <EmptyState
                  illustration="reports"
                  title="No personal health notes yet"
                  description="Save questions to discuss with your doctor or track visit follow-ups privately."
                  action={<button onClick={openNewNote} className="hn-btn-primary text-xs py-2"><Plus className="h-4 w-4" /> Add Note</button>}
                />
              </div>
            ) : (
              notes.map((n) => (
                <div key={n.id} className="hn-card-hover p-5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600">{n.category.replace('_', ' ')}</span>
                      <h3 className="text-sm font-bold text-slate-900 mt-1">{n.title}</h3>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button onClick={() => openEditNote(n)} className="p-1.5 rounded-lg text-slate-400 hover:text-brand-700 hover:bg-brand-50" aria-label="Edit note">
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button onClick={() => deleteNote(n.id)} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50" aria-label="Delete note">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 whitespace-pre-wrap leading-relaxed">{n.content}</p>
                  <p className="text-[11px] text-slate-400 pt-1">{formatDate(n.noteDate)}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Health Profile Tab */}
      {tab === 'profile' && (
        <form onSubmit={saveProfile} className="hn-card p-6 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="hn-label">Age</label>
            <input type="number" min="0" max="130" className="hn-input" value={profile.age ?? ''}
              onChange={(e) => setProfile({ ...profile, age: e.target.value ? Number(e.target.value) : null })} />
          </div>
          <div>
            <label className="hn-label">Blood Group</label>
            <select className="hn-input" value={profile.bloodGroup || ''} onChange={(e) => setProfile({ ...profile, bloodGroup: e.target.value })}>
              <option value="">Not specified</option>
              {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((bg) => <option key={bg} value={bg}>{bg}</option>)}
            </select>
          </div>
          <div>
            <label className="hn-label">City</label>
            <input className="hn-input" value={profile.city || ''} onChange={(e) => setProfile({ ...profile, city: e.target.value })} />
          </div>
          <div>
            <label className="hn-label">Biological Sex</label>
            <select className="hn-input" value={profile.biologicalSex || ''} onChange={(e) => setProfile({ ...profile, biologicalSex: e.target.value })}>
              <option value="">Prefer not to say</option>
              <option value="Female">Female</option>
              <option value="Male">Male</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="hn-label">Known Allergies</label>
            <textarea rows={2} className="hn-input" value={profile.allergies || ''} onChange={(e) => setProfile({ ...profile, allergies: e.target.value })} />
          </div>
          <div className="sm:col-span-2">
            <label className="hn-label">Ongoing Conditions (Personal Record)</label>
            <textarea rows={2} className="hn-input" value={profile.chronicConditions || ''} onChange={(e) => setProfile({ ...profile, chronicConditions: e.target.value })} />
          </div>
          <div>
            <label className="hn-label">Emergency Contact Name</label>
            <input className="hn-input" value={profile.emergencyContactName || ''} onChange={(e) => setProfile({ ...profile, emergencyContactName: e.target.value })} />
          </div>
          <div>
            <label className="hn-label">Emergency Contact Phone</label>
            <input className="hn-input" value={profile.emergencyContactPhone || ''} onChange={(e) => setProfile({ ...profile, emergencyContactPhone: e.target.value })} />
          </div>
          <div className="sm:col-span-2 flex justify-end pt-2">
            <button type="submit" className="hn-btn-primary">Save Health Profile</button>
          </div>
        </form>
      )}

      {/* Modals */}
      <Modal open={apptModal} onClose={() => { setApptModal(false); setEditingApptId(null); }} title={editingApptId ? 'Edit Appointment' : 'Add Appointment'}>
        <form onSubmit={saveAppointment} className="space-y-3">
          <div><label className="hn-label">Title</label><input required className="hn-input" value={apptForm.title} onChange={(e) => setApptForm({ ...apptForm, title: e.target.value })} placeholder="e.g., General Physician Follow-up" /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="hn-label">Doctor / Provider</label><input className="hn-input" value={apptForm.providerName} onChange={(e) => setApptForm({ ...apptForm, providerName: e.target.value })} /></div>
            <div><label className="hn-label">Specialty</label><input className="hn-input" value={apptForm.specialty} onChange={(e) => setApptForm({ ...apptForm, specialty: e.target.value })} /></div>
            <div><label className="hn-label">Date</label><input required type="date" className="hn-input" value={apptForm.appointmentDate} onChange={(e) => setApptForm({ ...apptForm, appointmentDate: e.target.value })} /></div>
            <div><label className="hn-label">Time</label><input type="time" className="hn-input" value={apptForm.appointmentTime} onChange={(e) => setApptForm({ ...apptForm, appointmentTime: e.target.value })} /></div>
            {editingApptId && (
              <div className="sm:col-span-2"><label className="hn-label">Status</label>
                <select className="hn-input" value={apptForm.status} onChange={(e) => setApptForm({ ...apptForm, status: e.target.value })}>
                  <option value="UPCOMING">Upcoming</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>
            )}
          </div>
          <div><label className="hn-label">Location</label><input className="hn-input" value={apptForm.location} onChange={(e) => setApptForm({ ...apptForm, location: e.target.value })} /></div>
          <div><label className="hn-label">Notes</label><textarea rows={2} className="hn-input" value={apptForm.notes} onChange={(e) => setApptForm({ ...apptForm, notes: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => { setApptModal(false); setEditingApptId(null); }} className="hn-btn-secondary">Cancel</button>
            <button type="submit" className="hn-btn-primary">{editingApptId ? 'Update Appointment' : 'Save'}</button>
          </div>
        </form>
      </Modal>

      <Modal open={remModal} onClose={() => { setRemModal(false); setEditingRemId(null); }} title={editingRemId ? 'Edit Personal Reminder' : 'Add Personal Reminder'} subtitle="User-entered organization only — not a medical prescription.">
        <form onSubmit={saveReminder} className="space-y-3">
          <div><label className="hn-label">Title</label><input required className="hn-input" value={remForm.title} onChange={(e) => setRemForm({ ...remForm, title: e.target.value })} placeholder="e.g., Annual Eye Screening" /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="hn-label">Type</label>
              <select className="hn-input" value={remForm.reminderType} onChange={(e) => setRemForm({ ...remForm, reminderType: e.target.value })}>
                {Object.entries(REMINDER_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div><label className="hn-label">Frequency</label>
              <select className="hn-input" value={remForm.frequency} onChange={(e) => setRemForm({ ...remForm, frequency: e.target.value })}>
                {['ONCE', 'DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div><label className="hn-label">Due Date</label><input type="date" className="hn-input" value={remForm.dueDate} onChange={(e) => setRemForm({ ...remForm, dueDate: e.target.value })} /></div>
            <div><label className="hn-label">Time</label><input type="time" className="hn-input" value={remForm.reminderTime} onChange={(e) => setRemForm({ ...remForm, reminderTime: e.target.value })} /></div>
          </div>
          <div><label className="hn-label">Details</label><textarea rows={2} className="hn-input" value={remForm.details} onChange={(e) => setRemForm({ ...remForm, details: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => { setRemModal(false); setEditingRemId(null); }} className="hn-btn-secondary">Cancel</button>
            <button type="submit" className="hn-btn-primary">{editingRemId ? 'Update Reminder' : 'Save'}</button>
          </div>
        </form>
      </Modal>

      <Modal open={noteModal} onClose={() => { setNoteModal(false); setEditingNoteId(null); }} title={editingNoteId ? 'Edit Health Note' : 'Add Health Note'}>
        <form onSubmit={saveNote} className="space-y-3">
          <div><label className="hn-label">Title</label><input required className="hn-input" value={noteForm.title} onChange={(e) => setNoteForm({ ...noteForm, title: e.target.value })} /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="hn-label">Category</label>
              <select className="hn-input" value={noteForm.category} onChange={(e) => setNoteForm({ ...noteForm, category: e.target.value })}>
                <option value="DOCTOR_QUESTION">Doctor Question</option>
                <option value="SYMPTOM_LOG">Symptom Log</option>
                <option value="CHECKUP_NOTE">Checkup Note</option>
                <option value="GENERAL">General</option>
              </select>
            </div>
            <div><label className="hn-label">Date</label><input type="date" className="hn-input" value={noteForm.noteDate} onChange={(e) => setNoteForm({ ...noteForm, noteDate: e.target.value })} /></div>
          </div>
          <div><label className="hn-label">Note Content</label><textarea required rows={4} className="hn-input" value={noteForm.content} onChange={(e) => setNoteForm({ ...noteForm, content: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => { setNoteModal(false); setEditingNoteId(null); }} className="hn-btn-secondary">Cancel</button>
            <button type="submit" className="hn-btn-primary">{editingNoteId ? 'Update Note' : 'Save Note'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
