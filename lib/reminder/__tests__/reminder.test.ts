import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
const autoTranslate = vi.fn();
vi.mock("@/lib/i18n/auto-translate", () => ({ autoTranslate }));

const { reminderTexts } = await import("../load");
const { reminderLink, reminderPageLink } = await import("../link");

const reminder = {
  image_path: null,
  title: "See you soon?",
  message: "Please tell us if you can come.",
  closing: null,
  translations: { sl: { title: "Se vidimo?" } },
  website: false,
};

describe("the couple's reminder texts", () => {
  beforeEach(() => autoTranslate.mockReset());

  it("uses a saved translation first, then a machine translation, then the standard text", async () => {
    autoTranslate.mockResolvedValue("Povej nama, ali prideš.");
    const texts = await reminderTexts(reminder, "en", "sl", "one");
    expect(texts).toEqual({
      title: "Se vidimo?",
      message: "Povej nama, ali prideš.",
      closing: null, // null = the page shows the standard text
    });
    expect(autoTranslate).toHaveBeenCalledTimes(1);
    expect(autoTranslate.mock.calls[0][3]).toEqual({ byCouple: true, you: "one" });
  });

  it("shows the standard text, not a foreign language, when no translator answers", async () => {
    autoTranslate.mockResolvedValue(null);
    expect((await reminderTexts(reminder, "en", "de")).message).toBeNull();
    expect((await reminderTexts(reminder, "en", "en")).message).toBe(reminder.message);
  });

  it("works without a saved reminder", async () => {
    expect(await reminderTexts(null, "en", "sl")).toEqual({
      title: null,
      message: null,
      closing: null,
    });
  });
});

it("reminder links", () => {
  expect(reminderLink("https://x.com", "K7P2QX")).toBe("https://x.com/r/K7P2QX/reminder");
  expect(reminderPageLink("https://x.com", "ana-in-jan")).toBe(
    "https://x.com/rsvp/ana-in-jan/reminder",
  );
});
