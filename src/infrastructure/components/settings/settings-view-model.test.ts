import { User } from "@/domain/entities";
import { describe, expect, it } from "vitest";
import { buildSettingsProfile } from "./settings-view-model";

describe("settings view model", () => {
  it("builds the avatar initial, name and email from the signed-in user", () => {
    const user = new User({
      id: "mock-user-1",
      email: "jiya@example.com",
      firstName: "Jiya",
      lastName: "Santos",
    });

    expect(buildSettingsProfile(user)).toEqual({
      initial: "J",
      name: "Jiya",
      email: "jiya@example.com",
    });
  });

  it("trims names and falls back when the session is missing", () => {
    const user = new User({
      id: "user-2",
      email: "ana@example.com",
      firstName: "  ana ",
      lastName: "Reyes",
    });

    expect(buildSettingsProfile(user)).toEqual({
      initial: "A",
      name: "ana",
      email: "ana@example.com",
    });
    expect(buildSettingsProfile(null)).toEqual({
      initial: "J",
      name: "Jiya",
      email: "",
    });
  });
});
