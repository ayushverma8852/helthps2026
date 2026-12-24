import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  AudioLines,
  Bot,
  MapPin,
  MessageSquarePlus,
  Mic,
  MicOff,
  Pause,
  Play,
  RefreshCw,
  Send,
  ShieldAlert,
  Square,
  Stethoscope,
  Trash2,
  User,
  Volume2,
  X,
} from 'lucide-react';
import api, { AI_TIMEOUT_MS, getApiError } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { DisclaimerBanner, LoadingState, PageHeader } from '../../components/UI.jsx';
import SafeMarkdown from '../../components/SafeMarkdown.jsx';
import VoiceWaveform from '../../components/VoiceWaveform.jsx';
import { useSpeechPlayback } from '../../hooks/useSpeechPlayback.js';
import { formatDateTime } from '../../utils/format.js';
import { loadCoarseLocation } from '../../utils/geo.js';
import {
  SPEECH_RATES,
  VOICE_LANGUAGE_LIST,
  createVoiceRecognizer,
  getVoiceLanguageConfig,
  isSpeechRecognitionSupported,
  normalizeVoiceLanguage,
  shouldPreventMicCapture,
} from '../../utils/voice.js';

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
  HINGLISH: [
    'CBC test normally kya check karta hai?',
    'Lagatar ghutne ke dard ke liye kis specialist doctor se milna chahiye?',
    'HbA1c test ka matlab simple language mein samjhao.',
    'Adults ke liye routine annual health checkups kya hote hain?',
  ],
};

