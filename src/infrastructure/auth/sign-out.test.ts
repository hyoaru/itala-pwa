import { describe, expect, it, vi } from "vitest";
import { performSignOut } from "./sign-out";

describe("performSignOut", () => {
  it("clears the local session before navigating to Sign in", async () => {
    const calls: string[] = [];
    const revokeSession = vi.fn(async (refreshToken: string) => {
      calls.push(`revoke:${refreshToken}`);
    });

    performSignOut({
      readRefreshToken: () => "refresh-token",
      clearSession: () => {
        calls.push("clear");
      },
      navigateToSignIn: () => {
        calls.push("navigate");
      },
      revokeSession,
    });

    expect(calls).toEqual(["clear", "navigate", "revoke:refresh-token"]);
    expect(revokeSession).toHaveBeenCalledWith("refresh-token");

    await Promise.resolve();
  });

  it("does not call the remote revoke when there is no refresh token", async () => {
    const revokeSession = vi.fn(async () => undefined);
    const clearSession = vi.fn();
    const navigateToSignIn = vi.fn();

    performSignOut({
      readRefreshToken: () => null,
      clearSession,
      navigateToSignIn,
      revokeSession,
    });

    await Promise.resolve();

    expect(clearSession).toHaveBeenCalledTimes(1);
    expect(navigateToSignIn).toHaveBeenCalledTimes(1);
    expect(revokeSession).not.toHaveBeenCalled();
  });

  it("still signs out locally when remote revoke fails", async () => {
    const clearSession = vi.fn();
    const navigateToSignIn = vi.fn();

    performSignOut({
      readRefreshToken: () => "refresh-token",
      clearSession,
      navigateToSignIn,
      revokeSession: vi.fn().mockRejectedValue(new Error("offline")),
    });

    expect(clearSession).toHaveBeenCalledTimes(1);
    expect(navigateToSignIn).toHaveBeenCalledTimes(1);
    await Promise.resolve();
    await Promise.resolve();
  });
});
