import { describe, expect, it } from "vitest";
import { extractPracticeCity, practiceCityMapUrl } from "./practiceCities";

describe("approved practice cities", () => {
  it.each([
    ["Parshwa Ekdant Housing Society Bibwewadi,Pune 411037", "Pune"],
    ["Lingaraj nagar jeypore", "Jeypore"],
    ["Siddham colony tehsil road ghatol", "Ghatol"],
    ["271 /2A Shree Multispeciality Hospital , Saket nagar , Bhopal ,MP", "Bhopal"],
    ["Gandhi Medical College Bhopal", "Bhopal"],
    ["Bandanwara", "Bandanwara"],
    ["District Hospital Satna, Jagatdev Talab Rd, Satna, Madhya Pradesh 485001", "Satna"],
    ["District hospital Khandwa padava chauk Khandwa", "Khandwa"],
  ])("recognizes %s", (address, city) => {
    expect(extractPracticeCity(address)).toBe(city);
  });

  it("keeps Indrapuri under Bhopal, as the owner confirmed", () => {
    expect(extractPracticeCity("Anant shree hospital indrapuri")).toBe("Bhopal");
  });

  it("does not guess a city from an unknown neighborhood or missing address", () => {
    expect(extractPracticeCity("Shop 4, Rajendra Nagar")).toBeNull();
    expect(extractPracticeCity(null)).toBeNull();
  });

  it("links a verified practice city to city exploration, not a clinic branch", () => {
    expect(practiceCityMapUrl("Bhopal")).toBe("https://www.google.com/maps/search/?api=1&query=Bhopal%2C%20India");
  });

  it("does not create map links for unverified practice cities", () => {
    expect(practiceCityMapUrl("Mumbai")).toBeNull();
  });
});

describe("sitemap city list", () => {
  it("matches the shared practice-city allowlist", async () => {
    const { readFileSync } = await import("node:fs");
    const { PRACTICE_CITIES } = await import("./practiceCities");
    const source = readFileSync("supabase/functions/sitemap/index.ts", "utf8");
    const list = source.match(/const PRACTICE_CITIES = \[([^\]]*)\]/)?.[1] ?? "";
    expect(list.match(/"([^"]+)"/g)?.map((c) => c.slice(1, -1))).toEqual(PRACTICE_CITIES);
  });
});
