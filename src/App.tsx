import { useState, useEffect, useCallback, useMemo } from 'react';
import confetti from 'canvas-confetti';
import {
  Sparkles,
  Volume2,
  VolumeX,
  RotateCcw,
  CheckCircle,
  HelpCircle,
  Cpu,
  Layers,
  ChevronRight,
  ChevronLeft,
  Eye,
  EyeOff,
  AlertTriangle,
  Play,
  Shuffle
} from 'lucide-react';

import { SurfaceCodeLattice } from './core/surfaceCode';
import type { GameLevel, GameResult } from './core/types';
import { MAIN_LEVELS, generateRandomLevel } from './core/stages';
import { sound } from './audio/synth';
import { QuantumCanvas } from './components/QuantumCanvas';

export default function App() {
  const [currentLevelIndex, setCurrentLevelIndex] = useState<number>(0);
  const [customLevel, setCustomLevel] = useState<GameLevel | null>(null);
  const [isEndless, setIsEndless] = useState<boolean>(false);
  const [endlessDistance, setEndlessDistance] = useState<number>(5);
  const [endlessErrors, setEndlessErrors] = useState<number>(3);

  const activeLevel: GameLevel = useMemo(() => {
    if (customLevel) return customLevel;
    return MAIN_LEVELS[currentLevelIndex] || MAIN_LEVELS[0];
  }, [customLevel, currentLevelIndex]);

  // Lattice instance
  const [lattice, setLattice] = useState<SurfaceCodeLattice>(() => new SurfaceCodeLattice(3));
  const [correctionMode, setCorrectionMode] = useState<'X' | 'Z'>('X');
  const [gameResult, setGameResult] = useState<GameResult | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [showDebugErrors, setShowDebugErrors] = useState<boolean>(false);
  const [showTheoryModal, setShowTheoryModal] = useState<boolean>(false);
  const [highlightLogicalLoop, setHighlightLogicalLoop] = useState<boolean>(false);
  const [activeDefectCount, setActiveDefectCount] = useState<number>(0);

  // Initialize level
  const loadLevel = useCallback((level: GameLevel) => {
    const newLattice = new SurfaceCodeLattice(level.distance);

    // Apply defective qubits
    if (level.defectiveQubits) {
      level.defectiveQubits.forEach(d => {
        const q = newLattice.dataQubits.get(newLattice.getQubitId(d.row, d.col));
        if (q) q.isDefective = true;
      });
    }

    // Inject initial errors
    if (level.initialErrors) {
      level.initialErrors.forEach(err => {
        newLattice.injectError(err.row, err.col, err.type);
      });
    } else if (level.randomErrorCount) {
      const generated = generateRandomLevel(level.distance, level.randomErrorCount, level.errorTypeAllowed);
      generated.initialErrors?.forEach(err => {
        newLattice.injectError(err.row, err.col, err.type);
      });
    }

    setLattice(newLattice);
    setGameResult(null);
    setHighlightLogicalLoop(false);

    // Set default mode
    if (level.errorTypeAllowed === 'Z') {
      setCorrectionMode('Z');
    } else {
      setCorrectionMode('X');
    }

    // Count defects
    let defects = 0;
    newLattice.stabilizers.forEach(s => {
      if (s.isDefect) defects++;
    });
    setActiveDefectCount(defects);
  }, []);

  // Load level on index or customLevel change
  useEffect(() => {
    loadLevel(activeLevel);
  }, [activeLevel, loadLevel]);

  // Global mobile audio unlock on every touch/interaction & sleep wake
  useEffect(() => {
    const ensureAudio = () => {
      sound.ensureRunning();
    };

    window.addEventListener('touchstart', ensureAudio, { passive: true });
    window.addEventListener('pointerdown', ensureAudio, { passive: true });
    document.addEventListener('visibilitychange', ensureAudio);

    return () => {
      window.removeEventListener('touchstart', ensureAudio);
      window.removeEventListener('pointerdown', ensureAudio);
      document.removeEventListener('visibilitychange', ensureAudio);
    };
  }, []);

  // Handle keyboard shortcut for mode toggle
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'x' || e.key === 'X') {
        setCorrectionMode('X');
        sound.playToggle();
      } else if (e.key === 'z' || e.key === 'Z') {
        setCorrectionMode('Z');
        sound.playToggle();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Check victory / evaluate state (Called on manual button click or automatic victory)
  const handleCheck = useCallback((isManualClick: boolean = true) => {
    const result = lattice.evaluateResult();

    if (result.isCleared) {
      setGameResult(result);
      sound.playVictory();
      setHighlightLogicalLoop(false);
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#38bdf8', '#34d399', '#f43f5e', '#a855f7'],
      });
    } else if (isManualClick) {
      // Show logical error / failure feedback only when player explicitly presses "判定"
      setGameResult(result);
      sound.playLogicalError();
      if (result.syndromesCleared && result.hasLogicalError) {
        setHighlightLogicalLoop(true);
      }
    }
  }, [lattice]);

  // Triggered whenever player interacts with canvas
  const handleCorrectionApplied = useCallback(() => {
    let defects = 0;
    lattice.stabilizers.forEach(s => {
      if (s.isDefect) defects++;
    });
    setActiveDefectCount(defects);

    // Clear previous manual check messages while actively editing
    setGameResult(null);
    setHighlightLogicalLoop(false);

    // Auto-check ONLY for clear success (silent if not yet successful)
    if (defects === 0) {
      const result = lattice.evaluateResult();
      if (result.isCleared) {
        handleCheck(false); // Success celebration
      }
    }
  }, [lattice, handleCheck]);

  // Reset current stage
  const handleReset = () => {
    lattice.clearCorrections();
    handleCorrectionApplied();
    sound.playToggle();
  };

  // Next level
  const handleNextLevel = () => {
    if (isEndless) {
      const nextRand = generateRandomLevel(endlessDistance, endlessErrors, 'BOTH');
      setCustomLevel(nextRand);
    } else if (currentLevelIndex < MAIN_LEVELS.length - 1) {
      setCustomLevel(null);
      setCurrentLevelIndex(prev => prev + 1);
    }
  };

  // Prev level
  const handlePrevLevel = () => {
    if (currentLevelIndex > 0 && !isEndless) {
      setCustomLevel(null);
      setCurrentLevelIndex(prev => prev - 1);
    }
  };

  // Toggle Sound
  const toggleMute = () => {
    sound.isMuted = !isMuted;
    setIsMuted(!isMuted);
  };

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-200 flex flex-col justify-between selection:bg-cyan-500 selection:text-white">
      {/* 1. Header Bar */}
      <header className="border-b border-slate-800/80 bg-slate-950/60 backdrop-blur px-6 py-3.5 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-emerald-400 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <Cpu className="w-5 h-5 text-slate-950" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-wide flex items-center gap-2">
              <span>Surface Code : Decode</span>
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-800">
                Quantum QEC
              </span>
            </h1>
            <p className="text-xs text-slate-400">量子エラー訂正 パズルシミュレータ</p>
          </div>
        </div>

        {/* Global Action Controls */}
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowTheoryModal(true)}
            className="p-2 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-cyan-400 transition"
            title="量子エラー訂正の解説"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
          <button
            onClick={toggleMute}
            className="p-2 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-cyan-400 transition"
            title={isMuted ? "音声をON" : "ミュート"}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setShowDebugErrors(!showDebugErrors)}
            className={`p-2 rounded-lg border transition ${
              showDebugErrors
                ? 'bg-purple-950/60 border-purple-700 text-purple-300'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
            title="エラーの透視 (デバッグ/学習用)"
          >
            {showDebugErrors ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* 2. Main Content Grid */}
      <main className="max-w-6xl w-full mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left / Center: Interactive Canvas & Active Status */}
        <div className="lg:col-span-7 flex flex-col items-center space-y-4">
          {/* Active Syndrome HUD */}
          <div className="w-full flex items-center justify-between px-2 text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="text-slate-400">コード距離:</span>
              <span className="text-cyan-400 font-bold">d = {activeLevel.distance}</span>
              <span className="text-slate-600">|</span>
              <span className="text-slate-400">量子ビット数:</span>
              <span className="text-slate-200">{activeLevel.distance * activeLevel.distance}</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-slate-400">励起シンドローム:</span>
              <span className={`font-bold px-2 py-0.5 rounded ${activeDefectCount > 0 ? 'bg-rose-950/80 text-rose-400 border border-rose-800' : 'bg-emerald-950/80 text-emerald-400 border border-emerald-800'}`}>
                {activeDefectCount} 個
              </span>
            </div>
          </div>

          {/* Canvas Engine */}
          <QuantumCanvas
            lattice={lattice}
            correctionMode={correctionMode}
            showDebugErrors={showDebugErrors}
            onCorrectionApplied={handleCorrectionApplied}
            highlightLogicalLoop={highlightLogicalLoop}
          />

          {/* Mode Switcher & In-game Tools */}
          <div className="w-full max-w-[560px] flex items-center justify-between gap-3 pt-2">
            {/* X / Z Toggle */}
            <div className="flex items-center bg-slate-900/90 p-1 rounded-xl border border-slate-800">
              <button
                onClick={() => {
                  setCorrectionMode('X');
                  sound.playToggle();
                }}
                className={`px-4 py-2 rounded-lg text-xs font-bold font-mono transition flex items-center gap-1.5 ${
                  correctionMode === 'X'
                    ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <span>X 訂正</span>
                <span className="text-[10px] opacity-70">(Key: X)</span>
              </button>
              <button
                onClick={() => {
                  setCorrectionMode('Z');
                  sound.playToggle();
                }}
                className={`px-4 py-2 rounded-lg text-xs font-bold font-mono transition flex items-center gap-1.5 ${
                  correctionMode === 'Z'
                    ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <span>Z 訂正</span>
                <span className="text-[10px] opacity-70">(Key: Z)</span>
              </button>
            </div>

            {/* Reset / Check Actions */}
            <div className="flex items-center gap-2">
              <button
                onClick={handleReset}
                className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-200 text-xs font-medium transition flex items-center gap-1.5"
                title="訂正を全リセット"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>リセット</span>
              </button>
              <button
                onClick={() => handleCheck(true)}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-400 hover:from-cyan-400 hover:to-emerald-300 text-slate-950 text-xs font-bold transition flex items-center gap-1.5 shadow-lg shadow-cyan-500/20"
              >
                <CheckCircle className="w-4 h-4" />
                <span>判定</span>
              </button>
            </div>
          </div>

          {/* Feedback & Result Banner */}
          {gameResult && (
            <div
              className={`w-full max-w-[560px] p-4 rounded-2xl border transition-all animate-in fade-in slide-in-from-bottom-2 ${
                gameResult.isCleared
                  ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-300'
                  : gameResult.syndromesCleared && gameResult.hasLogicalError
                  ? 'bg-rose-950/50 border-rose-500/50 text-rose-300'
                  : 'bg-slate-900/60 border-slate-800 text-slate-300'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 font-bold text-sm">
                    {gameResult.isCleared ? (
                      <Sparkles className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-rose-400" />
                    )}
                    <span>{gameResult.isCleared ? 'STAGE CLEAR!' : 'DECODING FAILED'}</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{gameResult.message}</p>
                </div>

                {gameResult.isCleared && (
                  <button
                    onClick={handleNextLevel}
                    className="ml-4 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition flex items-center gap-1 shrink-0 shadow-md shadow-emerald-500/20"
                  >
                    <span>次へ進む</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Stage Info, Selector & Custom Controls */}
        <div className="lg:col-span-5 space-y-6">
          {/* Stage Info Card */}
          <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800/80 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono text-cyan-400 uppercase tracking-wider font-semibold">
                {isEndless ? 'Endless Mode' : `Stage ${currentLevelIndex + 1} / ${MAIN_LEVELS.length}`}
              </span>
              <div className="flex items-center space-x-1">
                <button
                  disabled={currentLevelIndex === 0 || isEndless}
                  onClick={handlePrevLevel}
                  className="p-1 rounded bg-slate-800/80 hover:bg-slate-700 text-slate-300 disabled:opacity-30 disabled:cursor-not-allowed transition"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  disabled={currentLevelIndex === MAIN_LEVELS.length - 1 && !isEndless}
                  onClick={handleNextLevel}
                  className="p-1 rounded bg-slate-800/80 hover:bg-slate-700 text-slate-300 disabled:opacity-30 disabled:cursor-not-allowed transition"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div>
              <h2 className="text-lg font-bold text-white mb-2">{activeLevel.title}</h2>
              <p className="text-xs text-slate-400 leading-relaxed">{activeLevel.description}</p>
            </div>

            {activeLevel.hint && (
              <div className="p-3 rounded-xl bg-cyan-950/30 border border-cyan-900/50 text-xs text-cyan-300 flex items-start gap-2">
                <span className="text-cyan-400 font-bold shrink-0">💡 ヒント:</span>
                <span className="leading-relaxed">{activeLevel.hint}</span>
              </div>
            )}
          </div>

          {/* Level Selector Tabs */}
          <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800/80 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-cyan-400" />
                ステージ一覧
              </span>
              <button
                onClick={() => {
                  setIsEndless(!isEndless);
                  if (!isEndless) {
                    const rand = generateRandomLevel(endlessDistance, endlessErrors, 'BOTH');
                    setCustomLevel(rand);
                  } else {
                    setCustomLevel(null);
                  }
                }}
                className={`text-xs px-2.5 py-1 rounded-lg border font-mono transition flex items-center gap-1 ${
                  isEndless
                    ? 'bg-purple-950/70 border-purple-700 text-purple-300'
                    : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Shuffle className="w-3 h-3" />
                <span>無限生成モード</span>
              </button>
            </div>

            {!isEndless ? (
              <div className="grid grid-cols-4 gap-2">
                {MAIN_LEVELS.map((lvl, idx) => {
                  const isCurrent = currentLevelIndex === idx && !customLevel;
                  return (
                    <button
                      key={lvl.id}
                      onClick={() => {
                        setIsEndless(false);
                        setCustomLevel(null);
                        setCurrentLevelIndex(idx);
                      }}
                      className={`py-2.5 px-3 rounded-xl border text-left transition flex flex-col justify-between ${
                        isCurrent
                          ? 'bg-cyan-500/10 border-cyan-500 text-cyan-300 shadow-md shadow-cyan-500/10'
                          : 'bg-slate-950/40 border-slate-800/80 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                      }`}
                    >
                      <span className="text-[10px] font-mono opacity-60">Lv.{idx + 1}</span>
                      <span className="text-xs font-bold truncate">d={lvl.distance}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              /* Endless Mode Configuration */
              <div className="space-y-3 pt-1">
                <div>
                  <div className="flex justify-between text-xs font-mono mb-1">
                    <span className="text-slate-400">コード距離 (d):</span>
                    <span className="text-cyan-400 font-bold">{endlessDistance}</span>
                  </div>
                  <div className="flex gap-2">
                    {[3, 5, 7].map(dVal => (
                      <button
                        key={dVal}
                        onClick={() => {
                          setEndlessDistance(dVal);
                          const rand = generateRandomLevel(dVal, endlessErrors, 'BOTH');
                          setCustomLevel(rand);
                        }}
                        className={`flex-1 py-1.5 rounded-lg border text-xs font-mono transition ${
                          endlessDistance === dVal
                            ? 'bg-cyan-500 text-slate-950 font-bold border-cyan-400'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        d = {dVal}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-mono mb-1">
                    <span className="text-slate-400">エラー発生数:</span>
                    <span className="text-cyan-400 font-bold">{endlessErrors} 個</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max={Math.floor((endlessDistance * endlessDistance) / 3)}
                    value={endlessErrors}
                    onChange={(e) => {
                      const val = parseInt(e.target.value);
                      setEndlessErrors(val);
                      const rand = generateRandomLevel(endlessDistance, val, 'BOTH');
                      setCustomLevel(rand);
                    }}
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                </div>

                <button
                  onClick={() => {
                    const rand = generateRandomLevel(endlessDistance, endlessErrors, 'BOTH');
                    setCustomLevel(rand);
                  }}
                  className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold transition flex items-center justify-center gap-2"
                >
                  <Play className="w-3.5 h-3.5 text-cyan-400" />
                  <span>新しい問題を生成</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* 3. Theory & Mechanics Modal */}
      {showTheoryModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 space-y-5 shadow-2xl text-slate-300">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Cpu className="w-5 h-5 text-cyan-400" />
                Surface Code（表面符号）のエラー訂正メカニズム
              </h3>
              <button
                onClick={() => setShowTheoryModal(false)}
                className="text-slate-400 hover:text-white font-mono text-sm"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs leading-relaxed max-h-[60vh] overflow-y-auto pr-2">
              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
                <span className="font-bold text-cyan-400">1. シンドローム（エニオン欠陥）の発生</span>
                <p>
                  量子コンピュータでは直接量子ビットを覗き見ると重ね合わせが壊れます。そのため、隣接する4つ（または2つ）のデータ量子ビットのパリティを測る「スタビライザー（面）」を測定します。エラーが起きると、その端点のスタビライザーが励起（赤く発光）します。
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
                <span className="font-bold text-emerald-400">2. 対消滅と訂正</span>
                <p>
                  光るシンドローム同士を「訂正パッチ」で結ぶと、エラーと訂正が合わさって閉じた輪（自明ループ）になり、シンドロームが消滅して量子状態が元通りに保護されます。
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
                <span className="font-bold text-rose-400">3. 論理エラー（なぜ失敗するのか？）</span>
                <p>
                  シンドロームを消せても、対向する境界（左と右、または上と下）を貫通するように繋いでしまうと、論理ビットが反転（論理エラー $X_L / Z_L$）して情報が破壊されてしまいます。できるだけ「最短のペア」を結ぶのが鉄則です！
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setShowTheoryModal(false)}
                className="px-5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold transition"
              >
                了解して戻る
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Footer */}
      <footer className="border-t border-slate-900 px-6 py-3 text-center text-[11px] text-slate-500 font-mono">
        Surface Code Quantum Error Correction Simulator • Stabilizer Formalism (Gottesman-Knill)
      </footer>
    </div>
  );
}
