import { useEffect, useRef } from 'react';
import { useApp } from './AppContext';
import { sendLocalNotification } from './notification';
import { generateLocalReview } from './reviewEngine';
import { formatJstMd, jstDateKey, jstFieldsToMs, jstShifted, jstWeekStartMonday } from './jst';
import type { PlayerId, WeekReviewData } from '../types';

/** ある週（月曜 YYYY-MM-DD 起点）の日曜20:00 JST の epoch ms */
export function sundayPublishMs(mondayKey: string): number {
  const [y, m, d] = mondayKey.split('-').map(Number);
  return jstFieldsToMs(y, m, d + 6, 20, 0, 0);
}

/** ある週の月曜 0:00 JST の epoch ms */
function mondayStartMs(mondayKey: string): number {
  const [y, m, d] = mondayKey.split('-').map(Number);
  return jstFieldsToMs(y, m, d, 0, 0, 0);
}

function weekStats(
  records: { playerId: PlayerId; startMs: number; endMs: number; problemCount: number }[],
  fromMs: number,
  toMs: number
) {
  const inWeek = records.filter((r) => r.startMs >= fromMs && r.startMs < toMs);
  const sum = (p: PlayerId, f: (r: typeof inWeek[number]) => number) =>
    inWeek.filter((r) => r.playerId === p).reduce((a, r) => a + f(r), 0);
  return {
    problems: (p: PlayerId) => sum(p, (r) => r.problemCount),
    minutes: (p: PlayerId) => sum(p, (r) => Math.max(0, (r.endMs - r.startMs) / 60000)),
  };
}

/**
 * 週次総評の自動発表（毎週日曜 20:00 JST）とキャッチアップ。
 * - その週の日曜 20:00 JST を過ぎていて、まだその週の総評が保存されていなければ自動生成して保存。
 * - 発表時にプッシュ通知とトースト通知を送信。
 */
export function useWeeklyReviewPublisher() {
  const { data, addWeekReview, setToast, nowMs, settings } = useApp();
  const publishedKeysRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const nowShifted = jstShifted(nowMs);
    const currentMonday = jstWeekStartMonday(nowShifted);

    // 今週および過去12週分をチェック（20:00を過ぎて未発表の週を自動発表）
    for (let w = 0; w < 12; w++) {
      const monday = new Date(
        currentMonday.getFullYear(),
        currentMonday.getMonth(),
        currentMonday.getDate() - 7 * w
      );
      const mondayKey = jstDateKey(monday);

      if (publishedKeysRef.current.has(mondayKey)) continue;
      if (data.reviews.some((r) => r.weekStartKey === mondayKey)) {
        publishedKeysRef.current.add(mondayKey);
        continue;
      }

      const pubMs = sundayPublishMs(mondayKey);
      if (nowMs < pubMs) continue; // まだ日曜20:00に達していない

      const fromMs = mondayStartMs(mondayKey);
      const toMs = fromMs + 7 * 24 * 3600 * 1000;
      const prevFromMs = fromMs - 7 * 24 * 3600 * 1000;

      const curStats = weekStats(data.records, fromMs, toMs);
      const prevStats = weekStats(data.records, prevFromMs, fromMs);

      const make = (p: PlayerId): { title: string; text: string } => {
        const other: PlayerId = p === 'A' ? 'B' : 'A';
        const totalProblems = curStats.problems(p);
        const totalMinutes = Math.round(curStats.minutes(p));
        const prevProblems = prevStats.problems(p);
        const prevMinutes = Math.round(prevStats.minutes(p));
        const otherProblems = curStats.problems(other);
        const otherMinutes = Math.round(curStats.minutes(other));

        const reviewData: WeekReviewData = {
          totalProblems,
          totalMinutes,
          prevProblems,
          prevMinutes,
          problemsDelta: totalProblems - prevProblems,
          minutesDelta: totalMinutes - prevMinutes,
          gapToPartnerProblems: otherProblems - totalProblems,
          gapToPartnerMinutes: otherMinutes - totalMinutes,
          isCloseBattle: Math.abs(otherProblems - totalProblems) <= 10,
          isDoubleAchievement: totalProblems > 0 && otherProblems > 0,
        };
        return generateLocalReview(
          p,
          p === 'A' ? settings.nameA : settings.nameB,
          reviewData,
          settings.spiceLevel,
          settings.toneInstruction
        );
      };

      const a = make('A');
      const b = make('B');
      const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);

      addWeekReview({
        id: crypto.randomUUID(),
        weekStartKey: mondayKey,
        textA: a.text,
        textB: b.text,
        titleA: a.title,
        titleB: b.title,
        createdAtMs: nowMs,
      });

      publishedKeysRef.current.add(mondayKey);
      const label = `${formatJstMd(monday)}〜${formatJstMd(sunday)}`;
      setToast(`📣 日曜20:00 週次総評が発表されました！（${label}）`);
      if (settings.notificationOn) {
        sendLocalNotification(
          '週次総評が発表されました！',
          `${label} の辛口コーチ総評＆称号がカレンダーに公開されました。`
        );
      }
      break;
    }
  }, [nowMs, data.records, data.reviews, addWeekReview, setToast, settings]);
}
