import type { GameLevel } from './types';

export const TUTORIAL_LEVELS: GameLevel[] = [
  {
    id: 'tut-1',
    title: '1. 光る赤い玉を消してみよう！',
    description: 'ノイズのせいで、2つの赤い玉（エラーのアラーム）が光ってしまいました！ 2つの玉の「真ん中にある丸い量子ボタン」をタップして、玉同士を繋いで消してあげよう。',
    hint: '赤い玉と赤い玉の間にあるボタンをタップしてみてね！',
    distance: 3,
    errorTypeAllowed: 'X',
    initialErrors: [
      { row: 1, col: 1, type: 'X' },
    ],
  },
  {
    id: 'tut-2',
    title: '2. 壁（端っこ）に逃がして消す！',
    description: '赤い玉が1つだけ端っこに現れました。相棒がいない玉は、一番近い「外側の壁（端）」に繋ぐと、壁に吸い込まれて綺麗に消えます！',
    hint: '相棒がいない赤い玉は、から一番近い外枠の壁に向かってボタンを押してみよう。',
    distance: 3,
    errorTypeAllowed: 'X',
    initialErrors: [
      { row: 0, col: 1, type: 'X' },
    ],
  },
  {
    id: 'tut-3',
    title: '3. 一番近い仲間とペアを作ろう',
    description: '赤い玉がたくさん出てきました！ 遠くの玉や反対側の壁まで長い線を引いてしまうと、大事な計算データが壊れて失敗してしまいます。【一番近い玉同士】や【一番近い壁】に繋ぐのが大成功のコツです。',
    hint: '遠くの玉ではなく、すぐ近くにある玉同士をペアにして消そう！',
    distance: 3,
    errorTypeAllowed: 'X',
    initialErrors: [
      { row: 0, col: 0, type: 'X' },
      { row: 2, col: 2, type: 'X' },
    ],
  },
  {
    id: 'tut-4',
    title: '4. モード切替（青い玉の登場）',
    description: '今度は青い四角のエリアに玉が現れました！ 量子コンピュータには2種類のエラー（ビットの反転と波のズレ）があります。画面下のボタンで【Z訂正】に切り替えて、左右の壁や青い仲間と繋いで消そう！',
    hint: '「Z訂正」ボタンを押してから、青い玉の近くの丸をタップしよう。',
    distance: 3,
    errorTypeAllowed: 'Z',
    initialErrors: [
      { row: 1, col: 0, type: 'Z' },
    ],
  },
];

export const MAIN_LEVELS: GameLevel[] = [
  ...TUTORIAL_LEVELS,
  {
    id: 'level-5',
    title: '5. 本番開始！ 5×5の広大なチップ',
    description: 'ここからが本番の量子プロセッサ！ 25個の量子ビットが並ぶチップの上で、発生したエラーを最小の手数で見つけ出し、すべて消滅させて計算を守ろう！',
    hint: '全体を見渡して、どの玉同士が一番近いかじっくり観察してみてね。',
    distance: 5,
    errorTypeAllowed: 'X',
    initialErrors: [
      { row: 1, col: 2, type: 'X' },
      { row: 3, col: 1, type: 'X' },
      { row: 4, col: 3, type: 'X' },
    ],
  },
  {
    id: 'level-6',
    title: '6. XとZのダブル・エラーストーム',
    description: '2種類のエラーが同時に発生！【X訂正】（緑の面・上下の壁）と【Z訂正】（青の面・左右の壁）を賢く切り替えながら、両方のトラブルを解決しよう！',
    hint: '緑の面にある玉はXモード、青の面にある玉はZモードで直せます。',
    distance: 5,
    errorTypeAllowed: 'BOTH',
    initialErrors: [
      { row: 1, col: 1, type: 'X' },
      { row: 2, col: 3, type: 'X' },
      { row: 3, col: 1, type: 'Z' },
      { row: 0, col: 3, type: 'Z' },
    ],
  },
  {
    id: 'level-7',
    title: '7. 故障したブラックホールを迂回せよ',
    description: 'チップの中央にある量子ビットが故障（×印）して使えなくなっています！ 故障した場所を通らずに、周りのルートを工夫して玉同士を結ぼう！',
    hint: '×印のボタンは押せません。遠回りして別の道を探そう！',
    distance: 5,
    errorTypeAllowed: 'X',
    initialErrors: [
      { row: 1, col: 2, type: 'X' },
      { row: 3, col: 2, type: 'X' },
    ],
    defectiveQubits: [
      { row: 2, col: 2 },
    ],
  },
  {
    id: 'level-8',
    title: '8. 究極の挑戦：7×7 メガチップ (d=7)',
    description: '49個の量子ビットが連なる超巨大プロセッサ！ 複雑に絡み合った複数のエラーを完璧に解き明かし、未来の量子計算を完成させよう！',
    hint: '反対側の壁まで貫通する線を作らないよう、最短のペアを見極めよう！',
    distance: 7,
    errorTypeAllowed: 'BOTH',
    randomErrorCount: 6,
  },
];

// Procedural generator for endless mode
export function generateRandomLevel(distance: number = 5, errorCount: number = 3, type: 'X' | 'Z' | 'BOTH' = 'BOTH'): GameLevel {
  const errors: { row: number; col: number; type: 'X' | 'Z' | 'Y' }[] = [];
  const chosen = new Set<string>();

  for (let i = 0; i < errorCount; i++) {
    let r: number, c: number, key: string;
    let attempts = 0;
    do {
      r = Math.floor(Math.random() * distance);
      c = Math.floor(Math.random() * distance);
      key = `${r}_${c}`;
      attempts++;
    } while (chosen.has(key) && attempts < 50);

    chosen.add(key);

    let errType: 'X' | 'Z' = 'X';
    if (type === 'BOTH') {
      errType = Math.random() > 0.5 ? 'X' : 'Z';
    } else {
      errType = type;
    }

    errors.push({ row: r, col: c, type: errType });
  }

  return {
    id: `custom-${Date.now()}`,
    title: `無限チャレンジ (サイズ: ${distance}×${distance}, エラー: ${errorCount}個)`,
    description: `AIがランダムに生成したオリジナル問題です。最短ルートを見つけてクリアを目指そう！`,
    distance,
    errorTypeAllowed: type,
    initialErrors: errors,
  };
}
