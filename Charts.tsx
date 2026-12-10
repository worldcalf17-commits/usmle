import { useMemo } from 'react';
import type { PlayerId, StudyRecord } from '../types';
import { DOW_JA, jstDateKey, jstDateKeyFromMs, jstWeekDays, jstWeekStartMonday } from '../lib/jst';

interface Props {
  records: StudyRecord[];
  nameA: string;
  nameB: string;
  now: Date;
}

function ChartCard({ title, seriesA, seriesB, totalA, totalB, nameA, nameB }: {
  title: string;
  seriesA: number[];
  seriesB: number[];
  totalA: number;
  totalB: number;
  nameA: string;
  nameB: string;
}) {
  const max = Math.max(1, ...seriesA, ...seriesB);
  const barMax = Math.max(1, totalA, totalB);
  const linePoints = (arr: number[]) =>
    arr.map((v, i) => `${(i / (arr.length - 1 || 1)) * 300},${70 - (v / max) * 60}`).join(' ');

  return (
    <div className="rounded-xl bg-white border border-gray-200 p-4">
      <h3 className="text-sm font-semibold text-gray-700">{title}</h3>
      <div className="mt-3 flex gap-6">
        <div className="flex-1">
          <div className="text-[11px] text-gray-500 mb-1">累積</div>
          <div className="flex items-end gap-4 h-24">
            <div className="flex flex-col items-center justify-end h-full">
              <span className="text-xs font-bold text-blue-600">{Math.round(totalA * 10) / 10}</span>
              <div className="w-10 bg-blue-500 rounded-t transition-all" style={{ height: `${(totalA / barMax) * 80}px` }} />
              <span className="text-[10px] text-gray-500 mt-1">{nameA}</span>
            </div>
            <div className="flex flex-col items-center justify-end h-full">
              <span className="text-xs font-bold text-rose-600">{Math.round(totalB * 10) / 10}</span>
              <div className="w-10 bg-rose-500 rounded-t transition-all" style={{ height: `${(totalB / barMax) * 80}px` }} />
              <span className="text-[10px] text-gray-500 mt-1">{nameB}</span>
            </div>
          </div>
        </div>
        <div className="flex-1">
          <div className="text-[11px] text-gray-500 mb-1">日別推移</div>
          <svg viewBox="0 0 300 80" className="w-full h-24">
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <line key={i} x1="0" y1={70 - (i / 5) * 60} x2="300" y2={70 - (i / 5) * 60} stroke="#eee" strokeWidth="1" />
            ))}
            <polyline points={linePoints(seriesA)} fill="none" stroke="#3b82f6" strokeWidth="2" />
            <polyline points={linePoints(seriesB)} fill="none" stroke="#f43f5e" strokeWidth="2" />
          </svg>
          <div className="flex justify-between text-[10px] text-gray-400 px-1">
            {DOW_JA.map((d) => <span key={d}>{d}</span>)}
          </div>
        </div>
      </div>
    </div>
  );
}

export function Charts({ records, nameA, nameB, now }: Props) {
  const days = useMemo(() => jstWeekDays(jstWeekStartMonday(now)), [now.toDateString()]);
  const keys = days.map((d) => jstDateKey(d));

  const per = (p: PlayerId, f: (r: StudyRecord) => number) =>
    keys.map((k) => records.filter((r) => r.playerId === p && jstDateKeyFromMs(r.startMs) === k).reduce((a, r) => a + f(r), 0));

  const probA = per('A', (r) => r.problemCount);
  const probB = per('B', (r) => r.problemCount);
  const minA = per('A', (r) => (r.endMs - r.startMs) / 60000);
  const minB = per('B', (r) => (r.endMs - r.startMs) / 60000);

  return (
    <div className="grid gap-4">
      <ChartCard title="解いた問題数（メイン）" seriesA={probA} seriesB={probB}
        totalA={probA.reduce((a, b) => a + b, 0)} totalB={probB.reduce((a, b) => a + b, 0)}
        nameA={nameA} nameB={nameB} />
      <ChartCard title="勉強時間（分）" seriesA={minA} seriesB={minB}
        totalA={minA.reduce((a, b) => a + b, 0)} totalB={minB.reduce((a, b) => a + b, 0)}
        nameA={nameA} nameB={nameB} />
    </div>
  );
}
