/**
 * Abstraction over "translate this English advisory text into the farmer's
 * preferred language". Kept as an interface so Bhashini (India's public AI
 * language API) or Google Cloud Translate can be dropped in without touching
 * call orchestration logic.
 *
 * IMPORTANT: MockTranslationProvider is a passthrough, not a real translator.
 * Do not use it in production — wrong agricultural guidance delivered
 * confidently in a farmer's own language is worse than delivering it in
 * English with a disclaimer. Wire up a real provider before going live.
 */

export interface TranslationProvider {
  translate(text: string, targetLanguage: string): Promise<string>;
}

export class MockTranslationProvider implements TranslationProvider {
  async translate(text: string, targetLanguage: string): Promise<string> {
    if (targetLanguage === "en") return text;
    console.warn(
      `[MockTranslationProvider] No real translation configured for "${targetLanguage}" — ` +
        "returning English text. Wire up Bhashini/Google Cloud Translate before production."
    );
    return text;
  }
}

// TODO: implement BhashiniTranslationProvider (https://bhashini.gov.in) once API access is set up.
// TODO: implement GoogleTranslationProvider as a fallback for languages Bhashini doesn't cover yet.

export const translationProvider: TranslationProvider = new MockTranslationProvider();
