import type { User } from "@/domain/entities";

export interface SettingsProfile {
  initial: string;
  name: string;
  email: string;
}

export const buildSettingsProfile = (user: User | null): SettingsProfile => {
  const firstName = user?.firstName?.trim() ?? "";
  const name = firstName || "Jiya";
  const email = user?.email?.trim() ?? "";
  const initial = Array.from(name)[0]?.toUpperCase() ?? "J";

  return { initial, name, email };
};
