export function toKstIsoString(date = new Date()): string {
  const kstOffsetMs = 9 * 60 * 60 * 1000;
  const kstDate = new Date(date.getTime() + kstOffsetMs);
  const isoLike = kstDate.toISOString().slice(0, 19);
  return `${isoLike}+09:00`;
}

export function spreadsheetDateToKstIso(value: string): string | null {
  const trimmed = value.trim();
  const match = trimmed.match(/^(\d{4})[.-](\d{1,2})[.-](\d{1,2})$/);

  if (!match) {
    return null;
  }

  const [, year, month, day] = match;
  return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}T00:00:00+09:00`;
}

export function formatKoreanDateTime(value: string): string {
  if (!value) {
    return "-";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("ko-KR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Seoul",
  }).format(date);
}

export function formatBackupTimestamp(date = new Date()): string {
  const kst = toKstIsoString(date);
  return `${kst.slice(0, 10)}-${kst.slice(11, 13)}${kst.slice(14, 16)}${kst.slice(17, 19)}`;
}
