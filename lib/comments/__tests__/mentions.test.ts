import { describe, expect, it } from "vitest";
import { matchMembers, mentionQuery, mentionedIds, splitMentions } from "../mentions";

const members = [
  { id: "a", name: "Ana" },
  { id: "b", name: "Anabel Novak" },
  { id: "c", name: "Mama Šime" },
];

describe("mentionedIds", () => {
  it("finds full names after @", () => {
    expect(mentionedIds("@Anabel Novak can you call?", members)).toEqual(["b"]);
  });
  it("does not count a longer name as a shorter one", () => {
    expect(mentionedIds("@Anabel Novak", members)).not.toContain("a");
  });
  it("finds several, with accents and punctuation after", () => {
    expect(mentionedIds("@Ana, @Mama Šime!", members).sort()).toEqual(["a", "c"]);
  });
  it("ignores names without @", () => {
    expect(mentionedIds("Ana said yes", members)).toEqual([]);
  });
});

describe("mentionQuery", () => {
  it("reads what is typed after @", () => {
    expect(mentionQuery("hi @an", 6)).toEqual({ start: 3, query: "an" });
  });
  it("allows one space for two-word names", () => {
    expect(mentionQuery("@Mama Š", 7)).toEqual({ start: 0, query: "Mama Š" });
  });
  it("ignores e-mail addresses", () => {
    expect(mentionQuery("ana@gmail", 9)).toBeNull();
  });
  it("stops after a second space", () => {
    expect(mentionQuery("@Ana is here", 12)).toBeNull();
  });
});

describe("matchMembers", () => {
  it("matches any word start without accents", () => {
    expect(matchMembers("sim", members).map((m) => m.id)).toEqual(["c"]);
  });
  it("shows everyone for an empty query", () => {
    expect(matchMembers("", members)).toHaveLength(3);
  });
});

describe("splitMentions", () => {
  it("marks the mentioned names", () => {
    expect(splitMentions("Hi @Ana, see you", members, ["a"])).toEqual([
      { text: "Hi ", mention: false },
      { text: "@Ana", mention: true },
      { text: ", see you", mention: false },
    ]);
  });
  it("prefers the longest name", () => {
    expect(splitMentions("@Anabel Novak", members, ["a", "b"])).toEqual([
      { text: "@Anabel Novak", mention: true },
    ]);
  });
});
