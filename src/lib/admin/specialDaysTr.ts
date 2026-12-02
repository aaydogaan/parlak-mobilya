export interface SpecialDayItem {
  date: string; // YYYY-MM-DD
  title: string;
  tag: string;
}

function nthWeekdayOfMonth(year: number, monthZero: number, weekday: number, nth: number): string {
  const first = new Date(year, monthZero, 1);
  const diff = (weekday - first.getDay() + 7) % 7;
  const day = 1 + diff + (nth - 1) * 7;
  return `${year}-${String(monthZero + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function getTurkishSpecialDays(year: number): SpecialDayItem[] {
  const fixed: Array<[string, string, string]> = [
    [`${year}-01-01`, "Yılbaşı", "Özel Gün"],
    [`${year}-02-14`, "Sevgililer Günü", "Sosyal Medya"],
    [`${year}-03-08`, "Dünya Kadınlar Günü", "Sosyal Medya"],
    [`${year}-03-18`, "18 Mart Çanakkale Zaferi", "Milli Gün"],
    [`${year}-04-23`, "23 Nisan Ulusal Egemenlik ve Çocuk Bayramı", "Resmi Bayram"],
    [`${year}-05-01`, "1 Mayıs Emek ve Dayanışma Günü", "Resmi Gün"],
    [`${year}-05-19`, "19 Mayıs Atatürk'ü Anma, Gençlik ve Spor Bayramı", "Resmi Bayram"],
    [`${year}-07-15`, "15 Temmuz Demokrasi ve Milli Birlik Günü", "Resmi Gün"],
    [`${year}-08-30`, "30 Ağustos Zafer Bayramı", "Resmi Bayram"],
    [`${year}-10-29`, "29 Ekim Cumhuriyet Bayramı", "Resmi Bayram"],
    [`${year}-11-10`, "10 Kasım Atatürk'ü Anma Günü", "Anma Günü"],
    [`${year}-11-24`, "24 Kasım Öğretmenler Günü", "Sosyal Medya"],
  ];

  // Anneler Günü: Mayıs 2. Pazar (weekday 0), Babalar Günü: Haziran 3. Pazar (weekday 0)
  // Dünya Mimarlık Günü: Ekim 1. Pazartesi (weekday 1), Efsane Kasım: Kasım 4. Cuma (weekday 5)
  const mothersDay = nthWeekdayOfMonth(year, 4, 0, 2);
  const fathersDay = nthWeekdayOfMonth(year, 5, 0, 3);
  const architectureDay = nthWeekdayOfMonth(year, 9, 1, 1);
  const blackFriday = nthWeekdayOfMonth(year, 10, 5, 4);

  const religiousByYear: Record<number, Array<[string, string, string]>> = {
    2026: [
      ["2026-03-19", "Ramazan Bayramı Arefesi", "Dini Bayram"],
      ["2026-03-20", "Ramazan Bayramı (1. Gün)", "Dini Bayram"],
      ["2026-05-26", "Kurban Bayramı Arefesi", "Dini Bayram"],
      ["2026-05-27", "Kurban Bayramı (1. Gün)", "Dini Bayram"],
    ],
    2027: [
      ["2027-03-08", "Ramazan Bayramı Arefesi", "Dini Bayram"],
      ["2027-03-09", "Ramazan Bayramı (1. Gün)", "Dini Bayram"],
      ["2027-05-15", "Kurban Bayramı Arefesi", "Dini Bayram"],
      ["2027-05-16", "Kurban Bayramı (1. Gün)", "Dini Bayram"],
    ],
    2028: [
      ["2028-02-25", "Ramazan Bayramı Arefesi", "Dini Bayram"],
      ["2028-02-26", "Ramazan Bayramı (1. Gün)", "Dini Bayram"],
      ["2028-05-04", "Kurban Bayramı Arefesi", "Dini Bayram"],
      ["2028-05-05", "Kurban Bayramı (1. Gün)", "Dini Bayram"],
    ],
    2029: [
      ["2029-02-13", "Ramazan Bayramı Arefesi", "Dini Bayram"],
      ["2029-02-14", "Ramazan Bayramı (1. Gün)", "Dini Bayram"],
      ["2029-04-23", "Kurban Bayramı Arefesi", "Dini Bayram"],
      ["2029-04-24", "Kurban Bayramı (1. Gün)", "Dini Bayram"],
    ],
    2030: [
      ["2030-02-03", "Ramazan Bayramı Arefesi", "Dini Bayram"],
      ["2030-02-04", "Ramazan Bayramı (1. Gün)", "Dini Bayram"],
      ["2030-04-12", "Kurban Bayramı Arefesi", "Dini Bayram"],
      ["2030-04-13", "Kurban Bayramı (1. Gün)", "Dini Bayram"],
    ],
  };

  const all: SpecialDayItem[] = [
    ...fixed.map(([date, title, tag]) => ({ date, title, tag })),
    ...(religiousByYear[year] ?? []).map(([date, title, tag]) => ({ date, title, tag })),
    { date: mothersDay, title: "Anneler Günü", tag: "Sosyal Medya" },
    { date: fathersDay, title: "Babalar Günü", tag: "Sosyal Medya" },
    { date: architectureDay, title: "Dünya Mimarlık Günü", tag: "Sosyal Medya" },
    { date: blackFriday, title: "Efsane Kasım / İndirim Günü", tag: "Sosyal Medya" },
  ];

  return all.sort((a, b) => a.date.localeCompare(b.date));
}
