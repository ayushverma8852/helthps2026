import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  SPEECH_RATES,
  VOICE_LANGUAGES,
  createVoiceRecognizer,
  getRecognitionErrorMessage,
  getSpeechRecognitionConstructor,
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  markdownToSpeechText,
  normalizeVoiceLanguage,
  parseHospitalVoiceQuery,
  pickBestVoice,
  shouldPreventMicCapture,
} from './voice.js';

function createMockRecognitionClass(behavior = {}) {
  return class FakeRecognition {
    constructor() {
      this.lang = '';
      this.continuous = false;
      this.interimResults = false;
      this.maxAlternatives = 1;
      this.started = false;
      this.stopped = false;
      this.aborted = false;
      behavior.onCreate?.(this);
    }
    start() {
      this.started = true;
      this.onstart?.();
      behavior.onStart?.(this);
    }
    stop() {
      this.stopped = true;
      this.onend?.();
    }
    abort() {
      this.aborted = true;
      this.onend?.();
    }
  };
}

describe('browser speech support, language selection, and voice picking', () => {
  it('detects SpeechRecognition, webkitSpeechRecognition, and unsupported browsers', () => {
    const FakeCtor = createMockRecognitionClass();
    assert.equal(getSpeechRecognitionConstructor({ SpeechRecognition: FakeCtor }), FakeCtor);
    assert.equal(getSpeechRecognitionConstructor({ webkitSpeechRecognition: FakeCtor }), FakeCtor);
    assert.equal(isSpeechRecognitionSupported({}), false);
    assert.equal(isSpeechSynthesisSupported({}), false);
    assert.equal(
      isSpeechSynthesisSupported({ speechSynthesis: {}, SpeechSynthesisUtterance: function () {} }),
      true
    );
  });

  it('normalizes EN, HI, and Hinglish language codes and selects appropriate voices', () => {
    assert.equal(normalizeVoiceLanguage('en-IN'), 'EN');
    assert.equal(normalizeVoiceLanguage('hi'), 'HI');
    assert.equal(normalizeVoiceLanguage('hinglish'), 'HINGLISH');
    assert.equal(normalizeVoiceLanguage('hi-Latn'), 'HINGLISH');
    assert.equal(VOICE_LANGUAGES.HI.speechLang, 'hi-IN');
    assert.equal(VOICE_LANGUAGES.EN.speechLang, 'en-IN');
    assert.ok(SPEECH_RATES.includes(1.0));

    const voices = [
      { name: 'US English', lang: 'en-US' },
      { name: 'Indian English', lang: 'en-IN' },
      { name: 'Hindi India', lang: 'hi-IN' },
    ];
    assert.equal(pickBestVoice(voices, 'HI')?.name, 'Hindi India');
    assert.equal(pickBestVoice(voices, 'EN')?.name, 'Indian English');
    assert.equal(pickBestVoice(voices, 'HINGLISH')?.name, 'Indian English');
    assert.equal(pickBestVoice([], 'EN'), null);
  });
});

describe('speech recognition lifecycle, permission errors, and echo prevention', () => {
  it('reports interim and confirmed final transcripts and stops cleanly', () => {
    let instance = null;
    const FakeCtor = createMockRecognitionClass({
      onCreate: (inst) => { instance = inst; },
    });

    const interim = [];
    const final = [];
    let ended = false;

    const rec = createVoiceRecognizer({
      windowObj: { SpeechRecognition: FakeCtor },
      language: 'HI',
      interimResults: true,
      onInterim: (t) => interim.push(t),
      onFinal: (t) => final.push(t),
      onEnd: () => { ended = true; },
    });

    assert.equal(rec.supported, true);
    assert.equal(rec.start(), true);
    assert.equal(instance.lang, 'hi-IN');
    assert.equal(rec.isListening(), true);

    instance.onresult({
      resultIndex: 0,
      results: [{ isFinal: false, 0: { transcript: 'mere seene' } }],
    });
    instance.onresult({
      resultIndex: 0,
      results: [{ isFinal: true, 0: { transcript: 'CBC test kya hota hai' } }],
    });
    rec.stop();

    assert.deepEqual(interim, ['mere seene']);
    assert.deepEqual(final, ['CBC test kya hota hai']);
    assert.equal(ended, true);
    assert.equal(rec.isListening(), false);
  });

  it('handles unsupported browsers, permission denial, and recognition errors gracefully', () => {
    let capturedErr = '';
    const unsupported = createVoiceRecognizer({
      windowObj: {},
      onError: (_code, msg) => { capturedErr = msg; },
    });
    assert.equal(unsupported.supported, false);
    assert.equal(unsupported.start(), false);
    assert.match(capturedErr, /not supported/i);

    assert.match(getRecognitionErrorMessage('not-allowed'), /permission was denied/i);
    assert.match(getRecognitionErrorMessage('no-speech'), /No speech/i);
    assert.match(getRecognitionErrorMessage('audio-capture'), /No microphone/i);
    assert.match(getRecognitionErrorMessage('network'), /speech recognition service/i);
    assert.equal(getRecognitionErrorMessage('aborted'), null);
  });

  it('prevents microphone capture while assistant speech playback is active', () => {
    assert.equal(shouldPreventMicCapture('speaking'), true);
    assert.equal(shouldPreventMicCapture('paused'), false);
    assert.equal(shouldPreventMicCapture('idle'), false);
  });
});

