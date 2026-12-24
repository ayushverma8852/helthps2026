import { SEARCH_RADII_KM } from './geo.js';

export const VOICE_LANGUAGES = {
  EN: {
    code: 'EN',
    label: 'English (India)',
    shortLabel: 'English',
    speechLang: 'en-IN',
    fallbackLangs: ['en-GB', 'en-US', 'en'],
    note: null,
  },
  HI: {
    code: 'HI',
    label: 'हिन्दी (Hindi)',
    shortLabel: 'हिन्दी',
    speechLang: 'hi-IN',
    fallbackLangs: ['hi'],
    note: null,
  },
  HINGLISH: {
    code: 'HINGLISH',
    label: 'Hinglish',
    shortLabel: 'Hinglish',
    speechLang: 'en-IN',
    fallbackLangs: ['hi-IN', 'en-GB', 'en-US', 'en'],
    note: 'Best-effort recognition (uses en-IN with hi-IN voice fallback). Edit transcript if needed.',
  },
};

export const VOICE_LANGUAGE_LIST = [VOICE_LANGUAGES.EN, VOICE_LANGUAGES.HI, VOICE_LANGUAGES.HINGLISH];
export const SPEECH_RATES = [0.75, 1.0, 1.25, 1.5];

export function normalizeVoiceLanguage(code) {
  if (!code) return 'EN';
  const upper = String(code).trim().toUpperCase();
  if (upper === 'HI' || upper === 'HI-IN' || upper === 'HINDI') return 'HI';
  if (upper === 'HINGLISH' || upper === 'HI-LATN' || upper === 'EN-HI') return 'HINGLISH';
  return 'EN';
}

export function getVoiceLanguageConfig(code) {
  return VOICE_LANGUAGES[normalizeVoiceLanguage(code)] || VOICE_LANGUAGES.EN;
}

export function getSpeechRecognitionConstructor(win = typeof window !== 'undefined' ? window : null) {
  if (!win) return null;
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported(win = typeof window !== 'undefined' ? window : null) {
  return Boolean(getSpeechRecognitionConstructor(win));
}

export function isSpeechSynthesisSupported(win = typeof window !== 'undefined' ? window : null) {
  return Boolean(win && win.speechSynthesis && typeof win.SpeechSynthesisUtterance === 'function');
}

export function shouldPreventMicCapture(playbackStatus) {
  return playbackStatus === 'speaking';
}

export function getRecognitionErrorMessage(errorCode) {
  switch (errorCode) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone permission was denied. Allow microphone access in your browser settings or type your question below.';
    case 'no-speech':
      return 'No speech was detected. Please try speaking clearly closer to the microphone, or type your message.';
    case 'audio-capture':
      return 'No microphone was found on this device. Please connect a microphone or use text input.';
    case 'network':
      return 'Browser speech recognition service could not be reached. Check your internet connection or use text input.';
    case 'language-not-supported':
      return 'Selected speech language is not supported by this browser. Try switching to English (India) or typing.';
    case 'aborted':
      return null;
    default:
      return 'Voice input stopped unexpectedly. Please try again or use text input.';
  }
}

export function pickBestVoice(voices, langCode) {
  if (!Array.isArray(voices) || voices.length === 0) return null;
  const cfg = getVoiceLanguageConfig(langCode);
  const candidates = [cfg.speechLang, ...(cfg.fallbackLangs || [])].map((l) => l.toLowerCase());

  for (const tag of candidates) {
    const exact = voices.find((v) => String(v.lang || '').toLowerCase() === tag);
    if (exact) return exact;
  }
  for (const tag of candidates) {
    const prefix = tag.split('-')[0];
    const match = voices.find((v) => String(v.lang || '').toLowerCase().startsWith(prefix));
    if (match) return match;
  }
  return null;
}

function stripInlineMarkdown(text) {
  if (!text) return '';
  return String(text)
    // Links: keep label, drop URL
    .replace(/\[([^\]\n]+)\]\([^)\n]+\)/g, '$1')
    // Inline code backticks
    .replace(/`([^`\n]+)`/g, '$1')
    // Bold & italic markers
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, '$1')
    .replace(/(?<![\p{L}\p{N}])_([^_\n]+)_(?![\p{L}\p{N}])/gu, '$1')
    // Stray markdown symbols
    .replace(/~~([^~]+)~~/g, '$1')
    .replace(/[>*_~#`]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isTableSeparatorLine(line) {
  return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);
}

function parseTableCells(line) {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => stripInlineMarkdown(cell));
}

function isEmergencySentence(text) {
  return /\b(emergency guidance|urgent warning|call 108|call 112|108\s*(?:or|\/|ya)\s*112|immediately)\b|आपातकालीन चेतावनी|तुरंत\s*108|112/i.test(
    text
  );
}

