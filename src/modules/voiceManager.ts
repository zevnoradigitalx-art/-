import { VoiceSettings } from './types';

export type VoiceEventKey = 'start' | 'focusComplete' | 'restComplete' | 'pause' | 'resume';

const BENGALI_PHRASES: Record<VoiceEventKey, string> = {
  start: 'আপনার কাজ শুরু হয়েছে। মনোযোগ দিয়ে কাজ করুন।',
  focusComplete: '২০ মিনিট শেষ হয়েছে। এবার ২০ সেকেন্ড চোখকে বিশ্রাম দিন। দূরের কোনো বস্তুর দিকে তাকান।',
  restComplete: 'বিশ্রাম শেষ। এবার আবার কাজে ফিরে যান।',
  pause: 'টাইমার সাময়িকভাবে বন্ধ রয়েছে।',
  resume: 'আপনার কাজ আবার শুরু হয়েছে।',
};

const ENGLISH_PHRASES: Record<VoiceEventKey, string> = {
  start: 'Your focus session has started.',
  focusComplete: '20 minutes completed. Please look at something at least 20 feet away for 20 seconds.',
  restComplete: 'Your eye rest is completed. You can return to your work.',
  pause: 'Your session is paused.',
  resume: 'Your focus session has resumed.',
};

export interface VoiceAvailability {
  supported: boolean;
  hasBengaliVoice: boolean;
  hasEnglishVoice: boolean;
  bengaliVoiceName: string | null;
  englishVoiceName: string | null;
}

export function getVoiceAvailability(): VoiceAvailability {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return {
      supported: false,
      hasBengaliVoice: false,
      hasEnglishVoice: false,
      bengaliVoiceName: null,
      englishVoiceName: null,
    };
  }

  const voices = window.speechSynthesis.getVoices();
  const bnVoice = voices.find((v) => v.lang.toLowerCase().startsWith('bn'));
  const enVoice =
    voices.find((v) => v.lang.toLowerCase() === 'en-us') ||
    voices.find((v) => v.lang.toLowerCase().startsWith('en'));

  return {
    supported: true,
    hasBengaliVoice: Boolean(bnVoice),
    hasEnglishVoice: Boolean(enVoice) || voices.length > 0,
    bengaliVoiceName: bnVoice?.name ?? null,
    englishVoiceName: enVoice?.name ?? null,
  };
}

let lastSpokenKey = '';
let lastSpokenAt = 0;

function speakQueue(items: Array<{ text: string; lang: string; voiceName?: string | null }>, speed: number, volume: number) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const voices = synth.getVoices();

    for (const item of items) {
      const utter = new SpeechSynthesisUtterance(item.text);
      utter.lang = item.lang;
      utter.rate = Math.max(0.7, Math.min(1.4, speed));
      utter.volume = Math.max(0, Math.min(1, volume));

      if (item.voiceName) {
        const matched = voices.find((v) => v.name === item.voiceName);
        if (matched) utter.voice = matched;
      } else {
        const langMatch = voices.find((v) => v.lang.toLowerCase().startsWith(item.lang.slice(0, 2).toLowerCase()));
        if (langMatch) utter.voice = langMatch;
      }

      synth.speak(utter);
    }
  } catch (err) {
    console.warn('Speech synthesis failed gracefully:', err);
  }
}

export function announceVoiceEvent(event: VoiceEventKey, settings: VoiceSettings): { spoken: boolean; fallbackNotice?: string } {
  if (!settings.enabled) return { spoken: false };
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return { spoken: false, fallbackNotice: 'Web Speech API is not supported on this browser.' };
  }

  const now = Date.now();
  if (lastSpokenKey === event && now - lastSpokenAt < 900) {
    return { spoken: false };
  }
  lastSpokenKey = event;
  lastSpokenAt = now;

  const availability = getVoiceAvailability();
  const queue: Array<{ text: string; lang: string; voiceName?: string | null }> = [];
  let fallbackNotice: string | undefined;

  if (settings.bengaliEnabled) {
    if (availability.hasBengaliVoice) {
      queue.push({
        text: BENGALI_PHRASES[event],
        lang: 'bn-BD',
        voiceName: availability.bengaliVoiceName,
      });
    } else {
      fallbackNotice = 'Bengali voice is unavailable on this device. Falling back gracefully.';
      if (!settings.englishEnabled && availability.hasEnglishVoice) {
        queue.push({
          text: ENGLISH_PHRASES[event],
          lang: 'en-US',
          voiceName: availability.englishVoiceName,
        });
      }
    }
  }

  if (settings.englishEnabled) {
    queue.push({
      text: ENGLISH_PHRASES[event],
      lang: 'en-US',
      voiceName: availability.englishVoiceName,
    });
  }

  if (queue.length === 0) {
    return { spoken: false, fallbackNotice };
  }

  speakQueue(queue, settings.speed, settings.volume);
  return { spoken: true, fallbackNotice };
}

export function testVoice(language: 'bn' | 'en', settings: VoiceSettings): { ok: boolean; message?: string } {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return { ok: false, message: 'Speech synthesis is not supported in this browser.' };
  }

  const availability = getVoiceAvailability();
  if (language === 'bn') {
    if (!availability.hasBengaliVoice) {
      // Still attempt bn-BD in case browser loads remote voices lazily, and inform user cleanly
      speakQueue([{ text: BENGALI_PHRASES.start, lang: 'bn-BD' }], settings.speed, settings.volume);
      return {
        ok: false,
        message: 'No native Bengali (bn) voice detected on this device; attempted default fallback.',
      };
    }
    speakQueue(
      [{ text: BENGALI_PHRASES.start, lang: 'bn-BD', voiceName: availability.bengaliVoiceName }],
      settings.speed,
      settings.volume
    );
    return { ok: true };
  }

  speakQueue(
    [{ text: ENGLISH_PHRASES.focusComplete, lang: 'en-US', voiceName: availability.englishVoiceName }],
    settings.speed,
    settings.volume
  );
  return { ok: true };
}
