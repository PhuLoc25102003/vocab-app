const dateTimeCache = new Map<string, Intl.DateTimeFormat>();
const numberCache = new Map<string, Intl.NumberFormat>();
const relativeCache = new Map<string, Intl.RelativeTimeFormat>();

const toIntlLocale = (locale: string) => (locale === 'en' ? 'en-US' : 'vi-VN');

/** Cache `Intl.DateTimeFormat` ở cấp module để tránh khởi tạo lại trong render danh sách dài. */
export function getDateTimeFormatter(
  locale: string,
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
  const tag = toIntlLocale(locale);
  const key = `${tag}:${JSON.stringify(options)}`;
  let formatter = dateTimeCache.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(tag, options);
    dateTimeCache.set(key, formatter);
  }
  return formatter;
}

export function getNumberFormatter(
  locale: string,
  options?: Intl.NumberFormatOptions,
): Intl.NumberFormat {
  const tag = toIntlLocale(locale);
  const key = `${tag}:${options ? JSON.stringify(options) : ''}`;
  let formatter = numberCache.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(tag, options);
    numberCache.set(key, formatter);
  }
  return formatter;
}

export function getRelativeTimeFormatter(
  locale: string,
  options: Intl.RelativeTimeFormatOptions = { numeric: 'auto' },
): Intl.RelativeTimeFormat {
  const tag = toIntlLocale(locale);
  const key = `${tag}:${JSON.stringify(options)}`;
  let formatter = relativeCache.get(key);
  if (!formatter) {
    formatter = new Intl.RelativeTimeFormat(tag, options);
    relativeCache.set(key, formatter);
  }
  return formatter;
}
