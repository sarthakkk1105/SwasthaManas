// src/utils/toxicityFilter.ts
import * as toxicity from "@tensorflow-models/toxicity";
import "@tensorflow/tfjs"; // required

// Correct type is `any` since package doesn't export strong types
let model: any = null;

// ✅ Load model once
export const loadToxicityModel = async () => {
  if (!model) {
    model = await toxicity.load(0.9); // threshold = 90% confidence
  }
  return model;
};

// ✅ Check if text is toxic
export const isTextToxic = async (text: string): Promise<boolean> => {
  if (!text.trim()) return false;

  const m = await loadToxicityModel();
  const predictions = await m.classify([text]);

  // Check if any label flags the text as toxic
  return predictions.some((p: any) =>
    p.results.some((r: any) => r.match === true)
  );
};
