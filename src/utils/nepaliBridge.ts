export interface NepaliCalendarAPI {
  getCurrentDate: () => string;
  convertADtoBS: (adDateStr: string) => string;
  isValidDate: (year: number, month: number, day: number) => boolean;
  getDaysInMonth: (year: number, month: number) => number;
  getMonthName: (month: number) => string;
  formatDate: (dateStr: string, format?: string) => string;
  parseDate: (dateStr: string) => { year: number; month: number; day: number } | null;
  getMonthData: (year: number, month: number) => {
    year: number;
    month: number;
    monthName: string;
    daysInMonth: number;
    firstDayOfWeek: number;
    weeks: (number | null)[][];
  };
  compareDates: (date1: string, date2: string) => number;
  isCurrentMonth: (dateStr: string) => boolean;
  isToday: (dateStr: string) => boolean;
}

export interface NepalDataAPI {
  MINISTRIES: string[];
  PROVINCE: Record<number, string>;
  DISTRICTS: Record<number, string[]>;
  MUNICIPALITIES: Record<number, Record<string, string[]>>;
  coords: Record<string, [number, number]>;
}

declare global {
  interface Window {
    NepaliCalendar?: NepaliCalendarAPI;
    nepalData?: NepalDataAPI;
    DISTRICT_NAME_MAP?: Record<string, string>;
  }
}

const NEPALI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];

export function toNepaliDigits(val: number | string): string {
  return String(val).replace(/\d/g, (d) => NEPALI_DIGITS[Number(d)] ?? d);
}

export const BS_MONTHS = [
  'बैशाख',
  'जेठ',
  'असार',
  'साउन',
  'भदौ',
  'असोज',
  'कार्तिक',
  'मंसिर',
  'पुष',
  'माघ',
  'फागुन',
  'चैत',
];

export const BS_WEEKDAYS_SHORT = ['आइत', 'सोम', 'मंगल', 'बुध', 'बिही', 'शुक्र', 'शनि'];

export function getCalendar(): NepaliCalendarAPI | null {
  return typeof window !== 'undefined' && window.NepaliCalendar ? window.NepaliCalendar : null;
}

export function getNepalData(): NepalDataAPI {
  if (typeof window !== 'undefined' && window.nepalData) {
    return window.nepalData;
  }
  return {
    MINISTRIES: ['प्रधानमन्त्री तथा मन्त्रिपरिषद्को कार्यालय'],
    PROVINCE: { 1: 'कोशी प्रदेश', 2: 'मधेश प्रदेश', 3: 'बागमती प्रदेश', 4: 'गण्डकी प्रदेश', 5: 'लुम्बिनी प्रदेश', 6: 'कर्णाली प्रदेश', 7: 'सुदूर पश्चिम प्रदेश' },
    DISTRICTS: { 3: ['काठमाडौं'] },
    MUNICIPALITIES: { 3: { काठमाडौं: ['काठमाडौं'] } },
    coords: { काठमाडौं: [27.71, 85.32] },
  };
}

export function getCurrentBsDate(): string {
  const cal = getCalendar();
  if (cal) {
    const d = cal.getCurrentDate();
    if (d) return d;
  }
  return '2083-08-21';
}

export function parseBsDate(dateStr: string): { year: number; month: number; day: number } {
  const cal = getCalendar();
  const parsed = cal?.parseDate(dateStr);
  if (parsed) return parsed;
  const parts = dateStr.split('-').map(Number);
  return {
    year: parts[0] || 2083,
    month: parts[1] || 1,
    day: parts[2] || 1,
  };
}

export function formatBsDateNepali(dateStr: string): string {
  const { year, month, day } = parseBsDate(dateStr);
  const monthName = getCalendar()?.getMonthName(month) || BS_MONTHS[month - 1] || '';
  return `${toNepaliDigits(year)} ${monthName} ${toNepaliDigits(day)}`;
}

export function getDaysInBsMonth(year: number, month: number): number {
  const cal = getCalendar();
  if (cal) return cal.getDaysInMonth(year, month);
  return 30;
}

export function addDaysBs(dateStr: string, delta: number): string {
  let { year, month, day } = parseBsDate(dateStr);
  day += delta;
  while (day > getDaysInBsMonth(year, month)) {
    day -= getDaysInBsMonth(year, month);
    month += 1;
    if (month > 12) {
      month = 1;
      year = Math.min(2090, year + 1);
    }
  }
  while (day < 1) {
    month -= 1;
    if (month < 1) {
      month = 12;
      year = Math.max(2080, year - 1);
    }
    day += getDaysInBsMonth(year, month);
  }
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function formatMinutesNepali(totalMinutes: number): string {
  const hrs = Math.floor(totalMinutes / 60);
  const mins = Math.round(totalMinutes % 60);
  if (hrs === 0) return `${toNepaliDigits(mins)} मिनेट`;
  if (mins === 0) return `${toNepaliDigits(hrs)} घण्टा`;
  return `${toNepaliDigits(hrs)} घण्टा ${toNepaliDigits(mins)} मिनेट`;
}

// Normalize spelling variants between nepalData.DISTRICTS and nepalData.coords
const DISTRICT_COORDS_ALIAS: Record<string, string> = {
  'सिराहा': 'सिरहा',
  'बाग्लुङ': 'बागलुङ',
  'पूर्वी रुकुम': 'रुकुम (पूर्व)',
  'पश्चिम रुकुम': 'रुकुम (पश्चिम)',
  'ओखलढुङ्गा': 'ओखलढुङ्गा',
};

export function normalizeDistrictForCoords(district: string): string {
  return DISTRICT_COORDS_ALIAS[district] || district;
}

export function getProvinceByDistrict(district: string): number {
  const data = getNepalData();
  const normalized = normalizeDistrictForCoords(district);
  for (const [provStr, districts] of Object.entries(data.DISTRICTS)) {
    for (const d of districts) {
      if (d === district || normalizeDistrictForCoords(d) === normalized) {
        return Number(provStr);
      }
    }
  }
  return 0;
}

export function getMunicipalitiesForDistrict(province: number, district: string): string[] {
  const data = getNepalData();
  const provMuni = data.MUNICIPALITIES[province];
  if (!provMuni) return [];
  if (provMuni[district]) return provMuni[district];
  const normalized = normalizeDistrictForCoords(district);
  if (provMuni[normalized]) return provMuni[normalized];
  return [];
}

export function getFiscalQuarter(bsMonth: number): number {
  if (bsMonth >= 4 && bsMonth <= 6) return 1;
  if (bsMonth >= 7 && bsMonth <= 9) return 2;
  if (bsMonth >= 10 && bsMonth <= 12) return 3;
  return 4;
}

export function getFiscalYearLabel(bsYear: number, bsMonth: number): string {
  const startYear = bsMonth >= 4 ? bsYear : bsYear - 1;
  const endShort = (startYear + 1) % 100;
  return `${toNepaliDigits(startYear)}/${toNepaliDigits(String(endShort).padStart(2, '0'))}`;
}
