import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  FileText,
  Loader2,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import { DisclaimerBanner, EmptyState, LoadingState, PageHeader } from '../../components/UI.jsx';
import { formatBytes, formatDateTime } from '../../utils/format.js';

export default function ReportSummarizerPage() {
  const toast = useToast();
  const [status, setStatus] = useState(null);
  const [reports, setReports] = useState([]);
  const [selected, setSelected] = useState(null);
  const [editableText, setEditableText] = useState('');
  const [language, setLanguage] = useState('EN');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [summarizing, setSummarizing] = useState(false);

  const loadData = async () => {
    const [stRes, listRes] = await Promise.all([api.get('/reports/status'), api.get('/reports')]);
    setStatus(stRes.data);
    setReports(listRes.data);
    if (listRes.data.length > 0 && !selected) {
      setSelected(listRes.data[0]);
      setEditableText(listRes.data[0].extractedText || '');
      setLanguage(listRes.data[0].language || 'EN');
    }
  };

  useEffect(() => {
    loadData()
      .catch((err) => toast.error(getApiError(err)))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectReport = (report) => {
    setSelected(report);
    setEditableText(report?.extractedText || '');
    setLanguage(report?.language || 'EN');
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File exceeds the 10 MB maximum upload limit.');
      return;
    }
    const formData = new FormData();
    formData.append('file', file);
    formData.append('language', language);
    setUploading(true);
    try {
      const res = await api.post('/reports/upload', formData);
      setReports((prev) => [res.data, ...prev]);
      setSelected(res.data);
      setEditableText(res.data.extractedText || '');
      toast.success('Report uploaded and processed.');
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSaveText = async () => {
    if (!selected) return;
    try {
      const res = await api.put(`/reports/${selected.id}/text`, { extractedText: editableText, language });
      setSelected(res.data);
      setReports((prev) => prev.map((r) => (r.id === res.data.id ? res.data : r)));
      toast.success('Reviewed text saved and values re-indexed.');
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const handleSummarize = async () => {
    if (!selected) return;
    setSummarizing(true);
    try {
      const res = await api.post(`/reports/${selected.id}/summarize`, { extractedText: editableText, language });
      setSelected(res.data);
      setReports((prev) => prev.map((r) => (r.id === res.data.id ? res.data : r)));
      toast.success('Plain-language summary generated.');
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSummarizing(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Permanently delete this medical report and its stored file from the server?')) return;
    try {
      await api.delete(`/reports/${id}`);
      const next = reports.filter((r) => r.id !== id);
      setReports(next);
      if (selected?.id === id) {
        setSelected(next[0] || null);
        setEditableText(next[0]?.extractedText || '');
      }
      toast.success('Report and file permanently deleted.');
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  if (loading) return <LoadingState message="Loading medical report processor..." />;

  const statusBadge = (s) => {
    const map = {
      EXTRACTED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      PARTIAL_UNCERTAINTY: 'bg-amber-50 text-amber-800 border-amber-200',
      TESSERACT_UNAVAILABLE: 'bg-rose-50 text-rose-700 border-rose-200',
      NO_TEXT_FOUND: 'bg-slate-100 text-slate-700 border-slate-200',
      FAILED: 'bg-rose-50 text-rose-700 border-rose-200',
    };
    return `inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${map[s] || map.NO_TEXT_FOUND}`;
  };

  return (
    <div className="space-y-5 fade-in">
      <PageHeader
        title="Medical Report Summarizer"
        subtitle="Upload PNG, JPG, WEBP, or PDF medical reports (max 10 MB) for OCR text extraction and plain-language educational summaries."
        actions={
          <div className="flex items-center gap-2">
            <select className="hn-input py-2 w-32 text-xs" value={language} onChange={(e) => setLanguage(e.target.value)}>
              <option value="EN">English</option>
              <option value="HI">Hindi</option>
            </select>
            <label className="hn-btn-primary py-2 text-xs cursor-pointer">
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              {uploading ? 'Processing...' : 'Upload Report'}
              <input type="file" accept=".png,.jpg,.jpeg,.webp,.pdf" className="hidden" onChange={handleUpload} disabled={uploading} />
            </label>
          </div>
        }
      />

      <DisclaimerBanner variant="warning" title="Report Safety & Accuracy Notice">
        Summaries are educational aids only—<strong>not a definitive diagnosis</strong>. Always cross-check OCR-extracted numbers, units, and reference ranges against your original lab report with a qualified doctor. Uploaded files are stored privately and auto-purged after <strong>{status?.retentionDays || 30} days</strong>.
      </DisclaimerBanner>

      {status && (!status.tesseractAvailable || !status.groqConfigured) && (
        <div className="grid gap-3 md:grid-cols-2">
          {!status.tesseractAvailable && (
            <DisclaimerBanner variant="info" title="Tesseract OCR Not Detected">
              Embedded-text PDFs still extract via Apache PDFBox, while image/scanned PDF OCR requires installing Tesseract OCR and setting <code>TESSERACT_CMD</code>.
            </DisclaimerBanner>
          )}
          {!status.groqConfigured && (
            <DisclaimerBanner variant="info" title="Groq Summarization Key Missing">
              Set <code>GROQ_API_KEY</code> on the backend to enable plain-language AI summaries. Uploaded OCR text and regex-preserved lab values still work.
            </DisclaimerBanner>
          )}
        </div>
      )}

      {reports.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No reports uploaded yet"
          description="Upload a lab report image or PDF to review extracted text, preserve lab values, and generate an educational summary."
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          <aside className="lg:col-span-4 space-y-2.5">
            {reports.map((r) => (
              <div
                key={r.id}
                className={`hn-card p-4 transition space-y-2 ${
                  selected?.id === r.id ? 'border-brand-600 ring-2 ring-brand-500/20' : 'hover:border-brand-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => selectReport(r)}
                    aria-pressed={selected?.id === r.id}
                    className="min-w-0 flex-1 text-left focus:outline-none focus:ring-2 focus:ring-brand-500/40 rounded-lg space-y-2"
                  >
                    <p className="text-sm font-bold text-slate-900 truncate">{r.originalFilename}</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={statusBadge(r.ocrStatus)}>{r.ocrStatus.replace(/_/g, ' ')}</span>
                      <span className="text-[11px] text-slate-500">{formatBytes(r.fileSizeBytes)}</span>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Uploaded {formatDateTime(r.createdAt)} · Auto-delete {formatDateTime(r.retentionExpiresAt)}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(r.id)}
                    className="shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-rose-600 focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                    aria-label="Delete report"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </aside>

          <section className="lg:col-span-8 space-y-4">
            {selected && (
              <>
                {selected.uncertaintyFlags && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-2.5 text-xs text-amber-950">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                    <div>
                      <p className="font-bold mb-0.5">OCR Uncertainty / Verification Flags</p>
                      <p className="leading-relaxed">{selected.uncertaintyFlags}</p>
                    </div>
                  </div>
                )}

                <div className="hn-card p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold text-slate-900">1. Review Extracted Text</h2>
                        <span className="rounded-full bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-600">Source OCR Text</span>
                      </div>
                      <p className="text-xs text-slate-500">
                        Engine: {selected.ocrEngine || '—'} {selected.ocrConfidence != null ? `· Confidence: ${selected.ocrConfidence}%` : ''}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={handleSaveText} className="hn-btn-secondary py-1.5 px-3 text-xs">
                        <Save className="h-3.5 w-3.5" /> Save Text
                      </button>
                      <button onClick={handleSummarize} disabled={summarizing || !editableText.trim()} className="hn-btn-primary py-1.5 px-3 text-xs">
                        {summarizing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                        {summarizing ? 'Summarizing...' : 'Summarize with AI'}
                      </button>
                    </div>
                  </div>
                  <textarea
                    rows={8}
                    className="hn-input font-mono text-xs leading-relaxed"
                    placeholder="Extracted OCR text will appear here. You can correct any misread OCR characters before summarizing."
                    value={editableText}
                    onChange={(e) => setEditableText(e.target.value)}
                  />
                </div>

                {selected.preservedValues?.length > 0 && (
                  <div className="hn-card overflow-hidden">
                    <div className="px-5 py-3 bg-slate-50 border-b border-slate-100">
                      <h2 className="text-sm font-bold text-slate-900">2. Preserved Numeric Values, Units & Reference Ranges</h2>
                      <p className="text-[11px] text-slate-500">Extracted directly from the reviewed text without modifying numbers.</p>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-100 text-slate-500">
                          <tr>
                            <th className="px-5 py-2.5">Parameter</th>
                            <th className="px-3 py-2.5">Value</th>
                            <th className="px-3 py-2.5">Unit</th>
                            <th className="px-5 py-2.5">Reference Range</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {selected.preservedValues.map((v, idx) => (
                            <tr key={idx}>
                              <td className="px-5 py-2 font-medium text-slate-800">{v.parameter}</td>
                              <td className="px-3 py-2 font-bold text-slate-900">{v.value}</td>
                              <td className="px-3 py-2 text-slate-600">{v.unit || '—'}</td>
                              <td className="px-5 py-2 text-slate-600">{v.referenceRange || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {selected.summaryText && (
                  <div className="hn-card p-5 space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-slate-900">3. Plain-Language Educational Summary</h2>
                      <span className="rounded-full bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-indigo-700">AI Interpretation (Not Diagnosis)</span>
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{selected.summaryText}</p>

                    {selected.terminology?.length > 0 && (
                      <div className="space-y-2">
                        <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">Medical Terminology Explained</h3>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {selected.terminology.map((t, i) => (
                            <div key={i} className="rounded-xl bg-brand-50/50 border border-brand-100 p-3 text-xs">
                              <p className="font-bold text-brand-900">{t.term}</p>
                              <p className="text-slate-600 mt-0.5">{t.explanation}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {selected.questionsForDoctor?.length > 0 && (
                      <div className="space-y-1.5">
                        <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">Questions to Discuss with Your Doctor</h3>
                        <ul className="list-disc pl-5 text-xs text-slate-700 space-y-1">
                          {selected.questionsForDoctor.map((q, i) => <li key={i}>{q}</li>)}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
