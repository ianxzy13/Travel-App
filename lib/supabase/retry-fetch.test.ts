import { afterEach, describe, expect, it, vi } from "vitest";
import { retryFetch } from "./retry-fetch";

const future = () =>
  new Response(JSON.stringify({ code: "PGRST303", message: "JWT issued at future" }), { status: 401 });
const ok = () => new Response("[]", { status: 200 });

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("retryFetch", () => {
  it("sends the request again after a 'JWT issued at future' error", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn().mockResolvedValueOnce(future()).mockResolvedValueOnce(ok());
    vi.stubGlobal("fetch", fetchMock);
    const pending = retryFetch("https://x.supabase.co/rest/v1/guests");
    await vi.runAllTimersAsync();
    expect((await pending).status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("leaves other errors alone", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ code: "PGRST301" }), { status: 401 }));
    vi.stubGlobal("fetch", fetchMock);
    expect((await retryFetch("https://x")).status).toBe(401);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("gives up after a few tries", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn().mockImplementation(async () => future());
    vi.stubGlobal("fetch", fetchMock);
    const pending = retryFetch("https://x");
    await vi.runAllTimersAsync();
    expect((await pending).status).toBe(401);
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });
});