/**
 * Converts Markdown assistant output (EN / HI / Hinglish) into natural speech-friendly plain text.
 * Handles pipe tables, lists, headings, links, and code blocks without reading raw syntax,
 * and preserves/prioritizes emergency warning guidance (108 / 112).
 */
export function markdownToSpeechText(markdown, { prioritizeEmergency = false } = {}) {
  if (!markdown) return '';
  const lines = String(markdown).replace(/\r\n/g, '\n').split('\n');
  const segments = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code blocks: skip raw syntax
    if (trimmed.startsWith('```')) {
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        i += 1;
      }
      if (i < lines.length) i += 1;
      segments.push('Code block shown on screen.');
      continue;
    }

    // Horizontal rules
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      i += 1;
      continue;
    }

    // Pipe tables -> natural sentences per row
    if (line.includes('|') && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1])) {
      const headers = parseTableCells(line);
      i += 2;
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
        const row = parseTableCells(lines[i]);
        const parts = [];
        for (let ci = 0; ci < headers.length; ci += 1) {
          const val = row[ci] || '';
          if (!val) continue;
          const h = headers[ci] || '';
          parts.push(h ? `${h}: ${val}` : val);
        }
        if (parts.length > 0) {
          segments.push(`${parts.join(', ')}.`);
        }
        i += 1;
      }
      continue;
    }

    // Headings
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.*)$/);
    if (headingMatch) {
      const clean = stripInlineMarkdown(headingMatch[2]);
      if (clean) segments.push(ensureSentenceEnd(clean));
      i += 1;
      continue;
    }

    // Bullet / numbered lists
    const listMatch = trimmed.match(/^([-*•]|\d+[.)])\s+(.*)$/);
    if (listMatch) {
      const clean = stripInlineMarkdown(listMatch[2]);
      if (clean) segments.push(ensureSentenceEnd(clean));
      i += 1;
      continue;
    }

    const clean = stripInlineMarkdown(trimmed);
    if (clean) {
      segments.push(ensureSentenceEnd(clean));
    }
    i += 1;
  }

  // Prioritize emergency warnings (108 / 112) at the start of spoken output when flagged.
  if (prioritizeEmergency) {
    const emergencyParts = [];
    const regularParts = [];
    for (const seg of segments) {
      if (isEmergencySentence(seg)) emergencyParts.push(seg);
      else regularParts.push(seg);
    }
    return [...emergencyParts, ...regularParts].join(' ').replace(/\s+/g, ' ').trim();
  }

  return segments.join(' ').replace(/\s+/g, ' ').trim();
}

function ensureSentenceEnd(text) {
  const t = text.trim();
  if (!t) return '';
  if (/[.!?।;:]$/.test(t)) return t;
  return `${t}.`;
}

/**
 * Wraps browser SpeechRecognition / webkitSpeechRecognition with clean lifecycle control.
 * Never auto-starts; caller must invoke start() inside a user gesture.
 */
export function createVoiceRecognizer({
  windowObj = typeof window !== 'undefined' ? window : null,
  language = 'EN',
  continuous = false,
  interimResults = true,
  onStart,
  onInterim,
  onFinal,
  onError,
  onEnd,
} = {}) {
  const RecognitionCtor = getSpeechRecognitionConstructor(windowObj);
  if (!RecognitionCtor) {
    return {
      supported: false,
      start: () => {
        onError?.('unsupported', 'Voice recognition is not supported in this browser. Use Chrome, Edge, or type your message.');
        return false;
      },
      stop: () => {},
      abort: () => {},
      isListening: () => false,
    };
  }

  let recognition = null;
  let active = false;

  const start = (overrideLang) => {
    if (active) return true;
    const cfg = getVoiceLanguageConfig(overrideLang || language);
    recognition = new RecognitionCtor();
    recognition.lang = cfg.speechLang;
    recognition.continuous = continuous;
    recognition.interimResults = interimResults;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      active = true;
      onStart?.();
    };

    recognition.onresult = (event) => {
      let interimText = '';
      let finalText = '';
      const results = event?.results || [];
      const startIndex = typeof event?.resultIndex === 'number' ? event.resultIndex : 0;

      for (let i = startIndex; i < results.length; i += 1) {
        const res = results[i];
        const transcript = res?.[0]?.transcript || '';
        if (res?.isFinal) {
          finalText += transcript;
        } else {
          interimText += transcript;
        }
      }

      if (interimText.trim()) {
        onInterim?.(interimText.trim());
      }
      if (finalText.trim()) {
        onFinal?.(finalText.trim());
      }
    };

    recognition.onerror = (event) => {
      const code = event?.error || 'unknown';
      const message = getRecognitionErrorMessage(code);
      if (message) {
        onError?.(code, message);
      }
    };

    recognition.onend = () => {
      active = false;
      recognition = null;
      onEnd?.();
    };

    try {
      recognition.start();
      return true;
    } catch (err) {
      active = false;
      recognition = null;
      onError?.('start-failed', err?.message || 'Could not start microphone recognition. Please try again.');
      return false;
    }
  };

  const stop = () => {
    if (!recognition) return;
    try {
      recognition.stop();
    } catch {
      // ignore if already stopped
    }
  };

  const abort = () => {
    if (!recognition) return;
    try {
      recognition.abort();
    } catch {
      // ignore
    }
    active = false;
    recognition = null;
  };

  return {
    supported: true,
    start,
    stop,
    abort,
    isListening: () => active,
  };
}

