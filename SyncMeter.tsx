import { useMemo } from 'react';
import { Zap } from 'lucide-react';
import type { StudyRecord } from '../types';
import type { PlayerId } from '../types';

interface Props {
  records: StudyRecord[];
  nameA: string;
  nameB: string;
}

export function SyncMeter({ records, nameA, nameB }: Props) {
  const totals = useMemo(() => {
    const sum = (p: PlayerId) =>
      records.filter((r) => r.playerId === p).reduce((a, r) => a + r.problemCount, 0);
    return { a: sum('A'), b: sum('B') };
  }, [records]);

  const gap = Math.abs(totals.a - totals.b);
  const closeBattle = gap <= 10;
  const bothActive = totals.a > 0 && totals.b > 0;
  const double = closeBattle && bothActive;

  return (
    <div className={`rounded-xl p-4 border transition-all ${double ? 'border-amber-400 bg-amber-50 shadow-[0_0_20px_rgba(251,191,36,0.4)]' : closeBattle ? 'border-emerald-400 bg-emerald-50' : 'border-gray-200 bg-white'}`}>
      <div className="flex items-center gap-2">
        <Zap className={`w-4 h-4 ${double ? 'text-amber-500' : closeBattle ? 'text-emerald-500' : 'text-gray-400'}`} />
        <span className="text-xs font-semibold text-gray-600">シンクロ／追い上げメーター</span>
      </div>
      <div className="mt-2 text-2xl font-bold">
        {double ? <span className="text-amber-600">ダブル達成！</span> : closeBattle ? <span className="text-emerald-600">接戦モード！</span> : <span className="text-gray-500">差 {gap} 問</span>}
      </div>
      <div className="mt-1 text-xs text-gray-500">{nameA}: {totals.a}問 / {nameB}: {totals.b}問</div>
      <div className="mt-2 h-2 rounded bg-gray-100 overflow-hidden flex">
        <div className="h-full bg-blue-500 transition-all" style={{ width: `${totals.a + totals.b > 0 ? (totals.a / (totals.a + totals.b)) * 100 : 50}%` }} />
        <div className="h-full bg-rose-500 transition-all" style={{ width: `${totals.a + totals.b > 0 ? (totals.b / (totals.a + totals.b)) * 100 : 50}%` }} />
      </div>
    </div>
  );
}
