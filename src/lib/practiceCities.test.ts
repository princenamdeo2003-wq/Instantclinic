import { describe, expect, it } from "vitest";
import { extractPracticeCity } from "./practiceCities";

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

  it("does not guess a city from a neighborhood or missing address", () => {
    expect(extractPracticeCity("Anant shree hospital indrapuri")).toBeNull();
    expect(extractPracticeCity(null)).toBeNull();
  });
});