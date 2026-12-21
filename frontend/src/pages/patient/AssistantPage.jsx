import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Bot,
  MessageSquarePlus,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Send,
  ShieldAlert,
  Stethoscope,
  Trash2,
  User,
} from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { DisclaimerBanner, LoadingState } from '../../components/UI.jsx';
import { AiOrb, TypingIndicator } from '../../components/MedicalVisuals.jsx';
import SafeMarkdown from '../../components/SafeMarkdown.jsx';
import { formatDateTime } from '../../utils/format.js';

const SUGGESTED_PROMPTS = {
  EN: [
    'What does a Complete Blood Count (CBC) test generally measure?',
    'Which specialist should I consult for recurring knee stiffness?',
    'What routine preventive health checkups are common for adults?',
    'Explain what HbA1c means in simple language.',
  ],
  HI: [
    'CBC (Complete Blood Count) टेस्ट सामान्य रूप से क्या जांचता है?',
    'लगातार घुटने के दर्द के लिए किस विशेषज्ञ डॉक्टर से मिलें?',
    'HbA1c टेस्ट का मतलब सरल भाषा में समझाएं।',
    'वयस्कों के लिए सामान्य वार्षिक स्वास्थ्य जांच क्या होती हैं?',
  ],
};

export default function AssistantPage() {
  const { user } = useAuth();
  const toast = useToast();
  const bottomRef = useRef(null);

  const [language, setLanguage] = useState(user?.preferredLanguage || localStorage.getItem('hn_lang') || 'EN');
  const [status, setStatus] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [historySearch, setHistorySearch] = useState('');
  const [historyOpen, setHistoryOpen] = useState(true);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const loadConversations = async (selectFirst = false) => {
    const [stRes, listRes] = await Promise.all([
      api.get('/assistant/status'),
      api.get('/assistant/conversations'),
    ]);
    setStatus(stRes.data);
    setConversations(listRes.data);
    if (selectFirst && listRes.data.length > 0 && !activeId) {
      await openConversation(listRes.data[0].id);
    }
  };

  useEffect(() => {
    loadConversations(true)
      .catch((err) => toast.error(getApiError(err)))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const filteredConversations = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((c) => (c.title || '').toLowerCase().includes(q));
  }, [conversations, historySearch]);

  const openConversation = async (id) => {
    setActiveId(id);
    try {
      const res = await api.get(`/assistant/conversations/${id}`);
      setMessages(res.data.messages || []);
      if (res.data.language) setLanguage(res.data.language);
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const handleNewChat = async () => {
    try {
      const res = await api.post('/assistant/conversations', { language });
      setActiveId(res.data.id);
      setMessages([]);
      setConversations((prev) => [
        { id: res.data.id, title: res.data.title, language: res.data.language, updatedAt: new Date().toISOString() },
        ...prev,
      ]);
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const handleDeleteChat = async (id, e) => {
    e.stopPropagation();
    try {
      await api.delete(`/assistant/conversations/${id}`);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeId === id) {
        setActiveId(null);
        setMessages([]);
      }
      toast.success('Conversation deleted.');
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const sendMessage = async (textOverride) => {
    const content = (textOverride ?? input).trim();
    if (!content || sending) return;
    setSending(true);
    setInput('');

    let targetId = activeId;
    let tempUserId = null;
    try {
      if (!targetId) {
        const created = await api.post('/assistant/conversations', { language });
        targetId = created.data.id;
        setActiveId(targetId);
      }

      tempUserId = `temp-${Date.now()}`;
      const tempUser = {
        id: tempUserId,
        sender: 'USER',
        content,
        safetyFlag: 'NONE',
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, tempUser]);

      const res = await api.post(`/assistant/conversations/${targetId}/messages`, {
        content,
        language,
      });

      setMessages((prev) => [
        ...prev.filter((m) => m.id !== tempUserId),
        res.data.userMessage,
        res.data.assistantMessage,
      ]);

      setConversations((prev) => {
        const filtered = prev.filter((c) => c.id !== res.data.conversation.id);
        return [res.data.conversation, ...filtered];
      });
    } catch (err) {
      if (tempUserId) {
        setMessages((prev) => prev.filter((m) => m.id !== tempUserId));
      }
      setInput(content);
      toast.error(getApiError(err));
    } finally {
      setSending(false);
    }
  };

  if (loading) return <LoadingState message="Initializing AI assistant..." />;

  return (
    <div className="space-y-4 fade-in">
      {!status?.groqConfigured && (
        <DisclaimerBanner variant="warning" title="Groq API Key Not Configured">
          Live AI responses require setting <code>GROQ_API_KEY</code> on the backend server (configurable model: <code>{status?.model || 'openai/gpt-oss-120b'}</code>). Emergency keyword detection remains active.
        </DisclaimerBanner>
      )}

      <div className="hn-card overflow-hidden flex flex-col lg:flex-row min-h-[calc(100vh-148px)] max-h-[820px]">
        {/* Collapsible Conversation History Sidebar */}
        {historyOpen && (
          <aside className="lg:w-72 shrink-0 border-b lg:border-b-0 lg:border-r border-[#E2E8F0] bg-[#F8FAFC] flex flex-col max-h-60 lg:max-h-none">
            <div className="p-3.5 border-b border-[#E2E8F0] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#475569]">Conversations</p>
                <button
                  type="button"
                  onClick={() => setHistoryOpen(false)}
                  className="p-1 rounded-lg text-[#64748B] hover:bg-slate-200/70"
                  aria-label="Hide conversation history"
                >
                  <PanelLeftClose className="h-4 w-4" />
                </button>
              </div>
              <button type="button" onClick={handleNewChat} className="hn-btn-primary w-full py-2 text-xs">
                <MessageSquarePlus className="h-4 w-4" /> New Conversation
              </button>
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-[#94A3B8] absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Search conversations..."
                  className="w-full rounded-lg border border-[#E2E8F0] bg-white pl-8 pr-2.5 py-1.5 text-xs text-[#0F172A] placeholder-[#94A3B8] focus:border-[#0D9488] focus:outline-none"
                  aria-label="Search conversations"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {filteredConversations.length === 0 ? (
                <p className="px-3 py-6 text-xs text-[#94A3B8] text-center">
                  {historySearch ? 'No matching conversations.' : 'No saved conversations yet.'}
                </p>
              ) : (
                filteredConversations.map((c) => (
                  <div
                    key={c.id}
                    className={`group flex items-center justify-between gap-1 rounded-xl px-2 py-1.5 transition ${
                      activeId === c.id ? 'bg-[#F0FDFA] border border-[#CCFBF1] text-[#0F766E]' : 'border border-transparent hover:bg-white text-[#334155]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => openConversation(c.id)}
                      className="min-w-0 flex-1 rounded-lg px-1 py-0.5 text-left focus:outline-none focus:ring-2 focus:ring-[#0D9488]/30"
                    >
                      <p className="text-xs font-semibold truncate">{c.title}</p>
                      <p className="text-[11px] text-[#64748B] mt-0.5">{c.language} · {formatDateTime(c.updatedAt)}</p>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteChat(c.id, e)}
                      className="shrink-0 opacity-60 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 p-1.5 rounded-lg text-[#94A3B8] hover:text-[#DC2626] hover:bg-red-50 transition"
                      aria-label="Delete conversation"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </aside>
        )}

        {/* Main Chat Surface */}
        <section className="flex-1 min-w-0 flex flex-col bg-white">
          {/* Chat Header */}
          <div className="border-b border-[#E2E8F0] px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3 bg-white shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              {!historyOpen && (
                <button
                  type="button"
                  onClick={() => setHistoryOpen(true)}
                  className="p-1.5 rounded-lg border border-[#E2E8F0] text-[#475569] hover:bg-slate-50"
                  aria-label="Show conversation history"
                >
                  <PanelLeftOpen className="h-4 w-4" />
                </button>
              )}
              <AiOrb size="sm" active={sending} />
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#0B2336] truncate flex items-center gap-1.5">
                  AI Healthcare Assistant
                  {status?.groqConfigured && (
                    <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500 hn-live-dot shrink-0" title="Groq AI connected" />
                  )}
                </p>
                <p className="text-[11px] text-[#64748B] truncate">
                  Model: {status?.groqConfigured ? status.model : 'Not configured'} · Educational Guidance Only
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="inline-flex rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-0.5">
                {['EN', 'HI'].map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLanguage(code)}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                      language === code ? 'bg-white text-[#0D9488] shadow-sm' : 'text-[#64748B] hover:text-[#0F172A]'
                    }`}
                  >
                    {code === 'EN' ? 'English' : 'हिन्दी'}
                  </button>
                ))}
              </div>
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-[#FEF2F2] border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-[#DC2626]">
                <ShieldAlert className="h-3 w-3" /> 108 / 112
              </span>
            </div>
          </div>

          {/* Scrollable Message Thread */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-5 bg-[#F8FAFC]/70">
            {messages.length === 0 ? (
              <div className="relative h-full flex flex-col items-center justify-center text-center py-8 px-2 space-y-5 overflow-hidden rounded-2xl">
                <div className="pointer-events-none absolute inset-0 hn-mesh-hero opacity-60" aria-hidden="true" />
                <div className="relative flex flex-col items-center space-y-4">
                  <AiOrb size="lg" active />
                  <div className="max-w-md space-y-1.5">
                    <h2 className="text-xl font-extrabold tracking-tight text-[#0B2336]">
                      {language === 'HI' ? 'नमस्ते! मैं आपकी क्या सहायता कर सकता हूँ?' : 'How can I help you navigate care today?'}
                    </h2>
                    <p className="text-xs sm:text-[13px] text-[#475569] leading-relaxed">
                      {language === 'HI'
                        ? 'सामान्य स्वास्थ्य जानकारी, मेडिकल शब्दों का सरल अर्थ या किस विशेषज्ञ से मिलें—यह पूछें। यह डॉक्टर का विकल्प नहीं है।'
                        : 'Ask general health questions, understand lab terminology, or learn which specialist to consult. Not a replacement for a doctor.'}
                    </p>
                  </div>
                </div>
                <div className="relative grid gap-2.5 sm:grid-cols-2 max-w-2xl w-full">
                  {SUGGESTED_PROMPTS[language].map((prompt, idx) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendMessage(prompt)}
                      className={`group text-left rounded-2xl border border-[#E2E8F0] bg-white/95 hover:border-[#0D9488]/45 hover:bg-[#F0FDFA]/50 px-4 py-3.5 text-xs font-medium text-[#334155] transition-all duration-200 flex items-start justify-between gap-2 hn-card-hover hn-reveal hn-stagger-${idx + 1}`}
                    >
                      <span className="leading-relaxed">{prompt}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#94A3B8] group-hover:text-[#0D9488] transition-colors" />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => {
                const isUser = m.sender === 'USER';
                const isEmergency = m.safetyFlag === 'EMERGENCY_GUIDANCE';
                return (
                  <div key={m.id} className={`flex items-start gap-3 fade-in ${isUser ? 'flex-row-reverse' : ''}`}>
                    {isUser ? (
                      <div className="h-8 w-8 rounded-xl shrink-0 flex items-center justify-center bg-[#0B2336] text-white shadow-sm">
                        <User className="h-4 w-4" />
                      </div>
                    ) : isEmergency ? (
                      <div className="h-8 w-8 rounded-xl shrink-0 flex items-center justify-center bg-[#DC2626] text-white shadow-sm">
                        <AlertTriangle className="h-4 w-4" />
                      </div>
                    ) : (
                      <AiOrb size="xs" className="mt-0.5" />
                    )}
                    <div className={`max-w-[85%] sm:max-w-[78%] space-y-1.5 ${isUser ? 'items-end flex flex-col' : ''}`}>
                      <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        isUser
                          ? 'bg-gradient-to-br from-[#0B2336] to-[#10314B] text-white rounded-tr-sm whitespace-pre-wrap shadow-sm'
                          : isEmergency
                            ? 'bg-[#FEF2F2] border border-red-300 text-red-950 rounded-tl-sm shadow-sm'
                            : 'bg-white border border-[#E2E8F0] text-[#0F172A] rounded-tl-sm shadow-sm'
                      }`}>
                        {isUser ? m.content : <SafeMarkdown content={m.content} />}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#64748B] px-1">
                        {!isUser && m.suggestedSpecialty && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] px-2.5 py-0.5 text-[#0F766E] font-medium">
                            <Stethoscope className="h-3 w-3" /> Suggested specialty: {m.suggestedSpecialty}
                          </span>
                        )}
                        <span>{formatDateTime(m.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}

            {sending && (
              <TypingIndicator label={language === 'HI' ? 'सुरक्षित उत्तर तैयार किया जा रहा है...' : 'Preparing safe educational guidance...'} />
            )}
            <div ref={bottomRef} />
          </div>

          {/* Sticky Composer */}
          <form
            onSubmit={(e) => { e.preventDefault(); sendMessage(); }}
            className="border-t border-[#E2E8F0] bg-white p-3.5 sm:px-5 space-y-2 shrink-0"
          >
            <div className="flex gap-2">
              <input
                type="text"
                className="hn-input flex-1"
                placeholder={language === 'HI' ? 'अपना सामान्य स्वास्थ्य प्रश्न लिखें...' : 'Ask a general healthcare question...'}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={sending}
                maxLength={4000}
              />
              <button type="submit" disabled={sending || !input.trim()} className="hn-btn-primary px-5 shrink-0">
                <Send className="h-4 w-4" />
                <span className="hidden sm:inline">Send</span>
              </button>
            </div>
            <p className="text-[11px] text-[#64748B] px-1">
              Educational guidance only — not a doctor, confirmed diagnosis, or prescription. Call <strong className="text-[#DC2626]">108 / 112</strong> in emergencies.
            </p>
          </form>
        </section>
      </div>
    </div>
  );
}
