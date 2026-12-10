import type { PlayerId, WeekReviewData } from '../types';

export interface GeneratedReview {
  title: string;
  text: string;
}

const PRAISE = ['えぐい', "ヤバい", "神がかってる", "規格外", "反則級"];
const SPICY = ['そこ、甘くない?', "まだ伸びしろだらけ", "本気はそうじゃないでしょ", "言い訳は聞かない", "来週こそ見せてよ"];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function fmtDelta(n: number, unit: string): string {
  if (n === 0) return `${unit}は横ばい`;
  return n > 0 ? `${unit}は前週比 +${n}${unit === '問' ? '問' : '分'}と好調` : `${unit}は前週比 ${n}${unit === '問' ? '問' : '分'}とちょっと苦戦`;
}

function buildBalanceComment(data: WeekReviewData): string {
  const probPerHour = data.totalMinutes > 0 ? data.totalProblems / (data.totalMinutes / 60) : 0;
  if (data.totalMinutes > 120 && data.totalProblems < 10) {
    return '時間はたっぷり確保したのに問題数が伸びていない。gdgd型の嫌疑が濃厚。タイマーを区切って集中密度を上げよう。';
  }
  if (data.totalMinutes < 60 && data.totalProblems >= 20) {
    return '短時間で大量に解く爆速型。この効率を維持しつつ学習時間をもう少し確保すれば桁が変わりそう。';
  }
  if (probPerHour >= 8) {
    return 'コツコツ型の着実さあり。時間あたりの処理量も上々、このリズムを崩さないこと。';
  }
  if (data.totalProblems === 0) return '問題数がゼロは、いくら時間を確保しても言い訳にならない。まず1問。';
  return '時間と問題数のバランスはまずまず。もう一押しで化けるとみた。';
}

/** 状況分岐型ユーモア週次総評（外部APIキー不要・即時生成） */
export function generateLocalReview(target: PlayerId, targetName: string, data: WeekReviewData, spiceLevel: number, toneInstruction: string): GeneratedReview {
  const balance = buildBalanceComment(data);
  const delta = [fmtDelta(data.problemsDelta, '問'), fmtDelta(data.minutesDelta, '時間')].join('、');
  const rival = target === 'A' ? 'B' : 'A';
  const rivalName = target === 'A' ? '相手' : 'ライバル';
  const gapComment = data.isCloseBattle
    ? '差は{{g}}問。接戦モードだ、ここで焦りは禁物だが燃えるところは燃えろ。'
    : data.gapToPartnerProblems > 0
      ? `${rivalName}に{{g}}問リードされている。追い上げモード、火をつけろ。`
      : `${rivalName}に{{g}}問リード中。安心するな、次の週は来る。`;
  const gapText = gapComment.replace('{{g}}', String(Math.abs(data.gapToPartnerProblems)));
  const spice = spiceLevel >= 4 ? ` ついでに言わせてもらうと、${pick(SPICY)}。` : (spiceLevel <= 1 ? ' えらい、本当にえらい。' : '');

  const titlePool = ['継続の鬼', '問題粉砕機', '集中のプロフェッショナル', 'コツコツ修道僧', 'スプリンター', '忍Study', 'ムーブメント・メーカー'];
  const title = pick(titlePool);

  const text = `${targetName}さんの今週: ${delta}。${balance}${gapText}${spice} ${toneInstruction ? `（指示: ${toneInstruction}）` : ''}`;

  return { title, text };
}

/** 称号ガチャ用の候補プール */
export const TITLE_POOL = [
  '最速予約ハンター', '深夜の求道者', 'きっちり切り上げマスター', '気づけば2時間チャンプ',
  '90分サバイバー', '問題消化装置', 'ピュア努力の人', 'ダブル達成の伝道師',
  '残業しない主義', '土台固めの匠', 'カウンター習得者', '風のような解答者',
];

export function pickRandomTitle(): string {
  return pick(TITLE_POOL);
}