describe('markdownToSpeechText conversion and emergency prioritization', () => {
  it('strips Markdown syntax, reads pipe tables naturally, and removes raw URLs', () => {
    const md = [
      '## Lab Summary',
      'Your **Hemoglobin** is `13.5` g/dL. Read [more](https://example.com/info).',
      '',
      '| Test | Value |',
      '| --- | --- |',
      '| HbA1c | 5.6% |',
      '| WBC | 7200 |',
      '',
      '- Drink plenty of water',
      '- Consult your doctor',
    ].join('\n');

    const spoken = markdownToSpeechText(md);
    assert.doesNotMatch(spoken, /\*\*|##|\|---|`|https:\/\/example\.com/);
    assert.match(spoken, /Lab Summary\./);
    assert.match(spoken, /Hemoglobin is 13\.5 g\/dL\./);
    assert.match(spoken, /Read more\./);
    assert.match(spoken, /Test: HbA1c, Value: 5\.6%\./);
    assert.match(spoken, /Test: WBC, Value: 7200\./);
    assert.match(spoken, /Drink plenty of water\./);
  });

  it('prioritizes emergency guidance and 108/112 numbers first when flagged', () => {
    const md = [
      'General info about heartburn.',
      'EMERGENCY GUIDANCE: Call 108 or 112 immediately for chest pain.',
    ].join('\n');

    const spoken = markdownToSpeechText(md, { prioritizeEmergency: true });
    assert.ok(spoken.startsWith('EMERGENCY GUIDANCE:'), `Expected emergency first, got: ${spoken}`);
    assert.match(spoken, /108/);
    assert.match(spoken, /112/);
  });
});

describe('voice-enabled hospital discovery query parsing', () => {
  it('parses English, Hindi, Hinglish, radius, emergency, and place queries accurately', () => {
    const nearMe = parseHospitalVoiceQuery('Find hospitals near me');
    assert.equal(nearMe.useCurrentLocation, true);
    assert.equal(nearMe.emergencyOnly, false);

    const hinglish = parseHospitalVoiceQuery('Mere ghar ke paas hospital dikhao');
    assert.equal(hinglish.useCurrentLocation, true);

    const withRadius = parseHospitalVoiceQuery('Find hospitals within 5 kilometres');
    assert.equal(withRadius.radiusKm, 5);
    assert.equal(withRadius.useCurrentLocation, true);

    const emergency = parseHospitalVoiceQuery('Show nearby emergency hospitals');
    assert.equal(emergency.useCurrentLocation, true);
    assert.equal(emergency.emergencyOnly, true);

    const bhopal = parseHospitalVoiceQuery('Find hospitals in Bhopal');
    assert.equal(bhopal.locationQuery, 'Bhopal');
    assert.equal(bhopal.useCurrentLocation, false);

    const pin = parseHospitalVoiceQuery('hospitals in 462042');
    assert.equal(pin.locationQuery, '462042');

    const govt = parseHospitalVoiceQuery('mere paas sarkari hospital dikhao');
    assert.equal(govt.useCurrentLocation, true);
    assert.equal(govt.hospitalType, 'GOVERNMENT');
  });
});
