import React, { useEffect, useState } from 'react';
import { useMatchStore } from './store';
import { PhysicsEngine } from './physics';
import { ShieldAlert, Zap, RefreshCw, Trophy } from 'lucide-react';

interface HUDProps {
  physics: PhysicsEngine;
}

export default function HUD({ physics }: HUDProps) {
  const score = useMatchStore((state) => state.score);
  const serveTurn = useMatchStore((state) => state.serveTurn);
  const phase = useMatchStore((state) => state.phase);
  const pointReason = useMatchStore((state) => state.pointReason);
  const lastPointWinner = useMatchStore((state) => state.lastPointWinner);
  const swappedSides = useMatchStore((state) => state.swappedSides);

  const [playerCharge, setPlayerCharge] = useState(0);
  const [isDribbling, setIsDribbling] = useState(false);
  const [dribbleTimer, setDribbleTimer] = useState(2.0);
  const [isRushing, setIsRushing] = useState(false);
  const [isSmashing, setIsSmashing] = useState(false);
  const [smashPower, setSmashPower] = useState(0);
  const [isKeyboardMode, setIsKeyboardMode] = useState(false);

  // Timing bar states
  const [timingBarActive, setTimingBarActive] = useState(false);
  const [timingProgress, setTimingProgress] = useState(0);
  const [timingFeedback, setTimingFeedback] = useState<'perfect' | 'good' | 'early' | 'late' | null>(null);

  // Poll state variables from the physics class ref at 60fps
  useEffect(() => {
    let active = true;
    const poll = () => {
      if (!active) return;
      const p = physics.player;
      setPlayerCharge(p.charge);
      setIsDribbling(p.isDribbling);
      setDribbleTimer(p.dribbleTimer);
      setIsRushing(p.isRushing);
      setIsSmashing(p.isSmashing);
      setSmashPower(p.smashPower);
      setIsKeyboardMode(p.isKeyboardMode);
      setTimingBarActive(physics.timingBarActive);
      setTimingProgress(physics.timingProgress);
      setTimingFeedback(physics.timingFeedback);
      requestAnimationFrame(poll);
    };
    poll();
    return () => {
      active = false;
    };
  }, [physics]);

  return (
    <div className="absolute inset-0 z-10 pointer-events-none select-none font-sans flex flex-col justify-between p-4" id="match-hud">
      
      {/* 1. COMPACT SCOREBOARD (TOP LEFT) */}
      <div className="absolute top-4 left-4 flex flex-col gap-1.5 pointer-events-auto z-20">
        <div className="flex items-center gap-3 bg-[#fcfbf8]/95 backdrop-blur-sm border border-[#e5e2d5] p-2 px-3 rounded-xl shadow-sm max-w-xs">
          {/* Player score (Warm Coral) */}
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#f05d5e]" />
            <span className="text-[10px] font-black text-[#4a473d]">YOU</span>
            <span className="text-base font-black text-[#2d2a25]">{score.player}</span>
          </div>

          <div className="text-[10px] text-[#b4ae96] font-bold border-l border-r border-[#e5e2d5] px-2">
            VS
          </div>

          {/* AI score (Cool Teal) */}
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#14b8a6]" />
            <span className="text-[10px] font-black text-[#4a473d]">AI</span>
            <span className="text-base font-black text-[#2d2a25]">{score.ai}</span>
          </div>
        </div>

        {/* Serving status */}
        <div className="flex items-center gap-1.5">
          {serveTurn === 'player' ? (
            <span className="text-[8px] font-bold text-[#f05d5e] bg-[#f05d5e]/10 px-2 py-0.5 rounded-md uppercase tracking-wider">
              🟢 YOUR SERVE — Hold ENTER
            </span>
          ) : (
            <span className="text-[8px] font-bold text-[#14b8a6] bg-[#14b8a6]/10 px-2 py-0.5 rounded-md uppercase tracking-wider">
              ⚪ AI SERVE
            </span>
          )}
          <span className="text-[8px] font-bold text-[#7c7662] bg-[#7c7662]/10 px-2 py-0.5 rounded-md uppercase tracking-wider">
            FIRST TO 11
          </span>
        </div>

        {/* Dynamic Swapped Sides Indicator */}
        {swappedSides && (
          <div className="flex items-center gap-1 bg-amber-600 text-white text-[8px] font-black px-2 py-0.5 rounded-md shadow-sm border border-amber-500 tracking-wider uppercase animate-pulse">
            <RefreshCw className="w-2.5 h-2.5" />
            Sides Flipped!
          </div>
        )}
      </div>

      {/* 2. DYNAMIC CENTER NOTIFICATIONS (POINT SCORED) */}
      {phase === 'serve' && lastPointWinner && (
        <div className="flex flex-col items-center justify-center text-center py-4 px-6 bg-[#fcfbf8]/95 border-2 border-[#e5e2d5] shadow-xl rounded-2xl max-w-sm mx-auto my-auto pointer-events-auto transform animate-bounce">
          <Trophy className="w-8 h-8 text-amber-500 mb-1" />
          <h3 className="text-lg font-black text-[#2d2a25] uppercase tracking-wide">
            {lastPointWinner === 'player' ? '🎉 POINT FOR YOU!' : '🤖 AI SCORED!'}
          </h3>
          <p className="text-xs text-[#7c7662] mt-1.5 leading-relaxed font-medium">
            {pointReason}
          </p>
          <span className="text-[10px] font-bold text-[#f05d5e] bg-[#f05d5e]/10 px-3 py-1 rounded-full mt-4 uppercase tracking-widest">
            {serveTurn === 'player' ? 'Your Serve — Hold ENTER' : 'Prepare for AI Serve'}
          </span>
        </div>
      )}

      {/* Timing Feedback Overlay */}
      {timingFeedback && (
        <div className="absolute inset-x-0 top-1/3 flex justify-center pointer-events-none z-30">
          <div className="bg-[#2d2a25]/95 text-white py-3 px-6 rounded-2xl shadow-2xl border-2 border-emerald-500/50 font-black tracking-widest uppercase text-lg flex flex-col items-center gap-0.5 scale-110 transform transition-all duration-300 animate-bounce">
            {timingFeedback === 'perfect' && (
              <>
                <span className="text-emerald-400 font-black text-xl drop-shadow-md">🌟 PERFECT RECEIVE!</span>
                <span className="text-[9px] font-bold text-emerald-200 uppercase tracking-widest">Spiked Power-Shot Returned!</span>
              </>
            )}
            {timingFeedback === 'good' && (
              <>
                <span className="text-yellow-400 font-black text-lg drop-shadow-md">👍 GOOD RECEIVE!</span>
                <span className="text-[9px] font-bold text-yellow-100 uppercase tracking-widest">Solid Return!</span>
              </>
            )}
            {timingFeedback === 'early' && (
              <>
                <span className="text-amber-500 font-black text-lg drop-shadow-md">⚠️ TOO EARLY!</span>
                <span className="text-[9px] font-bold text-amber-200 uppercase tracking-widest">Weak Floaty Popup!</span>
              </>
            )}
            {timingFeedback === 'late' && (
              <>
                <span className="text-red-400 font-black text-lg drop-shadow-md">⚠️ TOO LATE!</span>
                <span className="text-[9px] font-bold text-red-200 uppercase tracking-widest">Deflected Weak Popup!</span>
              </>
            )}
          </div>
        </div>
      )}

      {/* 3. LOWER GAME STATE GAUGES */}
      <div className="flex flex-col items-center gap-3 w-full max-w-md mx-auto mb-2">
        
        {/* A. Dribble Timer Bar (Tapping Space) */}
        {isDribbling && (
          <div className="flex flex-col items-center w-full bg-[#fcfbf8]/90 border border-[#e5e2d5] p-2.5 rounded-xl shadow-md">
            <div className="flex justify-between items-center w-full text-xs font-extrabold text-[#2d2a25] mb-1">
              <span className="flex items-center gap-1">
                <RefreshCw className="w-3.5 h-3.5 text-[#f05d5e] animate-spin" />
                BALL DRIBBLE MODE
              </span>
              <span className="text-[#f05d5e]">{dribbleTimer.toFixed(1)}s</span>
            </div>
            {/* Countdown Slider Bar */}
            <div className="w-full h-2 bg-[#e5e2d5] rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#f05d5e] to-red-400 transition-all duration-75"
                style={{ width: `${(dribbleTimer / 2.0) * 100}%` }}
              />
            </div>
            <span className="text-[9px] font-bold text-[#ef4444] mt-1 uppercase tracking-widest text-center">
              👉 Hold ENTER to charge SMASH, or CLICK anywhere to throw!
            </span>
          </div>
        )}

        {/* B. Smash Spike Slow-Motion Overlay */}
        {isSmashing && (
          <div className="flex flex-col items-center w-full bg-red-50 border-2 border-red-300 p-3 rounded-xl shadow-2xl animate-pulse">
            <div className="flex justify-between items-center w-full text-xs font-black text-red-600 mb-1">
              <span className="flex items-center gap-1">
                <Zap className="w-4 h-4 fill-current animate-bounce" />
                SMASH OVERHEAD SPIKE!
              </span>
              <span>{Math.floor(smashPower * 100)}% POWER</span>
            </div>
            <div className="w-full h-3 bg-red-100 rounded-full overflow-hidden border border-red-200">
              <div
                className="h-full bg-gradient-to-r from-red-500 to-amber-500"
                style={{ width: `${smashPower * 100}%` }}
              />
            </div>
            <span className="text-[9px] font-black text-red-500 mt-1 uppercase tracking-widest text-center">
              Time is slowed. Aim reticle & CLICK to slam down!
            </span>
          </div>
        )}

        {/* C. Standard Power Charge Bar (Hold Enter) */}
        {playerCharge > 0 && !isSmashing && (
          <div className="flex flex-col items-center w-full bg-[#fcfbf8]/95 border border-[#e5e2d5] p-3 rounded-xl shadow-lg">
            <div className="flex justify-between items-center w-full text-xs font-bold text-[#2d2a25] mb-1">
              <span className="flex items-center gap-1 uppercase tracking-wider">
                <Zap className="w-4 h-4 text-amber-500 fill-current" />
                Charging Hit Power (Hold ENTER)
              </span>
              <span>{Math.floor(playerCharge * 100)}%</span>
            </div>
            <div className="w-full h-2.5 bg-[#e5e2d5] rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-75 ${
                  playerCharge > 0.82
                    ? 'bg-gradient-to-r from-orange-500 to-red-500'
                    : 'bg-gradient-to-r from-yellow-400 to-orange-500'
                }`}
                style={{ width: `${playerCharge * 100}%` }}
              />
            </div>
            {playerCharge > 0.85 && (
              <span className="text-[9px] font-bold text-red-500 flex items-center gap-0.5 mt-1 animate-pulse uppercase tracking-widest">
                <ShieldAlert className="w-3.5 h-3.5" />
                Warning: Overcharging will hit the ball out of bounds!
              </span>
            )}
          </div>
        )}

        {/* D. Rushing Sprint Badge */}
        {isRushing && (
          <div className="flex items-center gap-1 px-3 py-1 bg-amber-500 text-white text-xs font-black rounded-full shadow-md animate-bounce">
            <Zap className="w-3.5 h-3.5 fill-current" />
            RUSHING CAMP SPRINT
          </div>
        )}

        {/* E. Shift Timing Bar (Hold Shift Assist) */}
        {timingBarActive && (
          <div className="flex flex-col items-center w-full bg-[#fcfbf8]/95 border-2 border-emerald-500 p-3.5 rounded-2xl shadow-2xl pointer-events-auto transform scale-105 animate-pulse">
            <div className="flex justify-between items-center w-full text-xs font-extrabold text-[#2d2a25] mb-2">
              <span className="flex items-center gap-1 text-emerald-600 uppercase tracking-wider">
                <Zap className="w-4 h-4 fill-current animate-bounce" />
                SHIFT RECEIVE ASSIST ACTIVE
              </span>
              <span className="text-emerald-500 font-bold bg-emerald-50 px-2 py-0.5 rounded-md text-[10px]">STEERING ON</span>
            </div>

            {/* Timing Slider Bar */}
            <div className="relative w-full h-6 bg-[#e5e2d5] rounded-full overflow-hidden flex shadow-inner border border-[#d2cebc]">
              {/* Red Zone (Early) */}
              <div className="h-full bg-gradient-to-r from-red-500 to-amber-500 opacity-85" style={{ width: '25%' }} />
              {/* Yellow Zone (Good) */}
              <div className="h-full bg-[#fbbf24] opacity-90" style={{ width: '20%' }} />
              {/* Green Zone (Perfect) */}
              <div className="h-full bg-gradient-to-r from-emerald-500 to-emerald-600 flex items-center justify-center font-black text-white text-[9px] tracking-widest uppercase" style={{ width: '10%' }}>
                AIM
              </div>
              {/* Yellow Zone (Good) */}
              <div className="h-full bg-[#fbbf24] opacity-90" style={{ width: '20%' }} />
              {/* Red Zone (Late) */}
              <div className="h-full bg-gradient-to-r from-amber-500 to-red-500 opacity-85" style={{ width: '25%' }} />

              {/* Center Target Marker Line */}
              <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-slate-900/40 z-10" />

              {/* Oscillating Slider Cursor */}
              <div
                className="absolute top-0 bottom-0 w-2.5 bg-white border border-slate-900 rounded-full shadow-2xl z-20"
                style={{
                  left: `${timingProgress}%`,
                  transform: 'translateX(-50%)',
                  boxShadow: '0 0 10px rgba(255,255,255,1), 0 0 4px rgba(0,0,0,0.6)',
                }}
              />
            </div>

            <div className="flex justify-between items-center w-full mt-2">
              <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">🔴 Early</span>
              <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest animate-pulse">🌟 HIT AT CENTER 🌟</span>
              <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">🔴 Late</span>
            </div>
            
            <span className="text-[9px] font-extrabold text-[#7c7662] mt-1.5 uppercase tracking-wider text-center bg-stone-100 px-3 py-1 rounded-md w-full">
              👉 CLICK or TAP SHIFT/SPACE when cursor is in GREEN!
            </span>
          </div>
        )}
      </div>

      {/* 4. KEYBOARD LEGEND GUIDE (BOTTOM LEFT) */}
      <div className="absolute bottom-4 left-4 p-2.5 bg-[#fcfbf8]/90 border border-[#e5e2d5] rounded-xl text-[10px] text-[#7c7662] max-w-[250px] shadow-sm flex flex-col gap-1 pointer-events-auto">
        <span className="font-extrabold text-[#4a473d] uppercase border-b border-[#e5e2d5] pb-0.5 mb-0.5 tracking-wider">
          Classroom Rules & Controls
        </span>
        <div>• <strong>Mouse</strong>: Move Character & Aim Hit</div>
        <div>• <strong>Enter</strong>: Serve / Hit Ball</div>
        <div>• <strong>W + Enter</strong>: <span className="text-red-500 font-bold">SMASH SPIKE!</span></div>
        <div>• <strong>Space</strong>: Jump / Catch & Dribble</div>
        <div>• <strong>Q (Hold) + Click Opponent</strong>: <span className="text-amber-600 font-bold">RUSH & TACKLE STEAL!</span></div>
        <div className="text-emerald-700 font-black animate-pulse">• <strong>Shift (Correct timing)</strong>: Slow Dribble & Smash Setup!</div>
        <div className="mt-1 text-[9px] border-t border-[#e5e2d5] pt-1 text-amber-600 font-bold">
          ⚠️ Score 6 to switch sides and flip the camera!
        </div>
      </div>
    </div>
  );
}
