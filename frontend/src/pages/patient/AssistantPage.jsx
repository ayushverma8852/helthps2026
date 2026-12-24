import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  MessageSquarePlus,
  RefreshCw,
  Send,
  ShieldAlert,
  Stethoscope,
  Trash2,
  User,
} from 'lucide-react';
import api, { AI_TIMEOUT_MS, getApiError } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { DisclaimerBanner, LoadingState, PageHeader } from '../../components/UI.jsx';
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

  const [language, setLanguage] = useState(user?.preferredLanguage || 'EN');
  const [status, setStatus] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [sending, setSending] = useState(false);

  const loadConversations = async (selectFirst = false) => {
    setLoadError('');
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

  const retryLoad = () => {
    setLoading(true);
    loadConversations(true)
      .catch((err) => {
        const message = getApiError(err);
        setLoadError(message);
        toast.error(message);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadConversations(true)
      .catch((err) => {
        const message = getApiError(err);
        setLoadError(message);
        toast.error(message);
      })
      .finally(() => setLoading(false));

    const handleRestored = () => {
      loadConversations(false).catch(() => {});
    };
    window.addEventListener('hn:connection-restored', handleRestored);
    return () => window.removeEventListener('hn:connection-restored', handleRestored);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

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
        setConversations((prev) => [
          { id: created.data.id, title: created.data.title, language: created.data.language, updatedAt: new Date().toISOString() },
          ...prev.filter((c) => c.id !== created.data.id),
        ]);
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

      const res = await api.post(
        `/assistant/conversations/${targetId}/messages`,
        {
          content,
          language,
        },
        { timeout: AI_TIMEOUT_MS }
      );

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
    <div className="space-y-5 fade-in">
      <PageHeader
        title="Health assistant"
        subtitle="Ask general healthcare questions in English or Hindi, understand medical terms, and find the right specialty."
        actions={
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-md border border-line bg-surface p-0.5">
              {['EN', 'HI'].map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLanguage(code)}
                  className={`rounded px-3 py-1 text-xs font-medium transition ${
                    language === code ? 'bg-brand-700 text-white' : 'text-ink-secondary hover:bg-subtle'
                  }`}
                >
                  {code === 'EN' ? 'English' : 'हिन्दी'}
                </button>
              ))}
            </div>
            <button onClick={handleNewChat} className="hn-btn-primary py-1.5 text-xs">
              <MessageSquarePlus className="h-3.5 w-3.5" /> New chat
            </button>
          </div>
        }
      />

      {loadError && (
        <DisclaimerBanner variant="warning" title="Unable to load assistant">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{loadError}</span>
            <button type="button" onClick={retryLoad} className="hn-btn-secondary py-1 px-3 text-xs">
              <RefreshCw className="h-3.5 w-3.5" /> Retry
            </button>
          </div>
        </DisclaimerBanner>
      )}

      {!loadError && status && !status.groqConfigured && (
        <DisclaimerBanner variant="warning" title="Live AI not configured">
          Live responses require setting <code>GROQ_API_KEY</code> on the backend server (model: <code>{status?.model || 'openai/gpt-oss-120b'}</code>). Emergency keyword detection remains active.
        </DisclaimerBanner>
      )}

      <div className="grid gap-6 lg:grid-cols-12 min-h-[580px]">
        {/* History Sidebar */}
        <aside className="lg:col-span-3 flex flex-col max-h-[640px] lg:border-r lg:border-line lg:pr-4">
          <p className="px-2 pb-2 text-xs font-medium text-ink-muted border-b border-line">Conversations</p>
          <div className="flex-1 overflow-y-auto divide-y divide-line mt-1">
            {conversations.length === 0 ? (
              <p className="px-2 py-6 text-xs text-ink-muted">No saved conversations yet.</p>
            ) : (
              conversations.map((c) => (
                <div
                  key={c.id}
                  className={`group flex items-center justify-between gap-1 py-2 px-2 transition border-l-2 ${
                    activeId === c.id ? 'border-brand-700 bg-brand-50/70 text-ink' : 'border-transparent hover:bg-subtle/60 text-ink-secondary'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => openConversation(c.id)}
                    className="min-w-0 flex-1 text-left focus:outline-none focus:ring-2 focus:ring-brand-700/30 rounded"
                  >
                    <p className="text-xs font-medium truncate">{c.title}</p>
                    <p className="text-[11px] text-ink-muted mt-0.5">{c.language} · {formatDateTime(c.updatedAt)}</p>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteChat(c.id, e)}
                    className="shrink-0 opacity-60 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 p-1 rounded text-ink-muted hover:text-rose-700 transition"
                    aria-label="Delete conversation"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </aside>

        {/* Chat Window */}
        <section className="lg:col-span-9 hn-card flex flex-col overflow-hidden max-h-[640px]">
          <div className="border-b border-line px-5 py-3 flex items-center justify-between bg-surface">
            <div className="flex items-center gap-2.5">
              <div className="h-7 w-7 rounded-md bg-brand-700 text-accent flex items-center justify-center">
                <Bot className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-ink">AyuSetu Assistant</p>
                <p className="text-[11px] text-ink-muted">Educational guidance only — not a diagnosis</p>
              </div>
            </div>
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium text-rose-700">
              <ShieldAlert className="h-3.5 w-3.5" /> Emergency: 108 / 112
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-8 space-y-5">
                <div className="max-w-md space-y-1.5">
                  <h2 className="font-serif text-2xl font-medium text-ink">
                    {language === 'HI' ? 'नमस्ते! मैं आपकी क्या सहायता कर सकता हूँ?' : 'How can I help today?'}
                  </h2>
                  <p className="text-xs text-ink-secondary leading-relaxed">
                    {language === 'HI'
                      ? 'सामान्य स्वास्थ्य जानकारी, मेडिकल शब्दों का सरल अर्थ या किस विशेषज्ञ से मिलें—यह पूछें। यह डॉक्टर का विकल्प नहीं है।'
                      : 'Ask general health questions, understand lab terms, or learn which specialist to consult. Not a replacement for a doctor.'}
                  </p>
                </div>
                <div className="grid gap-2 sm:grid-cols-2 max-w-2xl w-full">
                  {SUGGESTED_PROMPTS[language].map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendMessage(prompt)}
                      className="text-left rounded-md border border-line bg-canvas/70 hover:bg-brand-50 hover:border-brand-700/40 px-3.5 py-2.5 text-xs text-ink-secondary hover:text-ink transition"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => {
                const isUser = m.sender === 'USER';
                const isEmergency = m.safetyFlag === 'EMERGENCY_GUIDANCE';
                return (
                  <div key={m.id} className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
                    <div className={`h-7 w-7 rounded-md shrink-0 flex items-center justify-center ${
                      isUser ? 'bg-brand-700 text-white' : isEmergency ? 'bg-rose-700 text-white' : 'bg-subtle text-brand-700 border border-line'
                    }`}>
                      {isUser ? <User className="h-3.5 w-3.5" /> : isEmergency ? <AlertTriangle className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
                    </div>
                    <div className={`max-w-[82%] space-y-1.5 ${isUser ? 'items-end flex flex-col' : ''}`}>
                      <div className={`rounded-lg px-4 py-3 text-sm leading-relaxed ${
                        isUser
                          ? 'bg-brand-700 text-white whitespace-pre-wrap'
                          : isEmergency
                            ? 'bg-rose-50 border border-rose-200 text-rose-950'
                            : 'bg-subtle/70 border border-line text-ink'
                      }`}>
                        {isUser ? m.content : <SafeMarkdown content={m.content} />}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-ink-muted px-0.5">
                        {!isUser && m.suggestedSpecialty && (
                          <span className="inline-flex items-center gap-1 rounded bg-accent-soft border border-accent-border px-2 py-0.5 text-brand-700 font-medium">
                            <Stethoscope className="h-3 w-3" /> Suggested: {m.suggestedSpecialty}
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
              <div className="flex items-start gap-3">
                <div className="h-7 w-7 rounded-md bg-subtle border border-line text-brand-700 flex items-center justify-center">
                  <Bot className="h-3.5 w-3.5" />
                </div>
                <div className="rounded-lg bg-subtle border border-line px-4 py-3 flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-700/60 animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-700/60 animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-700/60 animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={(e) => { e.preventDefault(); sendMessage(); }}
            className="border-t border-line bg-surface p-3.5 space-y-2"
          >
            <div className="flex gap-2">
              <input
                type="text"
                className="hn-input flex-1"
                placeholder={language === 'HI' ? 'अपना सामान्य स्वास्थ्य प्रश्न लिखें...' : 'Type your general healthcare question...'}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={sending}
                maxLength={4000}
              />
              <button type="submit" disabled={sending || !input.trim()} className="hn-btn-primary px-4">
                <Send className="h-4 w-4" />
                <span className="hidden sm:inline">Send</span>
              </button>
            </div>
            <p className="text-[11px] text-ink-muted px-0.5">
              Educational guidance only — never diagnoses or prescriptions. Call 108 / 112 in emergencies.
            </p>
          </form>
        </section>
      </div>
    </div>
  );
}
