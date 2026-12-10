const JST_OFFSET_MIN = 9 * 60;

/**
 * ある瞬間（epoch ms）からJST（UTC+9）の年月日・時分秒・曜日を取り出す。
 * ブラウザやサーバーのローカルタイムゾーンに一切依存せず常に正確なJST値を返す。
 */
export interface JstParts {
  year: number;
  month: number; // 1-12
  day: number;   // 1-31
  hour: number;  // 0-23
  minute: number;// 0-59
  second: number;// 0-59
  dow: number;   // 0=日, 1=月, ..., 6=土
}

export function getJstParts(ms: number): JstParts {
  const jst = new Date(ms + JST_OFFSET_MIN * 60000);
  return {
    year: jst.getUTCFullYear(),
    month: jst.getUTCMonth() + 1,
    day: jst.getUTCDate(),
    hour: jst.getUTCHours(),
    minute: jst.getUTCMinutes(),
    second: jst.getUTCSeconds(),
    dow: jst.getUTCDay(),
  };
}

/** JSTの年月日時分から正確な epoch ms を作る */
export function jstFieldsToMs(y: number, m: number, d: number, h = 0, min = 0, sec = 0): number {
  return Date.UTC(y, m - 1, d, h, min, sec) - JST_OFFSET_MIN * 60000;
}

/** ある瞬間（epoch ms）を JST に補正した Date を返す（getHours 等が JST の値になる） */
export function jstShifted(date: Date | number): Date {
  const t = typeof date === 'number' ? date : date.getTime();
  const p = getJstParts(t);
  return new Date(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
}

/** JST補正済みDate（ローカルフィールド=JST値）を実際のepoch msへ戻す */
export function jstShiftedToMs(shifted: Date): number {
  return jstFieldsToMs(
    shifted.getFullYear(),
    shifted.getMonth() + 1,
    shifted.getDate(),
    shifted.getHours(),
    shifted.getMinutes(),
    shifted.getSeconds()
  );
}

/** アプリ内の「現在時刻」（JST補正済みDate）。offset分だけ未来へずらせる（テスト用） */
export function nowJst(offsetMin: number = 0): Date {
  return jstShifted(Date.now() + offsetMin * 60000);
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/** YYYY-MM-DD（JST基準） */
export function jstDateKey(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** epoch ms → YYYY-MM-DD（JST基準） */
export function jstDateKeyFromMs(ms: number): string {
  const p = getJstParts(ms);
  return `${p.year}-${pad2(p.month)}-${pad2(p.day)}`;
}

export function minutesToHM(min: number): string {
  const safe = Math.max(0, Math.floor(min));
  return `${pad2(Math.floor(safe / 60))}:${pad2(safe % 60)}`;
}

export function hmToMinutes(h: number, m: number): number {
  return h * 60 + m;
}

/** epoch ms または JST補正済みDate からJSTの分数（0:00起点）を取得 */
export function jstMinutesOfDay(d: Date | number): number {
  if (typeof d === 'number') {
    const p = getJstParts(d);
    return p.hour * 60 + p.minute;
  }
  return d.getHours() * 60 + d.getMinutes();
}

/** JSTの曜日（0=日,1=月,...6=土） */
export function jstDayOfWeek(d: Date | number): number {
  if (typeof d === 'number') return getJstParts(d).dow;
  return d.getDay();
}

/** 指定Date（JST補正済み）の週の月曜 0:00 を返す（JST基準・月曜始まり） */
export function jstWeekStartMonday(d: Date): Date {
  const dow = d.getDay(); // 0=日, 1=月...
  const diff = dow === 0 ? -6 : 1 - dow;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + diff, 0, 0, 0);
}

/** epoch ms からその週の月曜 0:00 JST の epoch ms を返す */
export function jstWeekStartMondayMs(ms: number): number {
  const p = getJstParts(ms);
  const diff = p.dow === 0 ? -6 : 1 - p.dow;
  return jstFieldsToMs(p.year, p.month, p.day + diff, 0, 0, 0);
}

/** 月曜起点の7日間配列（JST補正済みDateの配列） */
export function jstWeekDays(monday: Date): Date[] {
  return Array.from({ length: 7 }, (_, i) => {
    return new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i, 0, 0, 0);
  });
}

export function isSameJstDay(a: Date, b: Date): boolean {
  return jstDateKey(a) === jstDateKey(b);
}

export function formatJstFull(d: Date | number): string {
  const s = typeof d === 'number' ? jstShifted(d) : d;
  const dow = ['日', '月', '火', '水', '木', '金', '土'][s.getDay()];
  return `${s.getFullYear()}/${s.getMonth() + 1}/${s.getDate()}(${dow})`;
}

/** 「12/10(木)」形式 */
export function formatJstMd(d: Date | number): string {
  const s = typeof d === 'number' ? jstShifted(d) : d;
  const dow = ['日', '月', '火', '水', '木', '金', '土'][s.getDay()];
  return `${s.getMonth() + 1}/${s.getDate()}(${dow})`;
}

export function formatJstTime(d: Date | number): string {
  const s = typeof d === 'number' ? jstShifted(d) : d;
  return `${pad2(s.getHours())}:${pad2(s.getMinutes())}`;
}

export const DOW_JA = ['月', '火', '水', '木', '金', '土', '日'] as const;
