import { describe, expect, it } from "vitest";
import { hasRepliedToAll, reminderLink } from "../reminder";

describe("reminder link", () => {
  it("opens the household's reminder page in their language", () => {
    expect(reminderLink("https://vowanywhere.com", "K7P2QX", "sl")).toBe(
      "https://vowanywhere.com/r/K7P2QX/reminder?lang=sl",
    );
  });
});

describe("hasRepliedToAll", () => {
  const invites = [
    { guest_id: "a", event_id: "1" },
    { guest_id: "b", event_id: "1" },
  ];
  const reply = (guest_id: string, status: "attending" | "declined" = "attending") => ({
    guest_id,
    event_id: "1",
    status,
    meal_option_id: null,
  });

  it("is false while someone still has to answer", () => {
    expect(hasRepliedToAll({ invites, responses: [] })).toBe(false);
    expect(hasRepliedToAll({ invites, responses: [reply("a")] })).toBe(false);
  });
  it("counts a no as an answer", () => {
    expect(hasRepliedToAll({ invites, responses: [reply("a"), reply("b", "declined")] })).toBe(
      true,
    );
  });
  it("is false without any invitation", () => {
    expect(hasRepliedToAll({ invites: [], responses: [] })).toBe(false);
  });
});
