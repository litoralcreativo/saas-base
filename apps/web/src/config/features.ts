import { notFound } from "next/navigation";

export const features = {
  news: true,
  docs: true,
  notifications: false,
} as const;

export type FeatureKey = keyof typeof features;

export function isFeatureEnabled(feature: FeatureKey): boolean {
  return features[feature];
}

export function requireFeature(feature: FeatureKey): void {
  if (!isFeatureEnabled(feature)) {
    notFound();
  }
}