export default function AssistantPage() {
  const { user } = useAuth();
  const toast = useToast();
  const bottomRef = useRef(null);
  const recognizerRef = useRef(null);

  const [language, setLanguage] = useState(() => normalizeVoiceLanguage(user?.preferredLanguage || 'EN'));
  const [status, setStatus] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [sending, setSending] = useState(false);

  // Explicit opt-in consent only — OFF by default; shares coarse area text only (no GPS coordinates or PIN code).
  const [shareLocationConsent, setShareLocationConsent] = useState(false);
  const [coarseArea] = useState(() => loadCoarseLocation());

  // Voice assistant state (explicit user activation only — never auto-starts mic)
  const recognitionSupported = isSpeechRecognitionSupported();
  const playback = useSpeechPlayback();
  const [voiceModeOpen, setVoiceModeOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [voiceError, setVoiceError] = useState('');
  const [lastAssistantReply, setLastAssistantReply] = useState(null);

  const activeLangCfg = getVoiceLanguageConfig(language);

  const stopListening = () => {
    recognizerRef.current?.stop();
    setIsListening(false);
  };

  const abortListening = () => {
    recognizerRef.current?.abort();
    setIsListening(false);
    setInterimTranscript('');
  };

  // Echo prevention: immediately abort mic if TTS starts speaking (Requirement 14)
  useEffect(() => {
    if (shouldPreventMicCapture(playback.status) && isListening) {
      abortListening();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playback.status, isListening]);

  // Stop recognition and speech playback when leaving the page (Requirement 32)
  useEffect(() => {
    return () => {
      recognizerRef.current?.abort();
    };
  }, []);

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
    abortListening();
    playback.stop();
    setActiveId(id);
    try {
      const res = await api.get(`/assistant/conversations/${id}`);
      setMessages(res.data.messages || []);
      if (res.data.language) setLanguage(normalizeVoiceLanguage(res.data.language));
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const handleNewChat = async () => {
    abortListening();
    playback.stop();
    try {
      const res = await api.post('/assistant/conversations', { language });
      setActiveId(res.data.id);
      setMessages([]);
      setLastAssistantReply(null);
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
        abortListening();
        playback.stop();
        setActiveId(null);
        setMessages([]);
        setLastAssistantReply(null);
      }
      toast.success('Conversation deleted.');
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const startVoiceCapture = () => {
    setVoiceError('');
    playback.clearError();

    if (!recognitionSupported) {
      setVoiceError('Speech recognition is not supported in this browser. Try Chrome or Edge, or use text input below.');
      return;
    }

    // Never allow mic to open while the assistant is speaking (echo prevention).
    if (shouldPreventMicCapture(playback.status)) {
      playback.stop();
    }

    recognizerRef.current?.abort();
    const recognizer = createVoiceRecognizer({
      language,
      continuous: false,
      interimResults: true,
      onStart: () => {
        setIsListening(true);
        setInterimTranscript('');
      },
      onInterim: (text) => {
        setInterimTranscript(text);
      },
      onFinal: (finalText) => {
        setInterimTranscript('');
        setInput((prev) => (prev.trim() ? `${prev.trim()} ${finalText}` : finalText));
      },
      onError: (_code, message) => {
        setVoiceError(message);
        setIsListening(false);
        setInterimTranscript('');
      },
      onEnd: () => {
        setIsListening(false);
        setInterimTranscript('');
      },
    });
    recognizerRef.current = recognizer;
    recognizer.start(language);
  };

  const toggleMic = () => {
    if (isListening) {
      stopListening();
    } else {
      startVoiceCapture();
    }
  };

  const handleToggleSpeaker = (message) => {
    if (playback.activeMessageId === message.id) {
      if (playback.isSpeaking) {
        playback.pause();
      } else if (playback.isPaused) {
        playback.resume();
      } else {
        playback.stop();
      }
      return;
    }
    abortListening(); // Echo prevention
    playback.speak(message.id, message.content, language, {
      prioritizeEmergency: message.safetyFlag === 'EMERGENCY_GUIDANCE',
    });
  };

  const sendMessage = async (textOverride) => {
    const content = (textOverride ?? input).trim();
    if (!content || sending) return;

    abortListening();
    setSending(true);
    setInput('');
    setInterimTranscript('');
    setVoiceError('');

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

      const payload = {
        content,
        language,
      };
      if (shareLocationConsent && coarseArea) {
        payload.locationContext = coarseArea;
      }

      const res = await api.post(
        `/assistant/conversations/${targetId}/messages`,
        payload,
        { timeout: AI_TIMEOUT_MS }
      );

      const botMsg = res.data.assistantMessage;
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== tempUserId),
        res.data.userMessage,
        botMsg,
      ]);
      setLastAssistantReply(botMsg);

      setConversations((prev) => {
        const filtered = prev.filter((c) => c.id !== res.data.conversation.id);
        return [res.data.conversation, ...filtered];
      });

      // Auto-playback is strictly optional and OFF by default (Requirement 28)
      if (playback.autoPlay && playback.supported && botMsg?.content) {
        abortListening();
        playback.speak(botMsg.id, botMsg.content, language, {
          prioritizeEmergency: botMsg.safetyFlag === 'EMERGENCY_GUIDANCE',
        });
      }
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

  const voiceState = isListening
    ? 'listening'
    : sending
      ? 'processing'
      : playback.isSpeaking
        ? 'speaking'
        : 'idle';

  const voiceStatusLabel =
    voiceState === 'listening'
      ? `Listening (${activeLangCfg.shortLabel})...`
      : voiceState === 'processing'
        ? 'Processing your question...'
        : voiceState === 'speaking'
          ? 'Speaking response (mic paused to avoid echo)...'
          : playback.isPaused
            ? 'Playback paused'
            : 'Ready — click the microphone when you want to speak';

  if (loading) return <LoadingState message="Initializing AI assistant..." />;

  const prompts = SUGGESTED_PROMPTS[language] || SUGGESTED_PROMPTS.EN;

  return (
    <div className="space-y-5 fade-in">
      <PageHeader
        title="Health assistant"
        subtitle="Ask general healthcare questions by typing or voice in English, Hindi, or Hinglish."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-md border border-line bg-surface p-0.5" role="group" aria-label="Assistant language">
              {VOICE_LANGUAGE_LIST.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => {
                    abortListening();
                    setLanguage(lang.code);
                  }}
                  aria-pressed={language === lang.code}
                  className={`rounded px-2.5 py-1 text-xs font-medium transition ${
                    language === lang.code ? 'bg-brand-700 text-white' : 'text-ink-secondary hover:bg-subtle'
                  }`}
                >
                  {lang.shortLabel}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                if (voiceModeOpen) {
                  abortListening();
                  playback.stop();
                }
                setVoiceModeOpen((v) => !v);
              }}
              aria-pressed={voiceModeOpen}
              className={voiceModeOpen ? 'hn-btn-accent py-1.5 px-3 text-xs' : 'hn-btn-secondary py-1.5 px-3 text-xs'}
            >
              <AudioLines className="h-3.5 w-3.5" />
              {voiceModeOpen ? 'Close voice mode' : 'Voice mode'}
            </button>
            <button onClick={handleNewChat} className="hn-btn-primary py-1.5 text-xs">
              <MessageSquarePlus className="h-3.5 w-3.5" /> New chat
            </button>
          </div>
        }
      />

      {activeLangCfg.note && (
        <p className="text-[11px] text-ink-muted -mt-3">
          {activeLangCfg.note}
        </p>
      )}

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

      {(voiceError || playback.error) && (
        <DisclaimerBanner variant="warning" title="Voice input / playback notice">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{voiceError || playback.error}</span>
            <button
              type="button"
              onClick={() => { setVoiceError(''); playback.clearError(); }}
              className="text-xs underline font-medium"
            >
              Dismiss
            </button>
          </div>
        </DisclaimerBanner>
      )}

      {/* Dedicated Voice Conversation Mode Panel */}
      {voiceModeOpen && (
        <section
          aria-label="Voice conversation mode"
          className="hn-card p-5 sm:p-6 space-y-4 border-brand-700/25 fade-in"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-medium text-ink">Voice conversation mode</h2>
              <p className="text-xs text-ink-muted mt-0.5">{voiceStatusLabel}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                abortListening();
                playback.stop();
                setVoiceModeOpen(false);
              }}
              className="p-1.5 rounded-md text-ink-muted hover:bg-subtle"
              aria-label="Exit voice conversation mode"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-5 rounded-xl bg-subtle/60 border border-line p-4">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={toggleMic}
                disabled={sending || !recognitionSupported}
                aria-label={isListening ? 'Stop recording' : 'Start speaking'}
                aria-pressed={isListening}
                className={`h-14 w-14 rounded-full flex items-center justify-center transition shadow-card focus:outline-none focus:ring-2 focus:ring-accent ${
                  isListening
                    ? 'bg-rose-700 text-white animate-pulse'
                    : playback.isSpeaking
                      ? 'bg-amber-100 text-amber-900 border border-amber-300'
                      : 'bg-brand-700 text-white hover:bg-brand-800'
                } disabled:opacity-50`}
              >
                {isListening ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
              </button>
              <VoiceWaveform mode={voiceState} />
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="inline-flex items-center gap-1.5 text-ink-secondary">
                <span>Speed:</span>
                <select
                  aria-label="Speech playback speed"
                  className="hn-input py-1 px-2 text-xs w-20"
                  value={playback.rate}
                  onChange={(e) => playback.setRate(Number(e.target.value))}
                >
                  {SPEECH_RATES.map((r) => (
                    <option key={r} value={r}>{r}×</option>
                  ))}
                </select>
              </label>

              <label className="inline-flex items-center gap-1.5 text-ink-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={playback.autoPlay}
                  onChange={(e) => playback.setAutoPlay(e.target.checked)}
                  disabled={!playback.supported}
                  className="rounded border-line-strong text-brand-700 focus:ring-brand-700"
                />
                <span>Auto-speak replies</span>
              </label>

              {(playback.isSpeaking || playback.isPaused) && (
                <div className="inline-flex items-center gap-1">
                  {playback.isSpeaking ? (
                    <button type="button" onClick={playback.pause} className="hn-btn-secondary py-1 px-2.5 text-xs" aria-label="Pause playback">
                      <Pause className="h-3.5 w-3.5" /> Pause
                    </button>
                  ) : (
                    <button type="button" onClick={playback.resume} className="hn-btn-secondary py-1 px-2.5 text-xs" aria-label="Resume playback">
                      <Play className="h-3.5 w-3.5" /> Resume
                    </button>
                  )}
                  <button type="button" onClick={playback.stop} className="hn-btn-secondary py-1 px-2.5 text-xs" aria-label="Stop playback">
                    <Square className="h-3.5 w-3.5" /> Stop
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Editable live transcript before sending */}
          <div className="space-y-2">
            <label className="hn-label mb-0" htmlFor="voice-transcript-box">
              Review or edit transcript before sending
            </label>
            {interimTranscript && (
              <p className="text-xs italic text-brand-700 px-1" aria-live="polite">
                Hearing: “{interimTranscript}”
              </p>
            )}
            <div className="flex flex-col sm:flex-row gap-2">
              <textarea
                id="voice-transcript-box"
                rows={2}
                className="hn-input flex-1 text-sm"
                placeholder={
                  language === 'HI'
                    ? 'माइक दबाकर बोलें या यहाँ लिखें...'
                    : language === 'HINGLISH'
                      ? 'Mic click karke bolein ya yahan type karein...'
                      : 'Click the microphone to speak, or edit/type your message here...'
                }
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={sending}
                maxLength={4000}
              />
              <div className="flex sm:flex-col gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => sendMessage()}
                  disabled={sending || !input.trim()}
                  className="hn-btn-primary py-2 px-4 text-xs flex-1"
                >
                  <Send className="h-3.5 w-3.5" /> Confirm &amp; Send
                </button>
                {input && (
                  <button
                    type="button"
                    onClick={() => setInput('')}
                    disabled={sending}
                    className="hn-btn-secondary py-1.5 px-3 text-xs"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>

          {lastAssistantReply && (
            <div className="pt-2 border-t border-line flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
              <span className="truncate max-w-lg">
                Latest reply ready to listen{lastAssistantReply.safetyFlag === 'EMERGENCY_GUIDANCE' ? ' (emergency warning prioritized)' : ''}.
              </span>
              <button
                type="button"
                onClick={() => handleToggleSpeaker(lastAssistantReply)}
                className="hn-btn-secondary py-1 px-3 text-xs"
              >
                <Volume2 className="h-3.5 w-3.5" />
                {playback.activeMessageId === lastAssistantReply.id && playback.isSpeaking
                  ? 'Pause reply'
                  : 'Listen to latest reply'}
              </button>
            </div>
          )}

          <p className="text-[11px] text-ink-muted leading-relaxed">
            Privacy notice: AyuSetu never records or stores raw audio files. Depending on your browser, built-in speech recognition may send audio to the browser vendor for transcription. Educational guidance only — call <strong>108</strong> / <strong>112</strong> in emergencies.
          </p>
        </section>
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
          <div className="border-b border-line px-5 py-3 flex flex-wrap items-center justify-between gap-2 bg-surface">
            <div className="flex items-center gap-2.5">
              <div className="h-7 w-7 rounded-md bg-brand-700 text-accent flex items-center justify-center">
                <Bot className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-ink">AyuSetu Assistant</p>
                <p className="text-[11px] text-ink-muted">Educational guidance only — not a diagnosis</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {playback.supported && (
                <label className="hidden md:inline-flex items-center gap-1.5 text-[11px] text-ink-secondary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={playback.autoPlay}
                    onChange={(e) => playback.setAutoPlay(e.target.checked)}
                    className="rounded border-line-strong text-brand-700 focus:ring-brand-700"
                  />
                  Auto-speak
                </label>
              )}
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium text-rose-700">
                <ShieldAlert className="h-3.5 w-3.5" /> Emergency: 108 / 112
              </span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-8 space-y-5">
                <div className="max-w-md space-y-1.5">
                  <h2 className="font-serif text-2xl font-medium text-ink">
                    {language === 'HI'
                      ? 'नमस्ते! मैं आपकी क्या सहायता कर सकता हूँ?'
                      : language === 'HINGLISH'
                        ? 'Namaste! Main aapki kya madad kar sakta hoon?'
                        : 'How can I help today?'}
                  </h2>
                  <p className="text-xs text-ink-secondary leading-relaxed">
                    {language === 'HI'
                      ? 'सामान्य स्वास्थ्य जानकारी, मेडिकल शब्दों का सरल अर्थ या किस विशेषज्ञ से मिलें—यह पूछें। यह डॉक्टर का विकल्प नहीं है।'
                      : language === 'HINGLISH'
                        ? 'General health sawal, lab test meanings ya kis specialist se milna hai poochein. Yeh doctor ka vikalp nahi hai.'
                        : 'Ask general health questions, understand lab terms, or learn which specialist to consult. Not a replacement for a doctor.'}
                  </p>
                </div>
                <div className="grid gap-2 sm:grid-cols-2 max-w-2xl w-full">
                  {prompts.map((prompt) => (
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
                const isThisActive = playback.activeMessageId === m.id;
                const isThisSpeaking = isThisActive && playback.isSpeaking;
                const isThisPaused = isThisActive && playback.isPaused;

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
                        {!isUser && playback.supported && (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleToggleSpeaker(m)}
                              aria-label={
                                isThisSpeaking
                                  ? 'Pause response audio'
                                  : isThisPaused
                                    ? 'Resume response audio'
                                    : 'Listen to response'
                              }
                              className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 transition ${
                                isThisActive
                                  ? 'border-brand-700 bg-brand-50 text-brand-700 font-medium'
                                  : 'border-line bg-surface text-ink-secondary hover:border-brand-700/40 hover:text-brand-700'
                              }`}
                            >
                              {isThisSpeaking ? (
                                <Pause className="h-3 w-3" />
                              ) : isThisPaused ? (
                                <Play className="h-3 w-3" />
                              ) : (
                                <Volume2 className="h-3 w-3" />
                              )}
                              <span>{isThisSpeaking ? 'Pause' : isThisPaused ? 'Resume' : 'Listen'}</span>
                            </button>
                            {isThisActive && (
                              <button
                                type="button"
                                onClick={playback.stop}
                                aria-label="Stop response audio"
                                className="inline-flex items-center gap-0.5 rounded border border-line bg-surface px-1.5 py-0.5 text-ink-secondary hover:text-rose-700 transition"
                              >
                                <Square className="h-2.5 w-2.5" /> Stop
                              </button>
                            )}
                          </div>
                        )}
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
            {coarseArea && (
              <label className="flex items-start sm:items-center gap-2 text-[11px] text-ink-secondary cursor-pointer px-0.5">
                <input
                  type="checkbox"
                  checked={shareLocationConsent}
                  onChange={(e) => setShareLocationConsent(e.target.checked)}
                  className="mt-0.5 sm:mt-0 rounded border-line-strong text-brand-700 focus:ring-brand-700"
                />
                <span className="inline-flex flex-wrap items-center gap-1">
                  <MapPin className="h-3 w-3 text-brand-700 shrink-0" />
                  <span>
                    Include approximate area (<strong>{coarseArea}</strong>) for local context — exact GPS coordinates and PIN code are never sent.
                  </span>
                </span>
              </label>
            )}

            {/* Live interim transcription preview */}
            {(isListening || interimTranscript) && (
              <div
                role="status"
                aria-live="polite"
                className="flex items-center gap-2 rounded-md bg-rose-50 border border-rose-200 px-3 py-1.5 text-xs text-rose-900"
              >
                <span className="h-2 w-2 rounded-full bg-rose-600 animate-pulse shrink-0" />
                <span className="truncate">
                  {interimTranscript
                    ? `Listening: “${interimTranscript}”`
                    : `Listening in ${activeLangCfg.shortLabel}... speak now, then review text before sending.`}
                </span>
              </div>
            )}

            <div className="flex gap-2">
              <input
                type="text"
                className="hn-input flex-1"
                placeholder={
                  language === 'HI'
                    ? 'अपना सामान्य स्वास्थ्य प्रश्न लिखें या माइक दबाएं...'
                    : language === 'HINGLISH'
                      ? 'Apna health sawal type karein ya mic dabayein...'
                      : 'Type your general healthcare question or use the mic...'
                }
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={sending}
                maxLength={4000}
              />
              <button
                type="button"
                onClick={toggleMic}
                disabled={sending || !recognitionSupported}
                aria-label={isListening ? 'Stop voice input' : `Speak question in ${activeLangCfg.label}`}
                aria-pressed={isListening}
                title={
                  !recognitionSupported
                    ? 'Speech recognition is not supported in this browser'
                    : isListening
                      ? 'Stop listening'
                      : `Voice input (${activeLangCfg.speechLang})`
                }
                className={`inline-flex items-center justify-center rounded-md border px-3 transition focus:outline-none focus:ring-2 focus:ring-accent/70 disabled:opacity-50 disabled:cursor-not-allowed ${
                  isListening
                    ? 'border-rose-700 bg-rose-700 text-white animate-pulse'
                    : 'border-line-strong bg-surface text-brand-700 hover:bg-brand-50 hover:border-brand-700/50'
                }`}
              >
                {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
              <button type="submit" disabled={sending || !input.trim()} className="hn-btn-primary px-4">
                <Send className="h-4 w-4" />
                <span className="hidden sm:inline">Send</span>
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted px-0.5">
              <span>Educational guidance only — never diagnoses or prescriptions. Call 108 / 112 in emergencies.</span>
              <div className="inline-flex items-center gap-2">
                {playback.supported && (
                  <label className="inline-flex items-center gap-1">
                    <span className="sr-only">Speech speed</span>
                    <select
                      aria-label="Speech speed"
                      className="rounded border border-line bg-surface px-1.5 py-0.5 text-[11px] text-ink-secondary"
                      value={playback.rate}
                      onChange={(e) => playback.setRate(Number(e.target.value))}
                    >
                      {SPEECH_RATES.map((r) => (
                        <option key={r} value={r}>{r}×</option>
                      ))}
                    </select>
                  </label>
                )}
                <span>No raw audio stored.</span>
              </div>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
