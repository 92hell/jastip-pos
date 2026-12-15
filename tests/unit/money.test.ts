import { describe, expect, it } from "vitest";
import { formatPercent, parsePercent, parseRupiah } from "@/lib/money";

describe("Typed amounts", () => {
  it("read rupiah the way they are written in jastip chats", () => {
    const cases: [string, number | null][] = [
      ["350.000", 350_000],
      ["Rp 350.000", 350_000],
      ["rp350000", 350_000],
      ["1.250.000", 1_250_000],
      ["25rb", 25_000],
      ["25 ribu", 25_000],
      ["25k", 25_000],
      ["1,5jt", 1_500_000],
      ["1.5 juta", 1_500_000],
      ["0", 0],
      ["", null],
      ["   ", null],
    ];
    for (const [typed, expected] of cases) expect(parseRupiah(typed), typed).toBe(expected);
  });

  it("refuse what is not an amount", () => {
    for (const typed of ["abc", "-5000", "12.34", "1.2.3", "25rbu", "10%"]) expect(parseRupiah(typed), typed).toBeNaN();
  });

  it("also read how invoices and bank apps write them: ',-', ',00', 'IDR', and '1jt 200rb'", () => {
    const cases: [string, number][] = [
      ["Rp 350.000,-", 350_000],
      ["350.000,-", 350_000],
      ["Rp350.000,00", 350_000],
      ["1.250.000,00", 1_250_000],
      ["1,250,000.00", 1_250_000],
      ["350000,00", 350_000],
      ["IDR 350.000", 350_000],
      ["idr350000", 350_000],
      ["IDR 1,250,000.00", 1_250_000],
      ["1jt 200rb", 1_200_000],
      ["1 jt 250 rb", 1_250_000],
      ["2juta 500ribu", 2_500_000],
      ["1jt 50k", 1_050_000],
    ];
    for (const [typed, expected] of cases) expect(parseRupiah(typed), typed).toBe(expected);
  });

  it("still refuse anything that could be read two ways, or is not whole rupiah", () => {
    for (const typed of [
      "350.000,50", // sen
      "1.250.000.00", // same separator for thousands and decimals
      "1,250.000", // mixed separators
      "350.00,-",
      "1,5jt 200rb", // a fraction and a remainder
      "1jt 1500rb", // remainder of a million or more
      "1jt 200", // remainder without a unit
      "200rb 1jt",
      "IDR",
      "Rp IDR 5000",
    ]) expect(parseRupiah(typed), typed).toBeNaN();
  });

  it("refuse a short number with zero sen, which is more likely a missed zero (350.00 for 350.000)", () => {
    for (const typed of ["350.00", "350,00", "Rp 350.00", "35,00", "5.00"]) expect(parseRupiah(typed), typed).toBeNaN();
    expect(parseRupiah("1.350,00")).toBe(1_350);
    expect(parseRupiah("3500,00")).toBe(3_500);
  });

  it("read percentages with a comma or a dot, up to 100%", () => {
    expect(parsePercent("10")).toBe(1000);
    expect(parsePercent("7,5")).toBe(750);
    expect(parsePercent("7.25%")).toBe(725);
    expect(parsePercent("100")).toBe(10_000);
    for (const typed of ["101", "-1", "abc", "7,555", ""]) expect(parsePercent(typed), typed).toBeNaN();
    expect(formatPercent(750, "id")).toBe("7,5");
    expect(formatPercent(750, "en")).toBe("7.5");
  });
});