/**
 * Parses English, Hindi, and Hinglish voice queries for Hospital Discovery.
 * Never fabricates hospital availability, emergency status, or distances.
 */
export function parseHospitalVoiceQuery(rawTranscript) {
  const raw = String(rawTranscript || '').trim();
  const lower = raw.toLowerCase();

  const useCurrentLocation =
    /\b(near me|nearby|around me|closest|nearest|close to me|mere ghar ke paas|ghar ke paas|mere paas|aas ?paas|najdeek|najdeeki|paas mein|paas me)\b/i.test(lower) ||
    /(मेरे पास|मेरे घर के पास|घर के पास|आसपास|नज़दीकी|नजदीकी|पास में)/.test(raw);

  const emergencyOnly =
    /\b(emergency|24\s*[x×/]\s*7|trauma|casualty|ambulance|urgent|emergensi)\b/i.test(lower) ||
    /(आपातकालीन|इमरजेंसी|ट्रॉमा)/.test(raw);

  let hospitalType = '';
  if (/\b(government|govt|public hospital|sarkari)\b/i.test(lower) || /सरकारी/.test(raw)) {
    hospitalType = 'GOVERNMENT';
  } else if (/\b(private|pvt)\b/i.test(lower) || /निजी|प्राइवेट/.test(raw)) {
    hospitalType = 'PRIVATE';
  } else if (/\b(diagnostic|pathology|lab|scan center|scan centre)\b/i.test(lower) || /डायग्नोस्टिक|पैथोलॉजी/.test(raw)) {
    hospitalType = 'DIAGNOSTIC_CENTER';
  } else if (/\b(clinic)\b/i.test(lower) || /क्लिनिक/.test(raw)) {
    hospitalType = 'CLINIC';
  } else if (/\b(charitable|trust|ngo)\b/i.test(lower) || /ट्रस्ट|चैरिटेबल/.test(raw)) {
    hospitalType = 'TRUST_CHARITABLE';
  }

  let radiusKm = null;
  let requestedRadiusKm = null;
  const radiusMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:km|kms|kilometer|kilometers|kilometre|kilometres|किलोमीटर|किमी)\b/i);
  if (radiusMatch) {
    const num = Number(radiusMatch[1]);
    if (Number.isFinite(num) && num > 0) {
      requestedRadiusKm = num;
      // Snap to the closest supported radius >= requested (capped at 25 km)
      radiusKm = SEARCH_RADII_KM.find((r) => r >= num) ?? SEARCH_RADII_KM[SEARCH_RADII_KM.length - 1];
    }
  }

  // Extract explicit place/city/PIN code if spoken
  let locationQuery = '';
  const pinMatch = raw.match(/\b(\d{6})\b/);
  if (pinMatch) {
    locationQuery = pinMatch[1];
  } else {
    const inMatch = raw.match(/\b(?:in|at|around)\s+([A-Za-z][A-Za-z\s]{1,50}?)(?:\s+(?:within|under|near|hospital|hospitals|clinic|clinics|emergency)\b|[.,?!]|$)/i);
    const hinglishInMatch = raw.match(/([A-Za-z][A-Za-z\s]{1,40}?)\s+(?:mein|me)\s+(?:hospital|hospitals|clinic|aspatal|emergency)/i);
    const candidate = (inMatch?.[1] || hinglishInMatch?.[1] || '').trim();
    if (candidate && !/^(me|my|this|area|here|nearby|paas|ghar)$/i.test(candidate)) {
      locationQuery = candidate;
    }
  }

  return {
    raw,
    useCurrentLocation: useCurrentLocation || (radiusKm !== null && !locationQuery),
    radiusKm,
    requestedRadiusKm,
    emergencyOnly,
    hospitalType,
    locationQuery,
  };
}
