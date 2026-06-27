import React from 'react';
import { useMatchStore, CHARACTERS } from './store';
import { Trophy, HelpCircle, Play, Volleyball, Info } from 'lucide-react';

export default function Menu() {
  const startMatch = useMatchStore((state) => state.startMatch);
  const bestScore = useMatchStore((state) => state.bestScore);
  const matchesWon = useMatchStore((state) => state.matchesWon);
  const showHowToPlay = useMatchStore((state) => state.showHowToPlay);
  const setShowHowToPlay = useMatchStore((state) => state.setShowHowToPlay);
  const selectedCharacterId = useMatchStore((state) => state.selectedCharacterId);
  const setSelectedCharacterId = useMatchStore((state) => state.setSelectedCharacterId);

  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-between p-6 bg-[#fcfbf8]/95 select-none font-sans" id="main-menu-overlay">
      
      {/* Top Banner / Logo */}
      <div className="flex flex-col items-center mt-8 text-center">
        <div className="flex items-center gap-3 px-4 py-2 bg-red-500/10 rounded-full text-[#ef4444] font-semibold text-sm tracking-wider uppercase mb-2">
          <Volleyball className="w-5 h-5 animate-spin" style={{ animationDuration: '6s' }} />
          Classroom Arena
        </div>
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-[#2d2a25] uppercase">
          Paper <span className="text-[#ef4444]">Volleyball</span>
        </h1>
        <p className="mt-1.5 text-xs text-[#7c7662] max-w-sm font-medium">
          A physical, blocky 3D paper sports game. Battle a clever AI in a classroom using a crumpled red paper ball!
        </p>
      </div>

      {/* Character Selection */}
      <div className="flex flex-col items-center w-full max-w-sm px-4 my-2" id="character-selection">
        <h2 className="text-[10px] uppercase tracking-widest text-[#7c7662] font-black mb-2.5">
          Choose Your Athlete
        </h2>
        <div className="grid grid-cols-3 gap-2.5 w-full">
          {CHARACTERS.map((char) => {
            const isSelected = selectedCharacterId === char.id;
            return (
              <button
                key={char.id}
                onClick={() => setSelectedCharacterId(char.id)}
                className={`flex flex-col items-center p-2.5 rounded-2xl border-2 bg-white transition-all transform active:scale-95 cursor-pointer ${
                  isSelected
                    ? 'border-[#ef4444] shadow-md ring-2 ring-red-100'
                    : 'border-[#e5e2d5] hover:border-[#7c7662]/40 hover:bg-[#fcfbf8]'
                }`}
              >
                {/* Micro head / visual preview box */}
                <div className="flex gap-1 items-center justify-center w-10 h-10 rounded-xl mb-1.5 relative overflow-hidden" style={{ backgroundColor: char.jerseyColor + '20' }}>
                  <div className="w-4 h-4 rounded" style={{ backgroundColor: char.skinColor }} />
                  <div className="absolute top-1 left-2.5 right-2.5 h-1.5 rounded-full" style={{ backgroundColor: char.hairColor }} />
                  <div className="absolute bottom-1 left-2.5 right-2.5 h-2 rounded-t" style={{ backgroundColor: char.jerseyColor }} />
                </div>
                
                <span className="text-xs font-extrabold text-[#2d2a25] text-center leading-none">
                  {char.name.split(' ')[0]}
                </span>
                
                <span className="text-[9px] text-[#7c7662] font-bold mt-1">
                  Spd: <span className="text-[#ef4444] font-black">{(char.speedMultiplier * 10).toFixed(0)}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Actions Box */}
      <div className="flex flex-col gap-3 w-full max-w-xs my-1">
        <button
          onClick={startMatch}
          className="flex items-center justify-center gap-2 w-full py-3 bg-[#ef4444] hover:bg-red-600 text-white font-bold rounded-xl shadow-lg transition-all transform active:scale-95 text-base cursor-pointer"
          id="btn-start-match"
        >
          <Play className="w-5 h-5 fill-current" />
          Start Match
        </button>

        <button
          onClick={() => setShowHowToPlay(true)}
          className="flex items-center justify-center gap-2 w-full py-2.5 bg-[#f1efe9] hover:bg-[#e7e4db] text-[#4a473d] font-semibold rounded-xl transition-all cursor-pointer text-sm"
          id="btn-how-to-play"
        >
          <HelpCircle className="w-5 h-5" />
          How to Play
        </button>
      </div>

      {/* Stats Board */}
      <div className="grid grid-cols-2 gap-4 w-full max-w-md p-4 bg-[#f1efe9]/50 border border-[#e5e2d5] rounded-2xl mb-8">
        <div className="flex flex-col items-center p-3 text-center">
          <Trophy className="w-6 h-6 text-amber-500 mb-1" />
          <span className="text-xs uppercase tracking-wider text-[#7c7662] font-bold">Best Diff</span>
          <span className="text-xl font-bold text-[#2d2a25]">{bestScore > 0 ? `+${bestScore}` : '0'}</span>
        </div>
        <div className="flex flex-col items-center p-3 text-center border-l border-[#e5e2d5]">
          <Volleyball className="w-6 h-6 text-[#14b8a6] mb-1" />
          <span className="text-xs uppercase tracking-wider text-[#7c7662] font-bold">Matches Won</span>
          <span className="text-xl font-bold text-[#2d2a25]">{matchesWon}</span>
        </div>
      </div>

      {/* How To Play Drawer Overlay */}
      {showHowToPlay && (
        <div className="absolute inset-0 bg-[#2d2a25]/60 flex items-center justify-center p-4 z-20 transition-opacity">
          <div className="w-full max-w-md bg-[#fcfbf8] rounded-2xl shadow-2xl p-6 overflow-y-auto max-h-[85vh] border border-[#e5e2d5]" id="how-to-play-drawer">
            <h2 className="text-2xl font-bold text-[#2d2a25] flex items-center gap-2 mb-4 border-b pb-2 border-[#e5e2d5]">
              <Info className="w-6 h-6 text-[#ef4444]" />
              How To Play & Rules
            </h2>

            <div className="space-y-4 text-sm text-[#4a473d]">
              <div>
                <h3 className="font-bold text-[#2d2a25] flex items-center gap-1.5">
                  <span className="flex items-center justify-center w-5 h-5 rounded-full bg-red-100 text-[#ef4444] text-xs font-black">1</span>
                  How Do I Serve?
                </h3>
                <p className="mt-1 pl-6">
                  When it's your turn to serve, the red paper ball will hover in front of you. <strong>Hold ENTER to charge</strong> the power meter, then <strong>release ENTER to serve/hit</strong> the ball across the white floor line!
                </p>
              </div>

              <div>
                <h3 className="font-bold text-[#2d2a25] flex items-center gap-1.5">
                  <span className="flex items-center justify-center w-5 h-5 rounded-full bg-red-100 text-[#ef4444] text-xs font-black">2</span>
                  Movement & Jumping
                </h3>
                <p className="mt-1 pl-6">
                  Slide your mouse or move on trackpad to walk. Press <strong>SPACE</strong> to JUMP high in the air to reach overhead volleys!
                </p>
              </div>

              <div>
                <h3 className="font-bold text-[#2d2a25] flex items-center gap-1.5">
                  <span className="flex items-center justify-center w-5 h-5 rounded-full bg-red-100 text-[#ef4444] text-xs font-black">3</span>
                  Catch & Dribble
                </h3>
                <p className="mt-1 pl-6">
                  Tap <strong>SPACE</strong> when the ball is right in front of you to catch and dribble it! You can walk around to find a better angle, but you must tap <strong>SPACE</strong> again within 2 seconds to keep the dribble active, or you'll drop it. (No dribbling during initial serve!).
                </p>
              </div>

              <div>
                <h3 className="font-bold text-[#2d2a25] flex items-center gap-1.5">
                  <span className="flex items-center justify-center w-5 h-5 rounded-full bg-red-100 text-[#ef4444] text-xs font-black">4</span>
                  Smash Spike
                </h3>
                <p className="mt-1 pl-6">
                  When receiving the ball from the opponent's side, hold <strong>ENTER</strong> to initiate Smash Mode. Time slows down for dramatic effect! Release <strong>ENTER</strong> or Click to slam the ball down with high power!
                </p>
              </div>

              <div>
                <h3 className="font-bold text-[#2d2a25] flex items-center gap-1.5">
                  <span className="flex items-center justify-center w-5 h-5 rounded-full bg-red-100 text-[#ef4444] text-xs font-black">5</span>
                  Q-Rush & Punch
                </h3>
                <p className="mt-1 pl-6">
                  Hold <strong>Q</strong> to rush past the line into the AI's court! Get close to them while they dribble and click to punch the ball loose and steal possession!
                </p>
              </div>

              <div className="bg-red-50 p-3 rounded-lg border border-red-200">
                <h4 className="font-bold text-[#ef4444] mb-1">Classroom Rules</h4>
                <p className="text-xs space-y-1">
                  - <strong>Simple Points</strong>: Turn-based rally game. Every loss of the ball (losing serve, failing smash/dribble, hitting out, or below waist) scores exactly 1 point for the opponent!<br />
                  - <strong>Active Rebounds</strong>: The wooden bookcase behind the AI and the door behind you are legal rebound surfaces. Balls rebound off them so turn around to save them!<br />
                  - <strong>Side Swap at 6</strong>: When either player reaches 6 points, teams switch sides and the camera flips 180° automatically!<br />
                  - <strong>First to 11 wins!</strong>
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowHowToPlay(false)}
              className="mt-6 w-full py-3 bg-[#2d2a25] hover:bg-[#1a1815] text-[#fcfbf8] font-bold rounded-xl transition-all text-sm cursor-pointer"
              id="btn-close-how-to"
            >
              Let's Play!
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
