import { notFound } from "next/navigation";

export const features = {
  news: true,
  docs: true,
  notifications: true,
  organizations: true,
  usage: true,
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
