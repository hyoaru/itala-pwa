const PROTECTED_SECTION_PATHS = [
  "/transactions",
  "/accounts",
  "/categories",
] as const;

const AUTH_PATHS = [
  "/sign-in",
  "/sign-up",
  "/verify",
  "/forgot-password",
  "/reset-password",
] as const;

export const isProtectedAppPath = (pathname: string): boolean => {
  if (pathname === "/dashboard" || pathname === "/settings") return true;
  return PROTECTED_SECTION_PATHS.some(
    (section) => pathname === section || pathname.startsWith(`${section}/`),
  );
};

export const safeInternalPath = (
  value: string | null | undefined,
): string | null => {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return null;
  const hasControlCharacter = [...trimmed].some((character) => {
    const code = character.charCodeAt(0);
    return code <= 0x1f || code === 0x7f;
  });
  if (trimmed.includes("\\") || hasControlCharacter) {
    return null;
  }

  let url: URL;
  try {
    url = new URL(trimmed, "https://itala.local");
  } catch {
    return null;
  }
  if (url.origin !== "https://itala.local") return null;

  const path = `${url.pathname}${url.search}${url.hash}`;
  if (
    url.pathname === "/" ||
    AUTH_PATHS.some(
      (authPath) =>
        url.pathname === authPath || url.pathname.startsWith(`${authPath}/`),
    )
  ) {
    return null;
  }
  return path;
};
