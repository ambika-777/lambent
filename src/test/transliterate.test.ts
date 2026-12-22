import { describe, it, expect } from "vitest";
import { romanToDevanagari } from "@/lib/transliterate";

describe("romanToDevanagari", () => {
  it("converts independent vowels at the start of a word", () => {
    expect(romanToDevanagari("a")).toBe("अ");
    expect(romanToDevanagari("aa")).toBe("आ");
    expect(romanToDevanagari("i")).toBe("इ");
    expect(romanToDevanagari("ee")).toBe("ई");
    expect(romanToDevanagari("u")).toBe("उ");
    expect(romanToDevanagari("oo")).toBe("ऊ");
    expect(romanToDevanagari("e")).toBe("ए");
    expect(romanToDevanagari("ai")).toBe("ऐ");
    expect(romanToDevanagari("o")).toBe("ओ");
    expect(romanToDevanagari("au")).toBe("औ");
    expect(romanToDevanagari("ri")).toBe("ऋ");
  });

  it("converts consonants with halant when no vowel follows", () => {
    expect(romanToDevanagari("k")).toBe("क्");
    expect(romanToDevanagari("kh")).toBe("ख्");
    expect(romanToDevanagari("g")).toBe("ग्");
    expect(romanToDevanagari("gh")).toBe("घ्");
    expect(romanToDevanagari("ng")).toBe("ङ्");
    expect(romanToDevanagari("ch")).toBe("च्");
    expect(romanToDevanagari("chh")).toBe("छ्");
    expect(romanToDevanagari("j")).toBe("ज्");
    expect(romanToDevanagari("jh")).toBe("झ्");
    expect(romanToDevanagari("ny")).toBe("ञ्");
    expect(romanToDevanagari("tt")).toBe("ट्");
    expect(romanToDevanagari("tth")).toBe("ठ्");
    expect(romanToDevanagari("dd")).toBe("ड्");
    expect(romanToDevanagari("ddh")).toBe("ढ्");
    expect(romanToDevanagari("nn")).toBe("ण्");
    expect(romanToDevanagari("t")).toBe("त्");
    expect(romanToDevanagari("th")).toBe("थ्");
    expect(romanToDevanagari("d")).toBe("द्");
    expect(romanToDevanagari("dh")).toBe("ध्");
    expect(romanToDevanagari("n")).toBe("न्");
    expect(romanToDevanagari("p")).toBe("प्");
    expect(romanToDevanagari("ph")).toBe("फ्");
    expect(romanToDevanagari("b")).toBe("ब्");
    expect(romanToDevanagari("bh")).toBe("भ्");
    expect(romanToDevanagari("m")).toBe("म्");
    expect(romanToDevanagari("y")).toBe("य्");
    expect(romanToDevanagari("r")).toBe("र्");
    expect(romanToDevanagari("l")).toBe("ल्");
    expect(romanToDevanagari("w")).toBe("व्");
    expect(romanToDevanagari("v")).toBe("व्");
    expect(romanToDevanagari("sh")).toBe("श्");
    expect(romanToDevanagari("shh")).toBe("ष्");
    expect(romanToDevanagari("s")).toBe("स्");
    expect(romanToDevanagari("h")).toBe("ह्");
    expect(romanToDevanagari("ksh")).toBe("क्ष्");
    expect(romanToDevanagari("gya")).toBe("ज्ञ्");
    expect(romanToDevanagari("tr")).toBe("त्र्");
  });

  it("handles inherent vowel 'a' after consonant", () => {
    expect(romanToDevanagari("ka")).toBe("क");
    expect(romanToDevanagari("kha")).toBe("ख");
    expect(romanToDevanagari("ga")).toBe("ग");
  });

  it("adds matras after consonants", () => {
    expect(romanToDevanagari("kaa")).toBe("का");
    expect(romanToDevanagari("ki")).toBe("कि");
    expect(romanToDevanagari("kee")).toBe("की");
    expect(romanToDevanagari("ku")).toBe("कु");
    expect(romanToDevanagari("koo")).toBe("कू");
    expect(romanToDevanagari("ke")).toBe("के");
    expect(romanToDevanagari("kau")).toBe("कौ");
    expect(romanToDevanagari("kri")).toBe("कृ");
    expect(romanToDevanagari("kr")).toBe("क्र्");
  });

  it("transliterates complete words like 'namaste'", () => {
    expect(romanToDevanagari("namaste")).toBe("नमस्ते");
    expect(romanToDevanagari("nepal")).toBe("नेपल्");
    expect(romanToDevanagari("nepaal")).toBe("नेपाल्");
    expect(romanToDevanagari("nepaala")).toBe("नेपाल");
  });

  it("preserves spaces and punctuation", () => {
    expect(romanToDevanagari("namaste, nepaal!")).toBe("नमस्ते, नेपाल्!");
  });
});
