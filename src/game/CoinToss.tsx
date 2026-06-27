import React, { useState } from 'react';
import { useMatchStore } from './store';
import { HelpCircle, ChevronRight, Coins } from 'lucide-react';

export default function CoinToss() {
  const chooseToss = useMatchStore((state) => state.chooseToss);
  const tossChoice = useMatchStore((state) => state.tossChoice);
  const tossResult = useMatchStore((state) => state.tossResult);
  const tossWinner = useMatchStore((state) => state.tossWinner);
  const setPhase = useMatchStore((state) => state.setPhase);

  const [isFlipping, setIsFlipping] = useState(false);
  const [rotation, setRotation] = useState(0);

  const handlePick = (choice: 'heads' | 'tails') => {
    setIsFlipping(true);
    
    // Spin animation angles
    const spins = 5 + Math.floor(Math.random() * 5);
    const finalRot = spins * 360 + (Math.random() > 0.5 ? 0 : 180);
    setRotation(finalRot);

    setTimeout(() => {
      chooseToss(choice);
      setIsFlipping(false);
    }, 1800);
  };

  const startPlaying = () => {
    setPhase('serve');
  };

  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-between p-6 bg-[#fcfbf8]/95 select-none font-sans" id="coin-toss-overlay">
      
      {/* Title */}
      <div className="text-center mt-12">
        <h2 className="text-2xl font-black uppercase text-[#2d2a25] tracking-wide">
          The Kickoff Toss
        </h2>
        <p className="text-sm text-[#7c7662] mt-1">
          Pick heads or tails to decide who serves first.
        </p>
      </div>

      {/* The Coin Flip Animation Area */}
      <div className="flex flex-col items-center justify-center my-auto">
        <div
          className="relative w-32 h-32 rounded-full flex items-center justify-center bg-gradient-to-br from-amber-400 to-yellow-600 shadow-2xl transition-all duration-[1800ms] preserve-3d"
          style={{
            transform: `rotateY(${rotation}deg)`,
            transformStyle: 'preserve-3d',
          }}
          id="coin-object"
        >
          {/* Heads side */}
          <div className="absolute inset-1 rounded-full border-4 border-dashed border-amber-200 flex flex-col items-center justify-center bg-[#f59e0b] backface-hidden">
            <Coins className="w-12 h-12 text-[#fef3c7]" />
            <span className="text-xs font-black text-[#fef3c7] uppercase mt-1">Heads</span>
          </div>

          {/* Tails side (mirrored back face) */}
          <div
            className="absolute inset-1 rounded-full border-4 border-dashed border-amber-200 flex flex-col items-center justify-center bg-[#d97706] backface-hidden"
            style={{ transform: 'rotateY(180deg)' }}
          >
            <HelpCircle className="w-12 h-12 text-[#fef3c7]" />
            <span className="text-xs font-black text-[#fef3c7] uppercase mt-1">Tails</span>
          </div>
        </div>

        {/* Toss Result Callouts */}
        {tossResult && !isFlipping && (
          <div className="mt-8 text-center animate-fade-in">
            <div className="text-sm font-semibold uppercase tracking-wider text-[#7c7662]">
              Landed on
            </div>
            <div className="text-3xl font-black text-[#f05d5e] uppercase mt-1">
              {tossResult}
            </div>
            <div className="mt-3 px-4 py-1.5 bg-[#f1efe9] rounded-full text-sm font-medium text-[#4a473d]">
              {tossWinner === 'player' ? '🎉 You won the toss!' : '🤖 AI won the toss!'}
            </div>
          </div>
        )}
      </div>

      {/* Selection / Action Button Container */}
      <div className="w-full max-w-xs mb-12">
        {!tossChoice && !isFlipping ? (
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => handlePick('heads')}
              className="py-4 bg-[#fcfbf8] hover:bg-[#e5e2d5] text-[#2d2a25] font-black uppercase rounded-xl border-2 border-[#e5e2d5] shadow-sm transition-all transform active:scale-95 text-sm"
              id="btn-pick-heads"
            >
              Heads
            </button>
            <button
              onClick={() => handlePick('tails')}
              className="py-4 bg-[#fcfbf8] hover:bg-[#e5e2d5] text-[#2d2a25] font-black uppercase rounded-xl border-2 border-[#e5e2d5] shadow-sm transition-all transform active:scale-95 text-sm"
              id="btn-pick-tails"
            >
              Tails
            </button>
          </div>
        ) : (
          <button
            disabled={isFlipping}
            onClick={startPlaying}
            className={`flex items-center justify-center gap-2 w-full py-4 bg-[#f05d5e] hover:bg-[#e04f50] text-white font-bold rounded-xl shadow-lg transition-all transform active:scale-95 text-sm uppercase tracking-wider ${
              isFlipping ? 'opacity-50 cursor-not-allowed' : ''
            }`}
            id="btn-proceed-match"
          >
            {tossWinner === 'player' ? 'Prepare Your Serve' : 'Prepare for AI Serve'}
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
