import React, { useMemo, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { PhysicsEngine } from './game/physics';
import Scene from './game/Scene';
import Menu from './game/Menu';
import CoinToss from './game/CoinToss';
import HUD from './game/HUD';
import MatchOver from './game/MatchOver';
import { useMatchStore } from './game/store';

export default function App() {
  const phase = useMatchStore((state) => state.phase);
  const resetMatch = useMatchStore((state) => state.resetMatch);

  // Initialize the single, persistent full-state 3D Physics Engine
  const physics = useMemo(() => new PhysicsEngine(), []);

  // Esc key listener to instantly pause/return to main menu
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        resetMatch();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [resetMatch]);

  // Handle auto-resetting of ball positions on serve phase transitions
  useEffect(() => {
    if (phase === 'serve') {
      const turn = useMatchStore.getState().serveTurn;
      physics.resetBall(turn);
    }
  }, [phase, physics]);

  return (
    <div className="relative w-screen h-screen bg-[#111111] overflow-hidden select-none" id="game-container">
      
      {/* 1. MAIN MENU SCREEN */}
      {phase === 'menu' && <Menu />}

      {/* 2. COIN TOSS SCREEN */}
      {phase === 'toss' && <CoinToss />}

      {/* 3. ACTIVE GAME PLAYING CANVAS */}
      {(phase === 'rally' || phase === 'serve') && (
        <div className="absolute inset-0 w-full h-full" id="canvas-wrapper">
          <Canvas
            shadows
            camera={{ fov: 42, position: [0, 4.0, 11.5] }}
            gl={{ antialias: true, alpha: false }}
            id="threejs-canvas"
          >
            {/* Dark background inside Three.js scene */}
            <color attach="background" args={['#eae8df']} />
            
            {/* Interactive 3D scene elements */}
            <Scene physics={physics} />
          </Canvas>

          {/* Real-time statistics, meters and controls overlay */}
          <HUD physics={physics} />
        </div>
      )}

      {/* 4. MATCH OVER SUMMARY */}
      {phase === 'over' && <MatchOver />}
    </div>
  );
}
