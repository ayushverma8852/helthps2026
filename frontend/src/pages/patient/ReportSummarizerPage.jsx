import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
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
  const [searchParams] = useSearchParams();
  const isHistoryView = searchParams.get('view') === 'history';

  const [status, setStatus] = useState(null);
  const [reports, setReports] = useState([]);
  const [selected, setSelected] = useState(null);
  const [editableText, setEditableText] = useState('');
  const [language, setLanguage] = useState('EN');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [summarizing, setSummarizing] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [activeTab, setActiveTab] = useState('summary');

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

  const processUploadFile = async (file) => {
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
      setActiveTab('text');
      toast.success('Report uploaded and processed.');
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setUploading(false);
    }
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    await processUploadFile(file);
    e.target.value = '';
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    setDragActive(false);
    if (uploading) return;
    const file = e.dataTransfer?.files?.[0];
    await processUploadFile(file);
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
      setActiveTab('summary');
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

  if (loading) return <LoadingState message="Loading medical report workspace..." />;

  const statusBadge = (s) => {
    const map = {
      EXTRACTED: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]',
      PARTIAL_UNCERTAINTY: 'bg-amber-50 text-amber-800 border-amber-200',
      TESSERACT_UNAVAILABLE: 'bg-[#FEF2F2] text-[#DC2626] border-red-200',
      NO_TEXT_FOUND: 'bg-slate-100 text-[#475569] border-[#E2E8F0]',
      FAILED: 'bg-[#FEF2F2] text-[#DC2626] border-red-200',
    };
    return `inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold whitespace-nowrap ${map[s] || map.NO_TEXT_FOUND}`;
  };

  return (
    <div className="space-y-5 fade-in">
      <PageHeader
        eyebrow={isHistoryView ? 'My Health Records' : 'OCR & Document Workspace'}
        title={isHistoryView ? 'My Medical Reports' : 'AI Medical Report Summarizer'}
        subtitle="Upload PNG, JPG, WEBP, or PDF reports (max 10 MB) for Tesseract OCR extraction, unit preservation, and plain-language educational summaries."
        actions={
          <div className="flex items-center gap-2">
            <select className="hn-input py-2 w-32 text-xs" value={language} onChange={(e) => setLanguage(e.target.value)} aria-label="Summary language">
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
        Summaries are educational aids only — <strong>not a confirmed medical diagnosis</strong>. Always verify extracted numbers, units, and reference ranges with a qualified doctor. Files are auto-purged after <strong>{status?.retentionDays || 30} days</strong> or immediately on delete.
      </DisclaimerBanner>

      {/* Drag & Drop Upload Zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        className={`relative overflow-hidden rounded-2xl border-2 border-dashed p-6 text-center transition-all duration-200 ${
          dragActive
            ? 'border-[#0D9488] bg-[#F0FDFA] shadow-md scale-[1.005]'
            : 'border-[#CBD5E1] hn-mesh-hero hover:border-[#0D9488]/60'
        }`}
      >
        <div className="relative flex flex-col sm:flex-row items-center justify-between gap-4 max-w-4xl mx-auto text-left">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-2xl bg-white border border-[#CCFBF1] text-[#0D9488] flex items-center justify-center shrink-0 shadow-sm">
              {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Upload className="h-5 w-5" />}
            </div>
            <div>
              <p className="text-sm font-bold text-[#0B2336]">
                {uploading ? 'Extracting text with PDFBox / Tesseract OCR...' : 'Drag and drop a medical report here, or click Browse'}
              </p>
              <p className="text-xs text-[#475569] mt-0.5">
                Supports PNG, JPG, JPEG, WEBP, PDF (max 10 MB) · Preserves scientific units like <code className="text-[#0F766E] font-semibold">10^3/uL</code> &amp; <code className="text-[#0F766E] font-semibold">10^6/uL</code>.
              </p>
            </div>
          </div>
          <label className="hn-btn-primary py-2.5 px-4 text-xs cursor-pointer shrink-0">
            Browse File
            <input type="file" accept=".png,.jpg,.jpeg,.webp,.pdf" className="hidden" onChange={handleUpload} disabled={uploading} />
          </label>
        </div>
      </div>

      {status && (!status.tesseractAvailable || !status.groqConfigured) && (
        <div className="grid gap-3 md:grid-cols-2">
          {!status.tesseractAvailable && (
            <DisclaimerBanner variant="info" title="Tesseract OCR Not Detected">
              Embedded-text PDFs extract via Apache PDFBox; image/scanned PDF OCR requires Tesseract OCR configured via <code>TESSERACT_CMD</code>.
            </DisclaimerBanner>
          )}
          {!status.groqConfigured && (
            <DisclaimerBanner variant="info" title="Groq Summarization Key Missing">
              Set <code>GROQ_API_KEY</code> on the backend to enable plain-language AI summaries. Uploaded OCR text and preserved lab values remain available.
            </DisclaimerBanner>
          )}
        </div>
      )}

      {reports.length === 0 ? (
        <EmptyState
          illustration="reports"
          title="No reports uploaded yet"
          description="Upload a synthetic or personal lab report above to extract text, preserve values, and generate an educational summary."
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-12 items-start">
          {/* History Sidebar */}
          <aside className="lg:col-span-4 space-y-2.5">
            <p className="hn-eyebrow px-1">Saved Report History ({reports.length})</p>
            {reports.map((r) => (
              <div
                key={r.id}
                className={`hn-card p-4 transition ${
                  selected?.id === r.id ? 'border-[#0D9488] ring-2 ring-[#0D9488]/15' : 'hover:border-[#0D9488]/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => selectReport(r)}
                    aria-pressed={selected?.id === r.id}
                    className="min-w-0 flex-1 text-left focus:outline-none focus:ring-2 focus:ring-[#0D9488]/30 rounded-lg space-y-2"
                  >
                    <p className="text-sm font-bold text-[#0F172A] truncate">{r.originalFilename}</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={statusBadge(r.ocrStatus)}>{r.ocrStatus.replace(/_/g, ' ')}</span>
                      <span className="text-[11px] text-[#64748B]">{formatBytes(r.fileSizeBytes)}</span>
                    </div>
                    <p className="text-[11px] text-[#64748B]">
                      {formatDateTime(r.createdAt)} · Auto-delete {formatDateTime(r.retentionExpiresAt)}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(r.id)}
                    className="shrink-0 p-1.5 rounded-lg text-[#94A3B8] hover:text-[#DC2626] hover:bg-red-50 transition"
                    aria-label="Delete report"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </aside>

          {/* Split/Tabbed Document Workspace */}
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

                {/* Workspace Tabs (mobile/tablet/laptop; all panels display stacked on xl+) */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-2.5">
                  <div className="flex gap-1.5 rounded-xl bg-white border border-[#E2E8F0] p-1 xl:hidden">
                    {[
                      ['text', 'Extracted Text'],
                      ['values', `Preserved Values (${selected.preservedValues?.length || 0})`],
                      ['summary', 'AI Summary'],
                    ].map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setActiveTab(key)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          activeTab === key ? 'bg-[#0D9488] text-white' : 'text-[#475569] hover:bg-slate-100'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={handleSaveText} className="hn-btn-secondary py-1.5 px-3 text-xs">
                      <Save className="h-3.5 w-3.5" /> Save Text
                    </button>
                    <button type="button" onClick={handleSummarize} disabled={summarizing || !editableText.trim()} className="hn-btn-primary py-1.5 px-3 text-xs">
                      {summarizing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                      {summarizing ? 'Summarizing...' : 'Summarize with AI'}
                    </button>
                  </div>
                </div>

                {/* Source Extracted Text */}
                <div className={`hn-card p-5 space-y-3 ${activeTab === 'text' ? 'block' : 'hidden xl:block'}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-bold text-[#0F172A]">Source Extracted Text</h2>
                      <span className="rounded-full bg-slate-100 border border-[#E2E8F0] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#475569]">Source OCR Text</span>
                    </div>
                    <p className="text-[11px] text-[#64748B]">
                      Engine: {selected.ocrEngine || '—'} {selected.ocrConfidence != null ? `· Confidence: ${selected.ocrConfidence}%` : ''}
                    </p>
                  </div>
                  <textarea
                    rows={8}
                    className="hn-input font-mono text-xs leading-relaxed"
                    placeholder="Extracted OCR text appears here. Review or fix any misread characters before summarizing."
                    value={editableText}
                    onChange={(e) => setEditableText(e.target.value)}
                  />
                </div>

                {/* Preserved Numeric Table */}
                {selected.preservedValues?.length > 0 && (
                  <div className={`hn-card overflow-hidden ${activeTab === 'values' ? 'block' : 'hidden xl:block'}`}>
                    <div className="px-5 py-3 bg-[#F8FAFC] border-b border-[#E2E8F0]">
                      <h2 className="text-sm font-bold text-[#0F172A]">Preserved Numeric Values, Units &amp; Reference Ranges</h2>
                      <p className="text-[11px] text-[#64748B]">Indexed directly from reviewed text without altering numbers.</p>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-[#E2E8F0] text-[#64748B] bg-white">
                          <tr>
                            <th className="px-5 py-2.5 font-semibold">Parameter</th>
                            <th className="px-3 py-2.5 font-semibold">Value</th>
                            <th className="px-3 py-2.5 font-semibold">Unit</th>
                            <th className="px-5 py-2.5 font-semibold">Reference Range</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2E8F0]">
                          {selected.preservedValues.map((v, idx) => (
                            <tr key={idx} className="hover:bg-[#F8FAFC]">
                              <td className="px-5 py-2.5 font-medium text-[#334155]">{v.parameter}</td>
                              <td className="px-3 py-2.5 font-bold text-[#0F172A] tabular-nums">{v.value}</td>
                              <td className="px-3 py-2.5 text-[#475569]">{v.unit || '—'}</td>
                              <td className="px-5 py-2.5 text-[#475569]">{v.referenceRange || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* AI Summary Card */}
                {selected.summaryText ? (
                  <div className={`hn-card p-5 space-y-4 ${activeTab === 'summary' ? 'block' : 'hidden xl:block'}`}>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-bold text-[#0F172A]">Plain-Language Educational Summary</h2>
                      <span className="rounded-full bg-[#F0FDFA] border border-[#CCFBF1] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#0F766E]">
                        AI Interpretation (Not Diagnosis)
                      </span>
                    </div>
                    <p className="text-sm text-[#334155] leading-relaxed whitespace-pre-wrap">{selected.summaryText}</p>

                    {selected.terminology?.length > 0 && (
                      <div className="space-y-2">
                        <h3 className="hn-eyebrow">Medical Terminology Explained</h3>
                        <div className="grid gap-2.5 sm:grid-cols-2">
                          {selected.terminology.map((t, i) => (
                            <div key={i} className="rounded-xl bg-[#F0FDFA] border border-[#CCFBF1] p-3 text-xs">
                              <p className="font-bold text-[#0B2336]">{t.term}</p>
                              <p className="text-[#475569] mt-0.5 leading-relaxed">{t.explanation}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {selected.questionsForDoctor?.length > 0 && (
                      <div className="space-y-1.5">
                        <h3 className="hn-eyebrow">Questions to Discuss with Your Doctor</h3>
                        <ul className="list-disc pl-5 text-xs text-[#334155] space-y-1 leading-relaxed">
                          {selected.questionsForDoctor.map((q, i) => <li key={i}>{q}</li>)}
                        </ul>
                      </div>
                    )}
                  </div>
                ) : activeTab === 'summary' ? (
                  <div className="hn-card p-8 text-center space-y-3">
                    <Sparkles className="h-6 w-6 text-[#0D9488] mx-auto" />
                    <p className="text-sm font-semibold text-[#0F172A]">Ready to summarize this report</p>
                    <p className="text-xs text-[#64748B] max-w-md mx-auto">Review the extracted text and click <strong>Summarize with AI</strong> to generate a calm plain-language explanation and questions for your doctor.</p>
                  </div>
                ) : null}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
