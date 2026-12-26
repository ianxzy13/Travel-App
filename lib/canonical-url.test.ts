import { afterEach, describe, expect, it, vi } from "vitest";
import { canonicalSiteUrl, normalizeSiteUrl } from "./canonical-url";

afterEach(() => vi.unstubAllEnvs());

describe("normalizeSiteUrl", () => {
  it("drops a trailing dot and slash", () => {
    expect(normalizeSiteUrl("https://travel-app-teal-omega.vercel.app./")).toBe(
      "https://travel-app-teal-omega.vercel.app",
    );
    expect(normalizeSiteUrl(" https://www.vowanywhere.com/ ")).toBe("https://www.vowanywhere.com");
  });
  it("returns null for empty or broken values", () => {
    expect(normalizeSiteUrl("")).toBeNull();
    expect(normalizeSiteUrl("not a url")).toBeNull();
    expect(normalizeSiteUrl(undefined)).toBeNull();
  });
});

describe("canonicalSiteUrl", () => {
  it("uses a real custom domain from the env", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://www.vowanywhere.com/");
    expect(canonicalSiteUrl()).toBe("https://www.vowanywhere.com");
  });
  it("never points at a vercel.app or localhost address", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://travel-app-teal-omega.vercel.app.");
    expect(canonicalSiteUrl()).toBe("https://www.vowanywhere.com");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "http://localhost:3000");
    expect(canonicalSiteUrl()).toBe("https://www.vowanywhere.com");
  });
});
