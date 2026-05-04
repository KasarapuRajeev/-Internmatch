import { ApplyRecommendation } from "../../types/analysis";

export function normalizeRecommendation(value: unknown): ApplyRecommendation {
  if (value === "APPLY_NOW" || value === "IMPROVE_FIRST" || value === "SKIP_FOR_NOW") {
    return value;
  }

  return "IMPROVE_FIRST";
}

export function getRecommendationForScore(score: number): ApplyRecommendation {
  if (score >= 80) {
    return "APPLY_NOW";
  }

  if (score >= 45) {
    return "IMPROVE_FIRST";
  }

  return "SKIP_FOR_NOW";
}

export function getConsistentRecommendation(score: number, value: unknown): ApplyRecommendation {
  const recommendation = normalizeRecommendation(value);

  if (score >= 80 && recommendation !== "APPLY_NOW") {
    return "APPLY_NOW";
  }

  if (score < 45 && recommendation === "APPLY_NOW") {
    return getRecommendationForScore(score);
  }

  return recommendation;
}
