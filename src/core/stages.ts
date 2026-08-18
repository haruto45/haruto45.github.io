import type { GameLevel } from './types';

export const TUTORIAL_LEVELS: GameLevel[] = [
  {
    id: 'tut-1',
    title: '1. シンドロームとエニオン対消滅',
    description: 'データ量子ビットにXエラー（ビット反転）が発生し、2つのZスタビライザー（緑の面）が励起（赤く発光）しました。光る点同士の間にあるデータ量子ビットをタップ（またはなぞって）訂正してください。',
    hint: '2つのシンドロームの間にあるデータ量子ビットに「X訂正」を入れましょう。',
    distance: 3,
    errorTypeAllowed: 'X',
    initialErrors: [
      { row: 1, col: 1, type: 'X' },
    ],
  },
  {
    id: 'tut-2',
    title: '2. 境界（Boundary）への解消',
    description: '境界（端）のデータ量子ビットにエラーが起きると、シンドロームは1つだけ現れます。エラーは境界（上下の緑の壁）に吸収させて消すことができます。',
    hint: '光っているシンドロームから、最も近い上下の境界にあるデータ量子ビットを訂正しましょう。',
    distance: 3,
    errorTypeAllowed: 'X',
    initialErrors: [
      { row: 0, col: 1, type: 'X' },
    ],
  },
  {
    id: 'tut-3',
    title: '3. ペアの選択（最短距離の原則）',
    description: '複数のエラーが発生しました。どのシンドローム同士を繋ぐか（または境界に逃がすか）で勝敗が分かれます。最短距離（最小重み）で繋ぐのが成功の鍵です。',
    hint: '互いに近いシンドローム同士をペアにして消しましょう。',
    distance: 3,
    errorTypeAllowed: 'X',
    initialErrors: [
      { row: 0, col: 0, type: 'X' },
      { row: 2, col: 2, type: 'X' },
    ],
  },
  {
    id: 'tut-4',
    title: '4. Zエラー（位相反転）の検知',
    description: '今度はZエラー（位相反転）です。Zエラーは青いXスタビライザーによって検知され、左右の境界に逃がすことができます。',
    hint: '訂正モードを「Z」に切り替えて、シンドロームを解消しましょう。',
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
    title: '5. コード距離 d=5 への拡大',
    description: '量子ビット数が増加（d=5, 25量子ビット）。エラーの連鎖を正しく識別して、最小手数で訂正を適用してください。',
    hint: '遠くのペアよりも近くの境界や隣接ペアを優先しましょう。',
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
    title: '6. 複合エラー (X & Z 同時発生)',
    description: 'XエラーとZエラーが同時に発生しました！ X訂正モードとZ訂正モードを切り替えながら、両方のシンドロームをクリアしてください。',
    hint: 'Xエラーは緑スタビライザー（上下境界）、Zエラーは青スタビライザー（左右境界）に対応します。',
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
    title: '7. 欠損量子ビット（Defect Gimmick）',
    description: 'ハードウェア障害により、中央のデータ量子ビットが使用不能（ブラックホール）になっています！ 欠損ビットを迂回してシンドロームを繋いでください。',
    hint: '使えないビットを避けて、別の経路でペアを結びましょう。',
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
    title: '8. 難関：大規模エラーストーム (d=7)',
    description: 'd=7（49量子ビット）の広大なプロセッサ上で多重エラーが発生。論理エラーを回避してすべてのエニオンを消滅させよ！',
    hint: '全体のトポロジーを見渡して、対向する境界を結んでしまわないよう注意。',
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
    title: `カスタム/エンドレス (d=${distance}, エラー${errorCount}個)`,
    description: `ランダム生成されたエラー構成です。論理状態を保護して全シンドロームを解消してください。`,
    distance,
    errorTypeAllowed: type,
    initialErrors: errors,
  };
}
