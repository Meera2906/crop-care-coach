/**
 * Abstraction over "turn this text into speech audio for the call".
 *
 * Twilio's built-in <Say> voice already covers Hindi and Tamil directly, so
 * this provider matters most for languages outside that list, or once you
 * want a more natural/localized voice than Twilio's default. Returns a
 * publicly reachable audio URL for Twilio's <Play>, or null to signal the
 * caller should fall back to Twilio's <Say> voice. Swap in Bhashini/Google
 * Cloud TTS here — everything downstream (TwiML generation) already handles
 * either path.
 */

export interface TTSProvider {
  synthesize(text: string, language: string): Promise<string | null>;
}

export class MockTTSProvider implements TTSProvider {
  async synthesize(_text: string, language: string): Promise<string | null> {
    if (language !== "en") {
      console.warn(
        `[MockTTSProvider] No real TTS configured for "${language}" — ` +
          "falling back to Twilio's Say voice. Fine for Hindi/Tamil; " +
          "for other languages, verify Twilio's Say voice actually covers it."
      );
    }
    return null;
  }
}

// TODO: implement BhashiniTTSProvider / GoogleCloudTTSProvider — generate audio,
// upload to storage (Supabase storage bucket works fine), return the public URL.

export const ttsProvider: TTSProvider = new MockTTSProvider();
