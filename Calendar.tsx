import { CalendarCheck2, ChevronLeft, ChevronRight, MessageSquareText, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Reservation, StudyRecord } from '../types';
import {
  formatJstMd, formatJstTime, getJstParts, jstDateKey, jstDateKeyFromMs, jstFieldsToMs,
  jstMinutesOfDay, jstShifted, jstWeekDays, jstWeekStartMonday, pad2,
} from '../lib/jst';
import { useApp } from '../lib/AppContext';

const HOUR_PX = 56;
const DAY_LABEL = ['月', '火', '水', '木', '金', '土', '日'];

interface Props {
  now: Date;
  reservations: Reservation[];
  records: StudyRecord[];
  onSlotClick: (startMs: number) => void;
  onRecordClick: (record: StudyRecord) => void;
}

export function Calendar({ now, reservations, records, onSlotClick, onRecordClick }: Props) {
  const { data, isViewer, cancelReservation, activePlayer, sessionStartMs, nowMs } = useApp();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [viewMonday, setViewMonday] = useState<Date>(() => jstWeekStartMonday(now));
  const [reviewOpen, setReviewOpen] = useState(true);
  const days = useMemo(() => jstWeekDays(viewMonday), [viewMonday]);

  const nowMinutes = jstMinutesOfDay(now);
  const nowDateKey = jstDateKey(now);
  const viewMondayKey = jstDateKey(viewMonday);
  const weekReview = data.reviews.find((r) => r.weekStartKey === viewMondayKey);

  // 初期表示時に現在時刻の青線付近へスクロール
  useEffect(() => {
    const sc = scrollerRef.current;
    if (!sc) return;
    const y = (nowMinutes / 60) * HOUR_PX;
    sc.scrollTop = Math.max(0, y - sc.clientHeight / 2);
  }, []);

  const shiftWeek = (offsetDays: number) => {
    setViewMonday((m) => new Date(m.getFullYear(), m.getMonth(), m.getDate() + offsetDays));
  };

  const goThisWeek = () => {
    setViewMonday(jstWeekStartMonday(now));
  };

  const jumpToJstDate = (y: number, m: number, d: number) => {
    const ms = jstFieldsToMs(y, m, d, 12, 0, 0);
    setViewMonday(jstWeekStartMonday(jstShifted(ms)));
  };

  // 年・月・週プルダウン用の選択肢生成
  const years = useMemo(() => {
    const baseY = now.getFullYear();
    return Array.from({ length: 7 }, (_, i) => baseY - 2 + i);
  }, [now]);

  const weeksInSelectedMonth = useMemo(() => {
    const y = viewMonday.getFullYear();
    const m = viewMonday.getMonth() + 1;
    const firstDay = new Date(y, m - 1, 1);
    const firstMon = jstWeekStartMonday(firstDay);
    const list: { monday: Date; label: string; key: string }[] = [];
    for (let i = 0; i < 6; i++) {
      const mon = new Date(firstMon.getFullYear(), firstMon.getMonth(), firstMon.getDate() + i * 7);
      const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6);
      // その月に1日でも含まれる週をリスト化
      if (mon.getMonth() + 1 !== m && sun.getMonth() + 1 !== m && i > 0) break;
      list.push({
        monday: mon,
        key: jstDateKey(mon),
        label: `第${i + 1}週 (${mon.getMonth() + 1}/${mon.getDate()}〜${sun.getMonth() + 1}/${sun.getDate()})`,
      });
    }
    return list;
  }, [viewMonday]);

  const monthOf = viewMonday.getMonth() + 1;

  return (
    <div className="flex flex-col h-full">
      {/* 週ナビゲーション & 年・月・週・日付ジャンプ */}
      <div className="flex items-center gap-1.5 border-b border-gray-200 bg-white px-2.5 py-2 flex-wrap z-10">
        <div className="flex items-center gap-1">
          <button
            onClick={() => shiftWeek(-7)}
            className="px-2 py-1 rounded-lg text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 flex items-center gap-0.5"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> 前の週
          </button>
          <button
            onClick={goThisWeek}
            className="px-2.5 py-1 rounded-lg text-xs font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200"
          >
            今週
          </button>
          <button
            onClick={() => shiftWeek(7)}
            className="px-2 py-1 rounded-lg text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 flex items-center gap-0.5"
          >
            次の週 <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <span className="text-xs sm:text-sm font-bold text-gray-800 ml-1">
          {viewMonday.getFullYear()}年 {formatJstMd(days[0])} 〜 {formatJstMd(days[6])}
        </span>

        {/* 年・月・週プルダウン＆日付ピッカー */}
        <div className="ml-auto flex items-center gap-1 flex-wrap">
          <select
            aria-label="年を選択"
            value={viewMonday.getFullYear()}
            onChange={(e) => jumpToJstDate(Number(e.target.value), monthOf, viewMonday.getDate())}
            className="text-xs rounded-lg border border-gray-200 px-1.5 py-1 bg-white text-gray-700"
          >
            {years.map((y) => (
              <option key={y} value={y}>{y}年</option>
            ))}
          </select>
          <select
            aria-label="月を選択"
            value={monthOf}
            onChange={(e) => jumpToJstDate(viewMonday.getFullYear(), Number(e.target.value), 1)}
            className="text-xs rounded-lg border border-gray-200 px-1.5 py-1 bg-white text-gray-700"
          >
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={m}>{m}月</option>
            ))}
          </select>
          <select
            aria-label="週を選択"
            value={viewMondayKey}
            onChange={(e) => {
              const found = weeksInSelectedMonth.find((w) => w.key === e.target.value);
              if (found) setViewMonday(found.monday);
            }}
            className="text-xs rounded-lg border border-gray-200 px-1.5 py-1 bg-white text-gray-700"
          >
            {!weeksInSelectedMonth.some((w) => w.key === viewMondayKey) && (
              <option value={viewMondayKey}>
                {formatJstMd(days[0])}〜{formatJstMd(days[6])}
              </option>
            )}
            {weeksInSelectedMonth.map((w) => (
              <option key={w.key} value={w.key}>{w.label}</option>
            ))}
          </select>
          <input
            type="date"
            aria-label="日付からジャンプ"
            value={viewMondayKey}
            onChange={(e) => {
              const [y, m, d] = e.target.value.split('-').map(Number);
              if (!y || !m || !d) return;
              jumpToJstDate(y, m, d);
            }}
            className="text-xs rounded-lg border border-gray-200 px-1.5 py-1 bg-white text-gray-700"
          />
        </div>
      </div>

      {/* 日曜20:00発表の週次総評（該当週のカレンダー上部に表示・過去週も閲覧可能） */}
      {weekReview ? (
        <div
          className="px-3 py-2 bg-gradient-to-r from-indigo-50 to-purple-50 border-b border-indigo-200 text-xs text-indigo-950 cursor-pointer"
          onClick={() => setReviewOpen((o) => !o)}
        >
          <div className="flex items-center justify-between">
            <span className="font-bold flex items-center gap-1.5 text-indigo-800">
              <MessageSquareText className="w-3.5 h-3.5 text-indigo-600" />
              日曜20:00発表・週次総評（{formatJstMd(days[6])}）
            </span>
            <span className="text-[10px] text-indigo-500 font-semibold">
              {reviewOpen ? '▲ 折りたたむ' : '▼ 全文を見る'}
            </span>
          </div>
          {reviewOpen && (
            <div className="mt-1.5 space-y-1.5 leading-relaxed">
              <p className="whitespace-pre-wrap bg-white/70 rounded-lg px-2.5 py-1.5 border border-indigo-100">
                <b className="text-blue-700">【{data.settings.nameA}／{weekReview.titleA}】</b> {weekReview.textA}
              </p>
              <p className="whitespace-pre-wrap bg-white/70 rounded-lg px-2.5 py-1.5 border border-rose-100">
                <b className="text-rose-700">【{data.settings.nameB}／{weekReview.titleB}】</b> {weekReview.textB}
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="px-3 py-1.5 bg-gray-50 border-b border-gray-100 text-[11px] text-gray-500 flex items-center justify-between">
          <span>
            ※ この週の総評は <b>{formatJstMd(days[6])} 20:00 (JST)</b> に自動発表され、ここに表示されます
          </span>
        </div>
      )}

      {/* 曜日・日付ヘッダー（月〜日） */}
      <div className="grid grid-cols-[52px_repeat(7,1fr)] border-b border-gray-200 bg-white sticky top-0 z-10">
        <div className="border-r border-gray-200 flex items-center justify-center text-[10px] text-gray-400">
          JST
        </div>
        {days.map((d, i) => {
          const key = jstDateKey(d);
          const isToday = key === nowDateKey;
          const isSun = i === 6;
          return (
            <div
              key={key}
              className={`px-1 py-2 text-center border-r ${isSun ? 'border-r-0' : 'border-gray-100'} ${isToday ? 'bg-sky-50' : ''}`}
            >
              <div className={`text-[11px] font-medium ${isToday ? 'text-sky-600' : isSun ? 'text-rose-500' : i === 5 ? 'text-blue-500' : 'text-gray-500'}`}>
                {DAY_LABEL[i]}
              </div>
              <div className={`text-sm font-bold ${isToday ? 'text-sky-700' : 'text-gray-800'}`}>
                {d.getMonth() + 1}/{d.getDate()}
              </div>
              <CalendarCheck2 className={`mx-auto mt-1 w-3.5 h-3.5 ${isToday ? 'text-sky-500' : isSun && weekReview ? 'text-indigo-500' : 'text-gray-300'}`} />
            </div>
          );
        })}
      </div>

      {/* 24時間バーチカルグリッド（5分刻みスナップ） */}
      <div ref={scrollerRef} className="overflow-y-auto flex-1 relative">
        <div className="grid grid-cols-[52px_repeat(7,1fr)] relative" style={{ height: 24 * HOUR_PX }}>
          {/* 時間列 */}
          <div className="relative border-r border-gray-200 bg-gray-50/40">
            {Array.from({ length: 24 }, (_, h) => (
              <div key={h} className="absolute right-1.5 text-[10px] font-mono text-gray-400" style={{ top: h * HOUR_PX - 6 }}>
                {pad2(h)}:00
              </div>
            ))}
          </div>

          {/* 7日分 */}
          {days.map((d, i) => {
            const key = jstDateKey(d);
            const dayRecords = records.filter((r) => jstDateKeyFromMs(r.startMs) === key);
            const dayResv = reservations.filter(
              (r) => !r.manuallyCancelled && !r.autoCancelled && r.dateKey === key && r.endMs > r.startMs
            );
            const isToday = key === nowDateKey;
            const hasActiveSessionToday = activePlayer && sessionStartMs !== null && jstDateKeyFromMs(sessionStartMs) === key;

            return (
              <div
                key={key}
                className={`relative border-r ${i === 6 ? 'border-r-0' : 'border-gray-100'} ${isToday ? 'bg-sky-50/30' : ''} ${!isViewer ? 'cursor-pointer' : ''}`}
                onClick={(e) => {
                  if (isViewer) return;
                  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                  const offsetY = e.clientY - rect.top;
                  const snapped = Math.round(offsetY / (HOUR_PX / 12)) * 5;
                  const mins = Math.min(24 * 60 - 5, Math.max(0, snapped));
                  const clickedMs = jstFieldsToMs(
                    d.getFullYear(),
                    d.getMonth() + 1,
                    d.getDate(),
                    Math.floor(mins / 60),
                    mins % 60,
                    0
                  );
                  onSlotClick(clickedMs);
                }}
              >
                {/* 1時間ごとのライン */}
                {Array.from({ length: 24 }, (_, h) => (
                  <div key={`h${h}`} className="absolute left-0 right-0 border-t border-gray-200" style={{ top: h * HOUR_PX }} />
                ))}
                {/* 5分ドット目盛り */}
                {Array.from({ length: 24 * 12 }, (_, m) => {
                  if (m % 12 === 0) return null;
                  return (
                    <div
                      key={`d${m}`}
                      className={`absolute left-0 ${m % 6 === 0 ? 'w-2' : 'w-1'} border-t border-dotted ${m % 6 === 0 ? 'border-gray-300' : 'border-gray-200'}`}
                      style={{ top: (m / 12) * HOUR_PX }}
                    />
                  );
                })}

                {/* 事前予約枠 */}
                {dayResv.map((r) => {
                  const sp = getJstParts(r.startMs);
                  const top = ((sp.hour * 60 + sp.minute) / 60) * HOUR_PX;
                  const h = Math.max(16, ((r.endMs - r.startMs) / 60000 / 60) * HOUR_PX);
                  const pName = r.playerId === 'A' ? data.settings.nameA : data.settings.nameB;
                  return (
                    <div
                      key={r.id}
                      onClick={(e) => e.stopPropagation()}
                      className={`absolute left-0.5 right-0.5 rounded border-2 border-dashed px-1 py-0.5 text-[10px] leading-tight overflow-hidden flex flex-col justify-between ${
                        r.playerId === 'A'
                          ? 'border-blue-400 bg-blue-50/90 text-blue-700'
                          : 'border-rose-400 bg-rose-50/90 text-rose-700'
                      }`}
                      style={{ top, height: h }}
                    >
                      <div className="flex items-center justify-between gap-0.5">
                        <span className="font-bold truncate">予約({pName})</span>
                        {!isViewer && (
                          <button
                            title="予約をキャンセル"
                            onClick={(e) => {
                              e.stopPropagation();
                              cancelReservation(r.id);
                            }}
                            className="p-0.5 rounded hover:bg-black/10 shrink-0"
                          >
                            <Trash2 className="w-2.5 h-2.5" />
                          </button>
                        )}
                      </div>
                      <span className="font-mono text-[9px]">
                        {formatJstTime(r.startMs)}-{formatJstTime(r.endMs)}
                      </span>
                    </div>
                  );
                })}

                {/* 現在進行中のセッションバー */}
                {hasActiveSessionToday && sessionStartMs !== null && (() => {
                  const sp = getJstParts(sessionStartMs);
                  const top = ((sp.hour * 60 + sp.minute) / 60) * HOUR_PX;
                  const durMin = Math.max(5, (nowMs - sessionStartMs) / 60000);
                  const h = Math.max(16, (durMin / 60) * HOUR_PX);
                  const pName = activePlayer === 'A' ? data.settings.nameA : data.settings.nameB;
                  return (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className={`absolute left-1 right-1 rounded px-1 py-0.5 text-[10px] leading-tight text-white font-semibold shadow animate-pulse z-10 ${
                        activePlayer === 'A' ? 'bg-blue-500' : 'bg-rose-500'
                      }`}
                      style={{ top, height: h }}
                    >
                      使用中({pName}) {formatJstTime(sessionStartMs)}〜
                    </div>
                  );
                })()}

                {/* 過去の学習実績バー */}
                {dayRecords.map((rec) => {
                  const sp = getJstParts(rec.startMs);
                  const top = ((sp.hour * 60 + sp.minute) / 60) * HOUR_PX;
                  const h = Math.max(16, ((rec.endMs - rec.startMs) / 60000 / 60) * HOUR_PX);
                  const pName = rec.playerId === 'A' ? data.settings.nameA : data.settings.nameB;
                  return (
                    <div
                      key={rec.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        onRecordClick(rec);
                      }}
                      className={`absolute left-1 right-1 rounded px-1 py-0.5 text-[10px] leading-tight text-white overflow-hidden cursor-pointer hover:opacity-90 shadow-sm ${
                        rec.playerId === 'A' ? 'bg-blue-600' : 'bg-rose-600'
                      }`}
                      style={{ top, height: h }}
                    >
                      <div className="font-bold truncate">
                        {pName} {rec.problemCount}問
                      </div>
                      <div className="font-mono text-[9px] opacity-90">
                        {formatJstTime(rec.startMs)}-{formatJstTime(rec.endMs)}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}

          {/* 現在時刻を示す青色の横線（表示中の週に今日が含まれるとき） */}
          {days.some((d) => jstDateKey(d) === nowDateKey) && (
            <div
              className="absolute left-[52px] right-0 pointer-events-none z-20"
              style={{ top: (nowMinutes / 60) * HOUR_PX }}
            >
              <div className="h-[2px] bg-blue-600 relative shadow-sm">
                <div className="absolute -left-1.5 -top-1 w-2.5 h-2.5 rounded-full bg-blue-600 ring-2 ring-white" />
                <span className="absolute right-1 -top-4 bg-blue-600 text-white text-[9px] font-mono px-1 rounded">
                  {formatJstTime(now)}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export { HOUR_PX };
