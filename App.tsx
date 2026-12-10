import { useState } from 'react';
import { Play, Square, Settings, History, Users, Volume2, VolumeX, Zap, Clock, RotateCcw } from 'lucide-react';
import { AppProvider, useApp } from './lib/AppContext';
import { Calendar } from './components/Calendar';
import { ReservationModal } from './components/ReservationModal';
import { RecordModal } from './components/RecordModal';
import { SettingsModal } from './components/SettingsModal';
import { HistoryModal } from './components/HistoryModal';
import { Celebration } from './components/Celebration';
import { SyncMeter } from './components/SyncMeter';
import { Charts } from './components/Charts';
import { useSystemWatchdogs } from './lib/useSystemWatchdogs';
import { useWeeklyReviewPublisher } from './lib/useWeeklyReviewPublisher';
import { formatJstFull, formatJstTime, minutesToHM } from './lib/jst';
import { generateLocalReview } from './lib/reviewEngine';
import { playSound } from './lib/sound';

function Header() {
  const { role, setRole, data, updateSettings } = useApp();
  const [showSettings, setShowSettings] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const s = data.settings;

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
        <h1 className="text-base sm:text-lg font-bold text-gray-800 flex items-center gap-2">
          <Zap className="w-5 h-5 text-sky-500" /> 問題集シェア帳
        </h1>
        <div className="flex items-center gap-1.5">
          {(['A', 'B', 'VIEWER'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRole(r)}
              className={`px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                role === r ? 'bg-sky-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {r === 'A' ? s.nameA : r === 'B' ? s.nameB : <Users className="w-3.5 h-3.5 inline" />}
              {r === 'VIEWER' && <span className="ml-1 hidden sm:inline">観客</span>}
            </button>
          ))}
          <button
            onClick={() => {
              updateSettings({ soundOn: !s.soundOn });
              if (!s.soundOn) playSound('coin');
            }}
            className="p-2 rounded-lg hover:bg-gray-100"
          >
            {s.soundOn ? <Volume2 className="w-4 h-4 text-gray-600" /> : <VolumeX className="w-4 h-4 text-gray-400" />}
          </button>
          <button onClick={() => setShowHistory(true)} className="p-2 rounded-lg hover:bg-gray-100">
            <History className="w-4 h-4 text-gray-600" />
          </button>
          <button onClick={() => setShowSettings(true)} className="p-2 rounded-lg hover:bg-gray-100">
            <Settings className="w-4 h-4 text-gray-600" />
          </button>
        </div>
      </div>
      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
      {showHistory && <HistoryModal onClose={() => setShowHistory(false)} />}
      <ToastHost />
    </header>
  );
}

function ToastHost() {
  const { toast, setToast } = useApp();
  if (!toast) return null;
  return (
    <div
      className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-gray-900 text-white text-sm px-4 py-2.5 rounded-xl shadow-lg max-w-sm cursor-pointer"
      onClick={() => setToast(null)}
    >
      {toast}
    </div>
  );
}

function StatusCard() {
  const { activePlayer, sessionStartMs, nowMs, data } = useApp();
  const elapsed = activePlayer && sessionStartMs ? Math.max(0, Math.floor((nowMs - sessionStartMs) / 60000)) : 0;
  const name = activePlayer === 'A' ? data.settings.nameA : activePlayer === 'B' ? data.settings.nameB : null;
  return (
    <div className={`rounded-2xl p-6 text-center border-2 ${activePlayer ? 'bg-amber-50 border-amber-300' : 'bg-emerald-50 border-emerald-300'}`}>
      <p className="text-xs font-semibold text-gray-500">現在の状況</p>
      {activePlayer ? (
        <>
          <p className="mt-1 text-2xl sm:text-3xl font-extrabold text-amber-700">{name} が使用中</p>
          <p className="mt-1 text-4xl font-mono font-bold text-amber-800 tabular-nums">{minutesToHM(elapsed)}</p>
        </>
      ) : (
        <p className="mt-1 text-2xl sm:text-3xl font-extrabold text-emerald-700">現在空き（利用可能）</p>
      )}
    </div>
  );
}

function StartEndControls() {
  const { role, activePlayer, sessionStartMs, nowMs, canStart, start, end, data } = useApp();
  const isViewer = role === 'VIEWER';
  const elapsed = activePlayer && sessionStartMs ? Math.floor((nowMs - sessionStartMs) / 60000) : 0;
  const nameA = data.settings.nameA;
  const nameB = data.settings.nameB;

  const btn = (p: 'A' | 'B', label: string) => {
    const isMe = activePlayer === p;
    const isActive = isMe && sessionStartMs !== null;
    const enabled = isViewer ? false : isActive ? true : canStart(p);
    return (
      <div className="flex-1">
        <button
          onClick={() => (isActive ? end(p) : start(p))}
          disabled={!enabled}
          className={`w-full py-4 rounded-2xl font-extrabold text-base flex items-center justify-center gap-2 transition-all ${
            isActive
              ? 'bg-rose-500 text-white hover:bg-rose-600 shadow-lg'
              : enabled
                ? 'bg-emerald-500 text-white hover:bg-emerald-600 shadow-lg'
                : 'bg-gray-100 text-gray-400 cursor-not-allowed'
          }`}
        >
          {isActive ? <><Square className="w-5 h-5" /> End（{minutesToHM(elapsed)}）</> : <><Play className="w-5 h-5" /> Start（{label}）</>}
        </button>
      </div>
    );
  };

  return (
    <div className="flex gap-3">
      {btn('A', nameA)}
      {btn('B', nameB)}
    </div>
  );
}

function DebugBar() {
  const { clockOffsetMin, advanceClock, resetClock, nowMs } = useApp();
  return (
    <div className="bg-gray-900 text-gray-300 rounded-xl px-4 py-2.5 flex items-center gap-2 overflow-x-auto text-xs">
      <Clock className="w-3.5 h-3.5 shrink-0" />
      <span className="font-mono shrink-0">JST {formatJstFull(nowMs)} {formatJstTime(nowMs)}</span>
      <span className="text-gray-500 shrink-0">(offset +{clockOffsetMin}分)</span>
      <div className="flex gap-1 ml-auto shrink-0">
        {[15, 90, 120, 1440].map((m) => (
          <button
            key={m}
            onClick={() => advanceClock(m)}
            className="px-2 py-1 rounded bg-gray-800 hover:bg-gray-700 text-[11px] font-semibold"
          >
            {m === 1440 ? '+1日' : `+${m}分`}
          </button>
        ))}
        <button
          onClick={resetClock}
          className="px-2 py-1 rounded bg-sky-900 hover:bg-sky-800 text-[11px] font-semibold flex items-center gap-1"
        >
          <RotateCcw className="w-3 h-3" /> リセット
        </button>
      </div>
    </div>
  );
}

function WeekReviewCard() {
  const { data, role, nowMs } = useApp();
  const s = data.settings;
  const [text, setText] = useState<string | null>(null);
  const latestReview = [...data.reviews].sort((a, b) => b.weekStartKey.localeCompare(a.weekStartKey))[0];

  const genPreview = () => {
    if (role === 'VIEWER') return;
    const weekMs = 7 * 24 * 3600 * 1000;
    const weekRecords = data.records.filter((r) => r.endMs > nowMs - weekMs);
    const prevRecords = data.records.filter((r) => r.endMs > nowMs - 2 * weekMs && r.endMs <= nowMs - weekMs);
    const sum = (arr: typeof weekRecords, f: (r: typeof weekRecords[number]) => number) => arr.reduce((a, r) => a + f(r), 0);
    const forPlayer = (p: 'A' | 'B') => {
      const cur = weekRecords.filter((r) => r.playerId === p);
      const prev = prevRecords.filter((r) => r.playerId === p);
      const totalProblems = sum(cur, (r) => r.problemCount);
      const totalMinutes = sum(cur, (r) => (r.endMs - r.startMs) / 60000);
      const prevProblems = sum(prev, (r) => r.problemCount);
      const prevMinutes = sum(prev, (r) => (r.endMs - r.startMs) / 60000);
      const other = p === 'A' ? 'B' : 'A';
      const otherProblems = sum(weekRecords.filter((r) => r.playerId === other), (r) => r.problemCount);
      const otherMinutes = sum(weekRecords.filter((r) => r.playerId === other), (r) => (r.endMs - r.startMs) / 60000);
      const generated = generateLocalReview(p, p === 'A' ? s.nameA : s.nameB, {
        totalProblems, totalMinutes, prevProblems, prevMinutes,
        problemsDelta: totalProblems - prevProblems, minutesDelta: totalMinutes - prevMinutes,
        gapToPartnerProblems: otherProblems - totalProblems, gapToPartnerMinutes: otherMinutes - totalMinutes,
        isCloseBattle: Math.abs(otherProblems - totalProblems) <= 10,
        isDoubleAchievement: totalProblems > 0 && otherProblems > 0,
      }, s.spiceLevel, s.toneInstruction);
      return `【${p === 'A' ? s.nameA : s.nameB}さん】称号: ${generated.title}\n${generated.text}`;
    };
    setText(`${forPlayer('A')}\n\n${forPlayer('B')}`);
  };

  return (
    <div className="rounded-xl bg-gradient-to-r from-indigo-50 to-sky-50 border border-indigo-100 p-4">
      <h3 className="text-sm font-semibold text-gray-700">週次総評（毎週日曜 20:00 自動発表）</h3>
      {latestReview ? (
        <div className="mt-2 space-y-1.5 text-xs text-gray-700">
          <p className="font-semibold text-indigo-700">最新の発表済み総評（{latestReview.weekStartKey} 週）:</p>
          <p className="whitespace-pre-wrap"><b>{s.nameA}／{latestReview.titleA}</b>: {latestReview.textA}</p>
          <p className="whitespace-pre-wrap"><b>{s.nameB}／{latestReview.titleB}</b>: {latestReview.textB}</p>
        </div>
      ) : (
        <p className="mt-2 text-xs text-gray-500">
          毎週日曜日の 20:00 (JST) に自動生成・プッシュ通知され、カレンダーの該当週にも表示されます。
        </p>
      )}
      {text && (
        <div className="mt-3 p-2.5 rounded-lg bg-white/80 border border-indigo-100 text-xs text-gray-700 whitespace-pre-wrap">
          <div className="text-[10px] font-bold text-indigo-500 mb-1">プレビュー結果</div>
          {text}
        </div>
      )}
      <button
        onClick={genPreview}
        disabled={role === 'VIEWER'}
        className="mt-3 w-full py-2 rounded-lg bg-indigo-500 text-white text-xs font-bold hover:bg-indigo-600 disabled:opacity-40"
      >
        今すぐプレビュー試作（テスト）
      </button>
    </div>
  );
}

function MainLayout() {
  const {
    data, now, isViewer, role,
    showCelebration, dismissCelebration,
  } = useApp();
  useSystemWatchdogs();
  useWeeklyReviewPublisher();
  const [resvModalFor, setResvModalFor] = useState<number | null>(null);
  const [recModalFor, setRecModalFor] = useState<string | null>(null);
  const editingRecord = data.records.find((r) => r.id === recModalFor);

  const playerName = role === 'A' ? data.settings.nameA : role === 'B' ? data.settings.nameB : '観客';

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800">
      <Header />
      <main className="max-w-6xl mx-auto px-4 py-5 space-y-5">
        <StatusCard />
        <StartEndControls />
        <DebugBar />

        <div className="grid lg:grid-cols-[1fr_360px] gap-5">
          <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden" style={{ height: 600 }}>
            <Calendar
              now={now}
              reservations={data.reservations}
              records={data.records}
              onSlotClick={(ms) => { if (!isViewer) setResvModalFor(ms); }}
              onRecordClick={(rec) => setRecModalFor(rec.id)}
            />
          </div>
          <div className="space-y-4">
            <SyncMeter records={data.records} nameA={data.settings.nameA} nameB={data.settings.nameB} />
            <Charts records={data.records} nameA={data.settings.nameA} nameB={data.settings.nameB} now={now} />
            <WeekReviewCard />
          </div>
        </div>
      </main>

      {resvModalFor !== null && <ReservationModal initialStartMs={resvModalFor} onClose={() => setResvModalFor(null)} />}
      {editingRecord && <RecordModal record={editingRecord} onClose={() => setRecModalFor(null)} />}
      {showCelebration && (
        <Celebration
          record={showCelebration}
          playerName={playerName}
          soundOn={data.settings.soundOn}
          onClose={() => {
            const endedId = showCelebration.id;
            dismissCelebration();
            if (!isViewer) setRecModalFor(endedId);
          }}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <MainLayout />
    </AppProvider>
  );
}
