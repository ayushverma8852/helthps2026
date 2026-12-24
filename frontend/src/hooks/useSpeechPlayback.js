import { useCallback, useEffect, useRef, useState } from 'react';
import {
  isSpeechSynthesisSupported,
  markdownToSpeechText,
  pickBestVoice,
} from '../utils/voice.js';

export function useSpeechPlayback() {
  const supported = isSpeechSynthesisSupported();
  const [status, setStatus] = useState('idle'); // idle | speaking | paused
  const [activeMessageId, setActiveMessageId] = useState(null);
  const [rate, setRateState] = useState(1.0);
  // Optional and disabled by default (Requirement 28)
  const [autoPlay, setAutoPlay] = useState(false);
  const [error, setError] = useState('');
  const utteranceRef = useRef(null);

  const stop = useCallback(() => {
    if (supported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore browser synthesis errors
      }
    }
    utteranceRef.current = null;
    setStatus('idle');
    setActiveMessageId(null);
  }, [supported]);

  const pause = useCallback(() => {
    if (!supported) return;
    try {
      window.speechSynthesis.pause();
      setStatus('paused');
    } catch {
      // ignore
    }
  }, [supported]);

  const resume = useCallback(() => {
    if (!supported) return;
    try {
      window.speechSynthesis.resume();
      setStatus('speaking');
    } catch {
      // ignore
    }
  }, [supported]);

  const speak = useCallback(
    (messageId, markdown, langCode = 'EN', { prioritizeEmergency = false, rateOverride } = {}) => {
      setError('');
      if (!supported) {
        setError('Text-to-speech is not supported in this browser.');
        return false;
      }

      const speechText = markdownToSpeechText(markdown, { prioritizeEmergency });
      if (!speechText) return false;

      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }

      const utterance = new window.SpeechSynthesisUtterance(speechText);
      const voices = window.speechSynthesis.getVoices?.() || [];
      const chosenVoice = pickBestVoice(voices, langCode);
      if (chosenVoice) {
        utterance.voice = chosenVoice;
        utterance.lang = chosenVoice.lang;
      } else {
        utterance.lang = langCode === 'HI' ? 'hi-IN' : 'en-IN';
      }
      utterance.rate = rateOverride ?? rate;

      utterance.onstart = () => {
        setActiveMessageId(messageId);
        setStatus('speaking');
      };
      utterance.onpause = () => {
        setStatus('paused');
      };
      utterance.onresume = () => {
        setStatus('speaking');
      };
      utterance.onend = () => {
        if (utteranceRef.current === utterance) {
          utteranceRef.current = null;
          setStatus('idle');
          setActiveMessageId(null);
        }
      };
      utterance.onerror = (evt) => {
        if (evt?.error !== 'canceled' && evt?.error !== 'interrupted') {
          setError('Could not play audio response in this browser.');
        }
        if (utteranceRef.current === utterance) {
          utteranceRef.current = null;
          setStatus('idle');
          setActiveMessageId(null);
        }
      };

      utteranceRef.current = utterance;
      setActiveMessageId(messageId);
      setStatus('speaking');
      window.speechSynthesis.speak(utterance);
      return true;
    },
    [supported, rate]
  );

  const setRate = useCallback((nextRate) => {
    setRateState(nextRate);
  }, []);

  // Always stop speech playback when leaving the page (Requirement 32).
  useEffect(() => {
    return () => {
      if (isSpeechSynthesisSupported()) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  return {
    supported,
    status,
    isSpeaking: status === 'speaking',
    isPaused: status === 'paused',
    activeMessageId,
    rate,
    autoPlay,
    error,
    setRate,
    setAutoPlay,
    speak,
    pause,
    resume,
    stop,
    clearError: () => setError(''),
  };
}
