import React from 'react';
import { useMatchStore } from './store';
import { Trophy, RotateCcw, Home, Star, ArrowRight } from 'lucide-react';

export default function MatchOver() {
  const score = useMatchStore((state) => state.score);
  const resetMatch = useMatchStore((state) => state.resetMatch);
  const startMatch = useMatchStore((state) => state.startMatch);
  const bestScore = useMatchStore((state) => state.bestScore);
  const matchesWon = useMatchStore((state) => state.matchesWon);

  const isPlayerWinner = score.player >= 11;
  const scoreDiff = score.player - score.ai;
  const isNewBest = isPlayerWinner && scoreDiff >= bestScore;

  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-between p-6 bg-[#fcfbf8]/98 select-none font-sans" id="match-over-overlay">
      
      {/* Upper Winner Trophy */}
      <div className="flex flex-col items-center mt-12 text-center">
        {isPlayerWinner ? (
          <div className="flex flex-col items-center animate-bounce">
            <div className="relative p-4 bg-amber-100 rounded-full border-2 border-amber-400 mb-3">
              <Trophy className="w-12 h-12 text-amber-500 fill-current" />
              <Star className="absolute top-1 right-1 w-6 h-6 text-yellow-400 fill-current animate-pulse" />
            </div>
            <h1 className="text-3xl md:text-4xl font-black text-amber-500 uppercase tracking-tight">
              Victory is Yours!
            </h1>
            <p className="text-xs text-[#7c7662] mt-1 max-w-xs font-semibold">
              You completely dominated the AI on the paper court!
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <div className="p-4 bg-red-100 rounded-full border-2 border-red-400 mb-3">
              <Trophy className="w-12 h-12 text-red-400" />
            </div>
            <h1 className="text-3xl md:text-4xl font-black text-red-500 uppercase tracking-tight">
              Defeat!
            </h1>
            <p className="text-xs text-[#7c7662] mt-1 max-w-xs font-semibold">
              The AI took the match. Practice your smash spikes and try again!
            </p>
          </div>
        )}
      </div>

      {/* Main Score Board */}
      <div className="flex flex-col items-center w-full max-w-sm p-6 bg-[#f1efe9]/50 border border-[#e5e2d5] rounded-2xl shadow-sm my-auto">
        <span className="text-xs uppercase tracking-wider text-[#7c7662] font-extrabold mb-3">
          Final Scoreboard
        </span>

        <div className="flex justify-between items-center w-full px-6">
          <div className="flex flex-col items-center">
            <span className="text-sm font-black text-[#4a473d]">YOU</span>
            <span className={`text-4xl font-black ${isPlayerWinner ? 'text-amber-500' : 'text-[#2d2a25]'}`}>
              {score.player}
            </span>
          </div>

          <span className="text-xl font-bold text-[#b4ae96] px-4 self-center">-</span>

          <div className="flex flex-col items-center">
            <span className="text-sm font-black text-[#4a473d]">AI</span>
            <span className={`text-4xl font-black ${!isPlayerWinner ? 'text-red-500' : 'text-[#2d2a25]'}`}>
              {score.ai}
            </span>
          </div>
        </div>

        {/* Dynamic New Best Badge */}
        {isNewBest && (
          <div className="mt-5 px-4 py-1.5 bg-gradient-to-r from-amber-400 to-yellow-500 text-white font-black text-xs uppercase tracking-widest rounded-full shadow-md animate-pulse flex items-center gap-1.5">
            <Star className="w-4 h-4 fill-current" />
            New Best Diff: +{scoreDiff}!
          </div>
        )}
      </div>

      {/* Persistence Stats Row */}
      <div className="w-full max-w-sm grid grid-cols-2 gap-4 p-3 bg-[#f1efe9]/30 rounded-xl mb-4 border border-[#e5e2d5]">
        <div className="text-center">
          <span className="text-[10px] text-[#7c7662] uppercase font-bold block">Best Diff Score</span>
          <span className="text-base font-extrabold text-[#2d2a25]">+{bestScore}</span>
        </div>
        <div className="text-center border-l border-[#e5e2d5]">
          <span className="text-[10px] text-[#7c7662] uppercase font-bold block">Total Matches Won</span>
          <span className="text-base font-extrabold text-[#2d2a25]">{matchesWon}</span>
        </div>
      </div>

      {/* Action Navigation Buttons */}
      <div className="flex flex-col gap-3 w-full max-w-xs mb-12">
        <button
          onClick={startMatch}
          className="flex items-center justify-center gap-2 w-full py-4 bg-[#f05d5e] hover:bg-[#e04f50] text-white font-bold rounded-xl shadow-lg transition-all transform active:scale-95 text-sm uppercase tracking-wider"
          id="btn-replay-match"
        >
          <RotateCcw className="w-4 h-4" />
          Replay Match
        </button>

        <button
          onClick={resetMatch}
          className="flex items-center justify-center gap-2 w-full py-3 bg-[#f1efe9] hover:bg-[#e7e4db] text-[#4a473d] font-semibold rounded-xl transition-all text-sm uppercase tracking-wider"
          id="btn-return-menu"
        >
          <Home className="w-4 h-4" />
          Main Menu
        </button>
      </div>
    </div>
  );
}
