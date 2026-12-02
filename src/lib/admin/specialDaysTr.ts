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
  const mothersDay = nthWeekdayOfMonth(year, 4, 0, 2);
  const fathersDay = nthWeekdayOfMonth(year, 5, 0, 3);

  const all: SpecialDayItem[] = [
    ...fixed.map(([date, title, tag]) => ({ date, title, tag })),
    { date: mothersDay, title: "Anneler Günü", tag: "Sosyal Medya" },
    { date: fathersDay, title: "Babalar Günü", tag: "Sosyal Medya" },
  ];

  return all.sort((a, b) => a.date.localeCompare(b.date));
}
