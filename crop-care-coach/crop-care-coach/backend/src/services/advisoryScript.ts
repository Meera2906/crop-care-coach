/**
 * Generates the English advisory script read/played on an automated call.
 *
 * Deliberately does NOT include specific treatment steps, pesticide names,
 * or dosages — an AI-generated guess at agricultural chemical guidance,
 * delivered confidently over a phone call, is a real way to hurt a crop or a
 * farmer's finances if it's wrong. This stays generic and always points to a
 * human expert for anything actionable. Replace the `guidance` map's entries
 * only after an agronomist has reviewed and signed off on the wording.
 */

interface AdvisoryInput {
  crop: string;
  condition: string;
  confidence: number;
  lowConfidence: boolean;
}

export function buildAdvisoryScript(input: AdvisoryInput): string {
  const { crop, condition, lowConfidence } = input;

  if (condition.toLowerCase() === "healthy") {
    return (
      `Good news. Your ${crop} plant looks healthy based on the photo you sent. ` +
      `Keep following your regular care routine. Press 1 anytime if you'd like to speak with an expert.`
    );
  }

  if (lowConfidence) {
    return (
      `We looked at the photo of your ${crop} plant, but we're not fully confident about the diagnosis. ` +
      `We recommend speaking with one of our agriculture experts to get a reliable answer. ` +
      `Press 1 now to connect, or we'll follow up shortly.`
    );
  }

  return (
    `We reviewed the photo of your ${crop} plant. It shows signs consistent with ${condition}. ` +
    `This is general information only — for specific treatment steps and dosages, ` +
    `please speak with an agriculture expert. Press 1 now to connect to one.`
  );
}
