/**
 * Voice Selector Utility
 * Prioritizes high-quality cute female neural and operating system voices
 */

export function selectVoice(
  voices: SpeechSynthesisVoice[],
  selectedVoiceName: string | null,
  voiceLanguage: string,
  ttsVoiceGender: 'male' | 'female'
): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;

  const currentLang = voiceLanguage.substring(0, 2).toLowerCase();

  // Helper to check if a voice is known to be male
  const isMaleVoice = (v: SpeechSynthesisVoice): boolean => {
    const nameLower = v.name.toLowerCase();
    return nameLower.includes('male') || 
           nameLower.includes('david') || 
           nameLower.includes('guy') || 
           nameLower.includes('george') || 
           nameLower.includes('ravi') || 
           nameLower.includes('mark') ||
           nameLower.includes('prakash') ||
           nameLower.includes('dilip') ||
           nameLower.includes('alex') ||
           nameLower.includes('daniel') ||
           nameLower.includes('fred') ||
           nameLower.includes('thomas') ||
           nameLower.includes('mohammad');
  };

  // Helper to check if a voice is known to be female
  const isFemaleVoice = (v: SpeechSynthesisVoice): boolean => {
    const nameLower = v.name.toLowerCase();
    return nameLower.includes('female') || 
           nameLower.includes('zira') || 
           nameLower.includes('aria') || 
           nameLower.includes('jenny') || 
           nameLower.includes('samantha') || 
           nameLower.includes('susan') || 
           nameLower.includes('hazel') ||
           nameLower.includes('victoria') ||
           nameLower.includes('karen') ||
           nameLower.includes('moira') ||
           nameLower.includes('tessa') ||
           nameLower.includes('veena') ||
           nameLower.includes('heera') ||
           nameLower.includes('sara') ||
           nameLower.includes('hema') ||
           nameLower.includes('shweta') ||
           nameLower.includes('swara') ||
           nameLower.includes('girl') ||
           nameLower.includes('woman') ||
           nameLower.includes('sweet') ||
           nameLower.includes('soft') ||
           nameLower.includes('princess') ||
           nameLower.includes('kathy') ||
           nameLower.includes('agnes') ||
           nameLower.includes('wavenet') ||
           nameLower.includes('premium') ||
           nameLower.includes('natural');
  };

  // 1. Try to find the user's explicitly selected voice, but validate it matches gender preference
  if (selectedVoiceName) {
    const explicitVoice = voices.find(v => v.name === selectedVoiceName);
    if (explicitVoice) {
      const voiceLangPrefix = explicitVoice.lang.substring(0, 2).toLowerCase();
      if (voiceLangPrefix === currentLang) {
        // If we want female, ensure the selected voice is not a known male voice
        if (ttsVoiceGender === 'female' && !isMaleVoice(explicitVoice)) {
          return explicitVoice;
        }
        if (ttsVoiceGender === 'male' && !isFemaleVoice(explicitVoice)) {
          return explicitVoice;
        }
      }
    }
  }

  // 2. Prioritize high-quality, cute female neural/cloud voices first, with Indian English/Hindi at the very top
  if (ttsVoiceGender === 'female') {
    const priorityFemale = [
      "Google India English Female",
      "Google India English",
      "India English",
      "en-IN",
      "Veena",
      "Heera",
      "Microsoft Heera",
      "Google हिन्दी",
      "Google Hindi Female",
      "Google Hindi",
      "hi-IN",
      "Microsoft Aria",
      "Microsoft Jenny",
      "Google UK English Female",
      "Google US English Female",
      "Samantha",
      "Microsoft Zira"
    ];

    // Try finding in same language first
    for (const name of priorityFemale) {
      const v = voices.find(x => 
        x.name.toLowerCase().includes(name.toLowerCase()) && 
        x.lang.toLowerCase().startsWith(currentLang)
      );
      if (v) return v;
    }

    // Try finding globally
    for (const name of priorityFemale) {
      const v = voices.find(x => x.name.toLowerCase().includes(name.toLowerCase()));
      if (v) return v;
    }

    // 3. Fallback to any local language female voice
    const sortedVoices = [...voices].filter(v => v.lang.toLowerCase().startsWith(currentLang));
    const femaleVoiceLocal = sortedVoices.find(isFemaleVoice);
    if (femaleVoiceLocal) return femaleVoiceLocal;

    // 4. Fallback to ANY female voice globally
    const femaleVoiceGlobal = voices.find(isFemaleVoice);
    if (femaleVoiceGlobal) return femaleVoiceGlobal;

    // 5. Fallback to local default voice (excluding known male voices if possible)
    const localNonMale = sortedVoices.find(v => !isMaleVoice(v));
    if (localNonMale) return localNonMale;

    if (sortedVoices.length > 0) return sortedVoices[0];
  } else {
    // Male Voice Selector Priority fallback
    const priorityMale = [
      "Microsoft Guy",
      "Microsoft David",
      "Google US English Male",
      "Google India English Male",
      "Google हिन्दी Male",
      "Google Hindi Male",
      "Alex",
      "Daniel"
    ];

    for (const name of priorityMale) {
      const v = voices.find(x => 
        x.name.toLowerCase().includes(name.toLowerCase()) && 
        x.lang.toLowerCase().startsWith(currentLang)
      );
      if (v) return v;
    }

    const sortedVoices = [...voices].filter(v => v.lang.toLowerCase().startsWith(currentLang));
    const maleVoiceLocal = sortedVoices.find(isMaleVoice);
    if (maleVoiceLocal) return maleVoiceLocal;

    const maleVoiceGlobal = voices.find(isMaleVoice);
    if (maleVoiceGlobal) return maleVoiceGlobal;

    const localNonFemale = sortedVoices.find(v => !isFemaleVoice(v));
    if (localNonFemale) return localNonFemale;

    if (sortedVoices.length > 0) return sortedVoices[0];
  }

  return voices[0];
}
