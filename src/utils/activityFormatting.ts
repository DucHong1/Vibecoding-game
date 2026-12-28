import type { ActivityEffects } from "../types/activity";

export function formatActivityDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  const parts: string[] = [];
  if (hours > 0) parts.push(`${hours} giờ`);
  if (remainingMinutes > 0) parts.push(`${remainingMinutes} phút`);
  return parts.join(" ");
}

export function formatActivityEffect(value: number, unit = ""): string {
  if (unit === "VND") {
    const formatted = Math.abs(value).toLocaleString("vi-VN");
    return `${value > 0 ? "+" : value < 0 ? "−" : ""}${formatted} VND`;
  }
  return `${value > 0 ? "+" : value < 0 ? "−" : ""}${Math.abs(value)}${unit}`;
}

export const ACTIVITY_EFFECT_LABELS: readonly { key: keyof ActivityEffects; label: string; unit?: string }[] = [
  { key: "money", label: "Tiền", unit: "VND" },
  { key: "energy", label: "Năng lượng" },
  { key: "health", label: "Sức khỏe" },
  { key: "mental", label: "Tinh thần" },
  { key: "knowledge", label: "Kiến thức" },
];
