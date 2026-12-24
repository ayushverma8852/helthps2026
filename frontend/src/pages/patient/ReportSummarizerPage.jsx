import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  FileText,
  Loader2,
  RefreshCw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import api, { AI_TIMEOUT_MS, getApiError } from '../../api/client.js';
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
  const [loadError, setLoadError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [summarizing, setSummarizing] = useState(false);

  const loadData = async () => {
    setLoadError('');
    const [stRes, listRes] = await Promise.all([api.get('/reports/status'), api.get('/reports')]);
    setStatus(stRes.data);
    setReports(listRes.data);
    if (listRes.data.length > 0 && !selected) {
      setSelected(listRes.data[0]);
      setEditableText(listRes.data[0].extractedText || '');
      setLanguage(listRes.data[0].language || 'EN');
    }
  };

  const retryLoad = () => {
    setLoading(true);
    loadData()
      .catch((err) => {
        const message = getApiError(err);
        setLoadError(message);
        toast.error(message);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData()
      .catch((err) => {
        const message = getApiError(err);
        setLoadError(message);
        toast.error(message);
      })
      .finally(() => setLoading(false));

    const handleRestored = () => {
      loadData().catch(() => {});
    };
    window.addEventListener('hn:connection-restored', handleRestored);
    return () => window.removeEventListener('hn:connection-restored', handleRestored);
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
      const res = await api.post('/reports/upload', formData, { timeout: AI_TIMEOUT_MS });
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
      const res = await api.post(
        `/reports/${selected.id}/summarize`,
        { extractedText: editableText, language },
        { timeout: AI_TIMEOUT_MS }
      );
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
      EXTRACTED: 'text-brand-700',
      PARTIAL_UNCERTAINTY: 'text-amber-800',
      TESSERACT_UNAVAILABLE: 'text-rose-700',
      NO_TEXT_FOUND: 'text-ink-muted',
      FAILED: 'text-rose-700',
    };
    return `text-[11px] font-medium ${map[s] || map.NO_TEXT_FOUND}`;
  };

  return (
    <div className="space-y-6 fade-in">
      <PageHeader
        title="Lab reports"
        subtitle="Upload PNG, JPG, WEBP, or PDF reports (max 10 MB) to extract text and generate a plain-language summary."
        note={`Summaries are educational aids only — always cross-check numbers against your original report with a doctor. Files are stored privately and auto-deleted after ${status?.retentionDays || 30} days.`}
        actions={
          <div className="flex items-center gap-2">
            <select className="hn-input py-1.5 w-28 text-xs" value={language} onChange={(e) => setLanguage(e.target.value)}>
              <option value="EN">English</option>
              <option value="HI">Hindi</option>
            </select>
            <label className="hn-btn-primary py-1.5 text-xs cursor-pointer">
              {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
              {uploading ? 'Processing...' : 'Upload report'}
              <input type="file" accept=".png,.jpg,.jpeg,.webp,.pdf" className="hidden" onChange={handleUpload} disabled={uploading} />
            </label>
          </div>
        }
      />

      {loadError && (
        <DisclaimerBanner variant="warning" title="Unable to load lab reports">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{loadError}</span>
            <button type="button" onClick={retryLoad} className="hn-btn-secondary py-1 px-3 text-xs">
              <RefreshCw className="h-3.5 w-3.5" /> Retry
            </button>
          </div>
        </DisclaimerBanner>
      )}

      {status && (!status.tesseractAvailable || !status.groqConfigured) && (
        <div className="grid gap-3 md:grid-cols-2">
          {!status.tesseractAvailable && (
            <DisclaimerBanner variant="info" title="Tesseract OCR not detected">
              Embedded-text PDFs still extract via Apache PDFBox; image/scanned PDF OCR requires installing Tesseract OCR and setting <code>TESSERACT_CMD</code>.
            </DisclaimerBanner>
          )}
          {!status.groqConfigured && (
            <DisclaimerBanner variant="info" title="AI summarization key missing">
              Set <code>GROQ_API_KEY</code> on the backend to enable plain-language summaries. Text extraction and preserved values still work.
            </DisclaimerBanner>
          )}
        </div>
      )}

      {reports.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No reports uploaded yet"
          description="Upload a lab report image or PDF to review extracted text, preserve lab values, and read an educational summary."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <aside className="lg:col-span-4 lg:border-r lg:border-line lg:pr-5">
            <p className="text-xs font-medium text-ink-muted pb-2 border-b border-line">Your reports</p>
            <div className="divide-y divide-line border-b border-line">
              {reports.map((r) => (
                <div
                  key={r.id}
                  className={`py-3 px-2.5 -mx-1 transition border-l-2 ${
                    selected?.id === r.id ? 'border-brand-700 bg-brand-50/60' : 'border-transparent hover:bg-subtle/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => selectReport(r)}
                      aria-pressed={selected?.id === r.id}
                      className="min-w-0 flex-1 text-left focus:outline-none focus:ring-2 focus:ring-brand-700/30 rounded space-y-1"
                    >
                      <p className="text-sm font-medium text-ink truncate">{r.originalFilename}</p>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={statusBadge(r.ocrStatus)}>{r.ocrStatus.replace(/_/g, ' ')}</span>
                        <span className="text-[11px] text-ink-muted tabular-nums">· {formatBytes(r.fileSizeBytes)}</span>
                      </div>
                      <p className="text-[11px] text-ink-muted">
                        Uploaded {formatDateTime(r.createdAt)} · Auto-delete {formatDateTime(r.retentionExpiresAt)}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(r.id)}
                      className="shrink-0 p-1.5 rounded text-ink-muted hover:text-rose-700 transition"
                      aria-label="Delete report"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </aside>

          <section className="lg:col-span-8 space-y-6">
            {selected && (
              <>
                {selected.uncertaintyFlags && (
                  <DisclaimerBanner variant="warning" title="OCR uncertainty / verification flags">
                    {selected.uncertaintyFlags}
                  </DisclaimerBanner>
                )}

                <div className="space-y-3 pb-6 border-b border-line">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold text-ink">1. Review extracted text</h2>
                        <span className="text-[11px] text-ink-muted">· Source OCR</span>
                      </div>
                      <p className="text-xs text-ink-muted">
                        Engine: {selected.ocrEngine || '—'} {selected.ocrConfidence != null ? `· Confidence: ${selected.ocrConfidence}%` : ''}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={handleSaveText} className="hn-btn-secondary py-1.5 px-3 text-xs">
                        <Save className="h-3.5 w-3.5" /> Save text
                      </button>
                      <button onClick={handleSummarize} disabled={summarizing || !editableText.trim()} className="hn-btn-primary py-1.5 px-3 text-xs">
                        {summarizing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        {summarizing ? 'Summarizing...' : 'Generate summary'}
                      </button>
                    </div>
                  </div>
                  <textarea
                    rows={8}
                    className="hn-input font-mono text-xs leading-relaxed"
                    placeholder="Extracted text will appear here. You can fix any misread characters before summarizing."
                    value={editableText}
                    onChange={(e) => setEditableText(e.target.value)}
                  />
                </div>

                {selected.preservedValues?.length > 0 && (
                  <div className="space-y-3 pb-6 border-b border-line">
                    <div>
                      <h2 className="text-base font-semibold text-ink">2. Preserved numeric values</h2>
                      <p className="text-xs text-ink-muted">Extracted directly from the reviewed text without altering numbers or units.</p>
                    </div>
                    <div className="hn-card overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-subtle/60 border-b border-line text-ink-muted">
                            <tr>
                              <th className="px-4 py-2.5 font-medium">Parameter</th>
                              <th className="px-3 py-2.5 font-medium">Value</th>
                              <th className="px-3 py-2.5 font-medium">Unit</th>
                              <th className="px-4 py-2.5 font-medium">Reference range</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-line">
                            {selected.preservedValues.map((v, idx) => (
                              <tr key={idx}>
                                <td className="px-4 py-2 font-medium text-ink">{v.parameter}</td>
                                <td className="px-3 py-2 font-semibold text-ink tabular-nums">{v.value}</td>
                                <td className="px-3 py-2 text-ink-secondary">{v.unit || '—'}</td>
                                <td className="px-4 py-2 text-ink-secondary tabular-nums">{v.referenceRange || '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {selected.summaryText && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-ink">3. Plain-language summary</h2>
                      <span className="rounded bg-accent-soft border border-accent-border px-2 py-0.5 text-[11px] font-medium text-brand-700">Educational — not diagnosis</span>
                    </div>
                    <p className="text-sm text-ink-secondary leading-relaxed whitespace-pre-wrap">{selected.summaryText}</p>

                    {selected.terminology?.length > 0 && (
                      <div className="space-y-2 pt-3 border-t border-line">
                        <h3 className="text-xs font-semibold text-ink">Terminology explained</h3>
                        <dl className="divide-y divide-line">
                          {selected.terminology.map((t, i) => (
                            <div key={i} className="py-2 text-xs">
                              <dt className="font-semibold text-ink">{t.term}</dt>
                              <dd className="text-ink-secondary mt-0.5 leading-relaxed">{t.explanation}</dd>
                            </div>
                          ))}
                        </dl>
                      </div>
                    )}

                    {selected.questionsForDoctor?.length > 0 && (
                      <div className="space-y-1.5 pt-3 border-t border-line">
                        <h3 className="text-xs font-semibold text-ink">Questions to ask your doctor</h3>
                        <ul className="list-disc pl-5 text-xs text-ink-secondary space-y-1 leading-relaxed">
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
