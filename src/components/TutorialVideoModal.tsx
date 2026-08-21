import { useState } from 'react';
import { Play, Sparkles, Cpu, CheckCircle2, ArrowRight, ShieldCheck, Zap } from 'lucide-react';

interface TutorialVideoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSkipToStage5: () => void;
}

export const TutorialVideoModal: React.FC<TutorialVideoModalProps> = ({
  isOpen,
  onClose,
  onSkipToStage5,
}) => {
  const [activeTab, setActiveTab] = useState<'howToPlay' | 'quantumStory'>('howToPlay');
  const [videoError, setVideoError] = useState<boolean>(false);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-slate-200">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/50">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-500 to-emerald-400 flex items-center justify-center shadow-md shadow-cyan-500/20">
              <Sparkles className="w-4 h-4 text-slate-950" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-1.5">
                <span>あそびかた & 量子の世界</span>
              </h2>
              <p className="text-[11px] text-slate-400">パズルのルールと、このゲームのヒミツ</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition text-sm font-mono"
            title="閉じる"
          >
            ✕
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-800 bg-slate-950/30 px-5 pt-2">
          <button
            onClick={() => setActiveTab('howToPlay')}
            className={`pb-2.5 px-4 text-xs font-bold border-b-2 transition flex items-center gap-1.5 ${
              activeTab === 'howToPlay'
                ? 'border-cyan-400 text-cyan-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Play className="w-3.5 h-3.5" />
            <span>パズルの解き方（映像）</span>
          </button>
          <button
            onClick={() => setActiveTab('quantumStory')}
            className={`pb-2.5 px-4 text-xs font-bold border-b-2 transition flex items-center gap-1.5 ${
              activeTab === 'quantumStory'
                ? 'border-cyan-400 text-cyan-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Cpu className="w-3.5 h-3.5 text-emerald-400" />
            <span>実はコレ、何をしているの？</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {activeTab === 'howToPlay' ? (
            <div className="space-y-4">
              {/* Video Player or Interactive Visualizer Fallback */}
              <div className="relative w-full aspect-video rounded-xl bg-slate-950 border border-slate-800 overflow-hidden flex items-center justify-center">
                {!videoError ? (
                  <video
                    src="/tutorial_demo.mp4"
                    autoPlay
                    loop
                    muted
                    playsInline
                    onError={() => setVideoError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  /* Visual Animated Demo Fallback */
                  <div className="w-full h-full p-4 flex flex-col items-center justify-center text-center space-y-3 bg-gradient-to-b from-slate-950 to-slate-900">
                    <div className="flex items-center justify-center space-x-6">
                      <div className="relative flex items-center justify-center">
                        <div className="w-10 h-10 rounded-full bg-rose-500/20 border-2 border-rose-500 animate-ping absolute"></div>
                        <div className="w-8 h-8 rounded-full bg-rose-500 flex items-center justify-center text-white text-[10px] font-bold shadow-lg shadow-rose-500/50">
                          !
                        </div>
                      </div>

                      <div className="flex flex-col items-center">
                        <div className="text-[10px] text-cyan-400 font-mono mb-1">TAP & CONNECT</div>
                        <div className="w-12 h-1 bg-gradient-to-r from-rose-500 via-cyan-400 to-rose-500 rounded-full animate-pulse"></div>
                      </div>

                      <div className="relative flex items-center justify-center">
                        <div className="w-10 h-10 rounded-full bg-rose-500/20 border-2 border-rose-500 animate-ping absolute"></div>
                        <div className="w-8 h-8 rounded-full bg-rose-500 flex items-center justify-center text-white text-[10px] font-bold shadow-lg shadow-rose-500/50">
                          !
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <p className="text-xs font-bold text-white">丸いボタンをタップして光る玉を繋ごう！</p>
                      <p className="text-[11px] text-slate-400">玉同士が結ばれると「ポンッ」と消滅してクリアになります</p>
                    </div>
                  </div>
                )}
              </div>

              {/* 3 Simple Rules */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>① 間をタップ</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    光る玉の間にある「丸い量子ボタン」をタップして光を消します。
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-400">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>② 端の玉は壁へ</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    1つだけポツンとある玉は、一番近い「外側の壁（端）」に繋いで消そう！
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-rose-400">
                    <Zap className="w-3.5 h-3.5 shrink-0" />
                    <span>③ 最短で繋ぐ</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    反対側の壁まで長く繋ぎすぎると失敗！一番近い仲間同士を結ぼう。
                  </p>
                </div>
              </div>
            </div>
          ) : (
            /* Quantum Lore & Story Tab */
            <div className="space-y-4 text-xs leading-relaxed">
              <div className="p-4 rounded-xl bg-gradient-to-br from-cyan-950/40 to-slate-900 border border-cyan-900/50 space-y-2">
                <div className="flex items-center gap-2 text-cyan-300 font-bold text-sm">
                  <Cpu className="w-4 h-4 text-cyan-400" />
                  <span>未来のスーパー量子コンピュータを守る技術</span>
                </div>
                <p className="text-slate-300">
                  何億年もかかる計算を一瞬で解く「量子コンピュータ」。
                  でも、量子ビットはとっても繊細で、わずかな熱や宇宙線のノイズですぐにエラーを起こしてしまいます。
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                <span className="font-bold text-emerald-400 text-xs">🔬 あなたがプレイしていることの正体</span>
                <p className="text-slate-300">
                  量子力学では、データを直接のぞき見ると計算が壊れてしまいます。そこで、周囲のマス（スタビライザー）を測って「エラーのアラーム（光る玉）」だけを見つけ出します。
                </p>
                <p className="text-slate-300">
                  このパズルであなたがエラーの線を引いて消しているのは、まさに**世界中の最先端研究所（GoogleやIBM、大学など）が開発している「表面符号（Surface Code）」という本物のエラー訂正プログラム**そのものなのです！
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/80 border border-rose-900/30 space-y-2">
                <span className="font-bold text-rose-400 text-xs">💡 豆知識：ゲームの中の「赤いエラー線」のヒミツ</span>
                <p className="text-slate-300">
                  パズルで失敗した時に見える「赤いエラー線」…実は、現実の量子コンピュータではこれを見ることは絶対にできません！（見るとデータが壊れるため）
                </p>
                <p className="text-slate-300">
                  この赤い線は、プレイヤーが学習しやすくするためのいわば<span className="text-rose-300 font-bold">「神の視点」</span>。見えないエラーを、見えているアラーム（光る玉）だけを頼りに推測して直す…それが量子エラー訂正の本当の難しさであり、面白さなのです。
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3.5 border-t border-slate-800 bg-slate-950/70 flex flex-wrap items-center justify-between gap-2">
          <button
            onClick={() => {
              onSkipToStage5();
              onClose();
            }}
            className="text-xs text-slate-400 hover:text-cyan-300 transition flex items-center gap-1 font-mono"
          >
            <span>チュートリアルを飛ばして本番（Lv.5〜）へ</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-400 hover:from-cyan-400 hover:to-emerald-300 text-slate-950 text-xs font-bold transition shadow-lg shadow-cyan-500/20"
          >
            パズルを遊ぶ！
          </button>
        </div>
      </div>
    </div>
  );
};
