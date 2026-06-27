import React, { useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { DoubleSide, Vector3 } from 'three';
import { PhysicsEngine, COURT_WIDTH, COURT_LENGTH } from './physics';
import { updateAI } from './ai';
import Court from './Court';
import Player from './Player';
import Opponent from './Opponent';
import Ball from './Ball';
import Confetti from './Confetti';
import { useMatchStore, CHARACTERS } from './store';

interface SceneProps {
  physics: PhysicsEngine;
}

export default function Scene({ physics }: SceneProps) {
  const { camera } = useThree();
  const phase = useMatchStore((state) => state.phase);
  const awardPoint = useMatchStore((state) => state.awardPoint);

  const selectedCharacterId = useMatchStore((state) => state.selectedCharacterId);
  const character = CHARACTERS.find((c) => c.id === selectedCharacterId) || CHARACTERS[0];
  const speedMult = character.speedMultiplier;

  // Target camera position vectors for smooth camera follow
  const camPos = new Vector3(0, 4.0, 11.5);
  const camLook = new Vector3(0, 1.2, 0);

  // Keyboard controls state
  const keys = useRef<{ [key: string]: boolean }>({});

  // Trigger timing bar hit
  const triggerTimingHit = () => {
    if (!physics.timingBarActive) return;

    const progress = physics.timingProgress;
    let rating: 'perfect' | 'good' | 'early' | 'late' = 'perfect';
    let power = 0.5;

    if (progress >= 45 && progress <= 55) {
      rating = 'perfect';
      power = 1.0;
    } else if ((progress >= 25 && progress < 45) || (progress > 55 && progress <= 75)) {
      rating = 'good';
      power = 0.65;
    } else if (progress < 25) {
      rating = 'early';
      power = 0.25;
    } else {
      rating = 'late';
      power = 0.25;
    }

    physics.timingFeedback = rating;
    physics.timingFeedbackTimer = 1.5;
    physics.timingBarActive = false;

    // Shift receive timing success → catch into dribble (enables smash or hit)
    if (rating === 'perfect' || rating === 'good') {
      physics.ball.owner = 'player';
      physics.ball.vel = { x: 0, y: 0, z: 0 };
      physics.player.isDribbling = true;
      physics.player.dribbleTimer = rating === 'perfect' ? 2.5 : 1.8;
      physics.player.isCharging = false;
      physics.player.isSmashing = false;
      physics.player.isServeTossing = false;
      physics.player.charge = 0;
      physics.player.smashPower = 0;
    } else {
      // Weak pop-up hit as penalty for early/late misses
      physics.hitBall('player', power, physics.aimPoint);
      physics.ball.vel.y = 8.5; // High floaty ball, easy for AI to smash!
      physics.ball.vel.x += (Math.random() - 0.5) * 4.5; // Wayward random bounce
    }
  };

  // Bind keyboard events
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // If celebration timer is active, pressing Enter skips it instantly!
      if (physics.celebrationTimer > 0) {
        if (e.key === 'Enter') {
          physics.celebrationTimer = 0;
          physics.teleportToHomePositions();
          useMatchStore.setState({ lastPointWinner: null });
        }
        return;
      }

      keys.current[e.key.toLowerCase()] = true;

      // Check if timing bar is active, pressing any of these keys triggers a timing hit!
      if (physics.timingBarActive && (e.key === 'Shift' || e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        triggerTimingHit();
        return;
      }

      // SPACE triggers catch & dribble (if ball within reach while receiving) OR jump
      if (e.key === ' ') {
        e.preventDefault();
        const b = physics.ball;
        const p = physics.player;
        const currentPhase = useMatchStore.getState().phase;

        if (b.owner === 'player') {
          // If already dribbling, tap Space to bounce/dribble again (resets 2s timer)
          // "only serving can be done initially" - no dribbling/bouncing in serve phase
          if (currentPhase !== 'serve') {
            if (p.isDribbling) {
              p.dribbleTimer = 2.0; // Reset timer
            } else {
              // Start dribbling
              p.isDribbling = true;
              p.dribbleTimer = 2.0;
            }
          }
        } else {
          // Check if player is receiving the ball and can catch & dribble it!
          const swapped = useMatchStore.getState().swappedSides;
          const isBallOnPlayerSide = swapped ? b.pos.z < 0 : b.pos.z > 0;
          const dx = Math.abs(b.pos.x - p.pos.x);
          const dz = Math.abs(b.pos.z - p.pos.z);
          const dy = Math.abs(b.pos.y - (1.2 + p.pos.y));
          
          // "only when they receive can they dribble"
          const canCatch = currentPhase === 'rally' && b.lastTouch === 'ai' && isBallOnPlayerSide && dx < 1.4 && dz < 1.4 && dy < 1.1;

          if (canCatch) {
            b.owner = 'player';
            p.isDribbling = true;
            p.dribbleTimer = 2.0;
          } else {
            // No catch -> Jump! "only serving can be done initially" - no jumping in serve phase if you are serving
            const serveTurn = useMatchStore.getState().serveTurn;
            const isServing = currentPhase === 'serve' && serveTurn === 'player';
            if (!isServing && p.pos.y === 0) {
              p.vel.y = 6.8; // jump impulse
              p.pos.y = 0.01;
            }
          }
        }
      }

      // ENTER controls serve power & smash power
      if (e.key === 'Enter') {
        const b = physics.ball;
        const p = physics.player;
        const currentPhase = useMatchStore.getState().phase;
        const serveTurn = useMatchStore.getState().serveTurn;
        const swapped = useMatchStore.getState().swappedSides;

        const isWHeld = !!(keys.current['w'] || keys.current['arrowup']);
        const canSmash = p.isDribbling || b.owner === 'player';

        if (isWHeld && canSmash) {
          if (!p.isSmashing) {
            p.isSmashing = true;
            p.smashPower = 0.1;
            p.smashAngle = 0;
          }
        } else if (!p.isSmashing) {
          if (currentPhase === 'serve' && serveTurn === 'player') {
            // Tennis-style serve: toss ball into the air on press
            if (!p.isCharging) {
              p.isCharging = true;
              p.charge = 0;
              p.isServeTossing = true;
              if (b.owner === 'player') {
                b.owner = null;
                const netDir = swapped ? 1 : -1;
                b.vel = { x: 0, y: 6.2, z: netDir * 0.8 };
                b.pos.y = p.pos.y + 1.4;
              }
            }
          } else if (currentPhase !== 'serve' || serveTurn === 'player') {
            if (!p.isCharging) {
              p.isCharging = true;
              p.charge = 0;
            }
          }
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keys.current[e.key.toLowerCase()] = false;

      if (e.key === 'Enter') {
        const p = physics.player;
        // Release Enter to hit/serve or smash!
        if (p.isSmashing) {
          p.isSmashing = false;
          // Apply a nice healthy minimum power so tapping smash still produces a solid slam!
          const power = Math.max(0.48, p.smashPower);
          physics.hitBall('player', power * 1.3, physics.aimPoint);
          // Elegant and gradual downward spike
          physics.ball.vel.y = -3.8 - power * 6.0;
          p.smashPower = 0;
          physics.ball.owner = null;
          p.isDribbling = false;
        } else if (p.isCharging) {
          p.isCharging = false;
          p.isServeTossing = false;
          const power = Math.max(0.42, p.charge);
          physics.hitBall('player', power, physics.aimPoint);
          p.charge = 0;
          p.isDribbling = false;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [physics]);

  // Main R3F Loop (Frames update at monitor hz)
  useFrame((state, delta) => {
    // 1. INPUT HANDLING (Q-RUSH, CHARGES, SMASH)
    const p = physics.player;
    const b = physics.ball;

    // Q-RUSH: sprint into opponent court to steal / punch
    const currentPhase = useMatchStore.getState().phase;
    const canRush =
      currentPhase === 'rally' &&
      b.owner !== 'player' &&
      physics.celebrationTimer <= 0;

    if (keys.current['q'] && canRush) {
      p.isRushing = true;
    } else {
      p.isRushing = false;
    }

    // Set faceMouse based on holding the 'i' key
    p.faceMouse = !!(keys.current['i']);

    // SHIFT-RECEIVE TIMING BAR MECHANISM
    const swapped = useMatchStore.getState().swappedSides;
    const isBallOnPlayerSide = swapped ? b.pos.z < 0 : b.pos.z > 0;
    const isBallIncoming = currentPhase === 'rally' && b.lastTouch === 'ai' && !b.owner;
    const isShiftHeld = !!(keys.current['shift']);

    if (isBallIncoming && isBallOnPlayerSide && isShiftHeld) {
      physics.timingBarActive = true;
      p.faceMouse = false; // Override to face the ball automatically!
    } else {
      physics.timingBarActive = false;
    }

    // Process timing bar oscillation
    if (physics.timingBarActive) {
      physics.timingProgress += physics.timingDirection * delta * 180;
      if (physics.timingProgress >= 100) {
        physics.timingProgress = 100;
        physics.timingDirection = -1;
      } else if (physics.timingProgress <= 0) {
        physics.timingProgress = 0;
        physics.timingDirection = 1;
      }

      // AUTOMATIC STEERING ASSIST: Overwrite player velocity to steer towards the ball!
      const targetX = b.pos.x;
      const targetZ = Math.max(-COURT_LENGTH, Math.min(COURT_LENGTH, b.pos.z + (swapped ? 0.75 : -0.75)));

      const assistVelX = (targetX - p.pos.x) * 6.0;
      const assistVelZ = (targetZ - p.pos.z) * 6.0;

      p.vel.x += (assistVelX - p.vel.x) * delta * 6.0;
      p.vel.z += (assistVelZ - p.vel.z) * delta * 6.0;
    } else {
      physics.timingProgress = 0;

      // CONTINUOUS MOTION UPDATES: Slower, more gradual and controllable!
      let targetVelX = 0;
      let targetVelZ = 0;

      const serveTurn = useMatchStore.getState().serveTurn;
      const lastWinner = useMatchStore.getState().lastPointWinner;

      if (physics.celebrationTimer > 0) {
        targetVelX = 0;
        targetVelZ = 0;
      } else if (currentPhase === 'serve' && serveTurn === 'player' && lastWinner === null) {
        // Locked during own serve phase
        targetVelX = 0;
        targetVelZ = 0;
      } else {
        const minZ = -COURT_LENGTH;
        const maxZ = COURT_LENGTH;
        let destX = physics.aimPoint.x;
        let destZ = Math.max(minZ, Math.min(maxZ, physics.aimPoint.z));

        // When rushing, auto-steer toward AI or loose ball
        if (p.isRushing) {
          const rushX = b.owner === 'ai' ? physics.ai.pos.x : b.pos.x;
          const rushZ = b.owner === 'ai' ? physics.ai.pos.z : b.pos.z;
          destX = rushX;
          destZ = rushZ;
        }

        const dx = destX - p.pos.x;
        const dz = destZ - p.pos.z;
        const dist = Math.sqrt(dx * dx + dz * dz);

        const baseSpeed = (p.isRushing ? 10.5 : b.owner === 'player' ? 1.8 : 3.4) * speedMult;

        if (dist > 0.15) {
          const speed = Math.min(baseSpeed, dist * 3.5);
          targetVelX = (dx / dist) * speed;
          targetVelZ = (dz / dist) * speed;
        } else {
          targetVelX = 0;
          targetVelZ = 0;
        }
      }

      // Smooth gradual interpolation (inertia/damping)
      p.vel.x += (targetVelX - p.vel.x) * delta * 4.0;
      p.vel.z += (targetVelZ - p.vel.z) * delta * 4.0;
    }

    // Freeze standard movement/inputs during celebration to let smooth interpolation work
    if (physics.celebrationTimer > 0) {
      p.vel.x = 0;
      p.vel.z = 0;
    }

    // Charge power while holding Space
    if (p.isCharging) {
      // Charges up and bounces back down (oscillating meter)
      p.charge += delta * 1.8;
      if (p.charge > 1.0) p.charge = 1.0;
    }

    // Smash charge meter logic (Shift held)
    if (p.isSmashing) {
      p.smashPower += delta * 1.6;
      if (p.smashPower > 1.0) p.smashPower = 1.0;

      // Slow down time/physics drastically during smash setup! (Saves dramatic vibe)
      delta *= 0.12;
    }

    // 2. AI UPDATE LOOP
    updateAI(physics, delta, phase);

    // 3. PHYSICS UPDATE
    physics.update(delta, (winner, reason) => {
      awardPoint(winner, reason);
    });

    // 4. CINEMATIC THIRD-PERSON CAMERA
    // Camera is positioned behind the player and smoothly tracks the action
    const targetCamX = p.pos.x * 0.45;

    const targetCamZ = swapped
      ? Math.min(-8.0, p.pos.z - 4.8)
      : Math.max(8.0, p.pos.z + 4.8);

    const targetCamY = swapped
      ? 3.6 + Math.max(0, (-p.pos.z - 5.0) * 0.2)
      : 3.6 + Math.max(0, (p.pos.z - 5.0) * 0.2);

    camPos.x += (targetCamX - camPos.x) * 0.1;
    camPos.y += (targetCamY - camPos.y) * 0.1;
    camPos.z += (targetCamZ - camPos.z) * 0.1;

    camera.position.copy(camPos);

    // Camera look-ahead point moves towards the ball to keep high volleys in frame
    const targetLookX = b.pos.x * 0.22 + p.pos.x * 0.18;
    const targetLookY = Math.max(0.8, b.pos.y * 0.3 + 0.6);
    const targetLookZ = swapped
      ? b.pos.z * 0.25 + p.pos.z * 0.25 + 1.0
      : b.pos.z * 0.25 + p.pos.z * 0.25 - 1.0;

    camLook.x += (targetLookX - camLook.x) * 0.15;
    camLook.y += (targetLookY - camLook.y) * 0.15;
    camLook.z += (targetLookZ - camLook.z) * 0.15;

    camera.lookAt(camLook);
  });

  // Handle Raycasting Pointer Movement on the court floor
  const handlePointerMove = (e: any) => {
    e.stopPropagation();
    const p = physics.player;
    const b = physics.ball;

    // Raycast point on court floor
    const rx = e.point.x;
    const rz = e.point.z;

    const swapped = useMatchStore.getState().swappedSides;

    // Constrain aim target point
    const playerMaxZ = swapped ? -0.2 : COURT_LENGTH;
    const playerMinZ = swapped ? -COURT_LENGTH : 0.2;
    const minZ = p.isRushing ? -COURT_LENGTH : playerMinZ;
    const maxZ = p.isRushing ? COURT_LENGTH : playerMaxZ;
    const clampedX = Math.max(-COURT_WIDTH, Math.min(COURT_WIDTH, rx));
    const clampedZ = Math.max(minZ, Math.min(maxZ, rz));

    // B. Hit Target Aim Reticle
    // The aim reticle is projected on the opponent's side of the net
    physics.aimPoint.x = clampedX;
    physics.aimPoint.y = Math.max(0.6, Math.min(2.5, e.point.y + 1.2));
    physics.aimPoint.z = swapped ? Math.abs(rz) : -Math.abs(rz);
  };

  // Handle Click / Tap over the court plane
  const handlePointerDown = (e: any) => {
    e.stopPropagation();
    const p = physics.player;
    const b = physics.ball;
    const currentPhase = useMatchStore.getState().phase;

    if (physics.celebrationTimer > 0) {
      // Click or tap to instantly skip celebration and return to serving!
      physics.celebrationTimer = 0;
      physics.teleportToHomePositions();
      useMatchStore.setState({ lastPointWinner: null });
      return;
    }

    // 0. Intercept with Shift Receive Timing Bar Hit!
    if (physics.timingBarActive) {
      triggerTimingHit();
      return;
    }

    if (currentPhase === 'serve') {
      // No quick pointer hits allowed initially - must serve with Enter!
      return;
    }

    // 1. Tackle and Rush the opponent if rushing and clicking near their hitbox
    if (p.isRushing) {
      const clickDistToAI = Math.sqrt(
        Math.pow(physics.aimPoint.x - physics.ai.pos.x, 2) +
        Math.pow(physics.aimPoint.z - physics.ai.pos.z, 2)
      );

      const playerDistToAI = Math.sqrt(
        Math.pow(p.pos.x - physics.ai.pos.x, 2) +
        Math.pow(p.pos.z - physics.ai.pos.z, 2)
      );

      // Super forgiving: Tackle triggers if either click is near AI OR player is physically close to AI!
      if (clickDistToAI < 2.4 || playerDistToAI < 2.6) {
        // Tackle the AI!
        physics.ai.stunTimer = 1.8; // Stun duration
        physics.ai.state = 'idle';
        physics.ai.vel = { x: 0, y: 0, z: 0 };

        // Push him back slightly
        const dirZ = useMatchStore.getState().swappedSides ? 1 : -1;
        physics.ai.pos.z += dirZ * 1.5;

        // Force AI to lose the ball, and player steals it to begin dribbling!
        b.owner = 'player';
        b.lastTouch = 'player';
        p.isDribbling = true;
        p.dribbleTimer = 2.0;

        // Add fun feedback
        physics.timingFeedback = 'perfect';
        physics.timingFeedbackTimer = 1.2;
        return;
      }

      physics.punchBall('player');
      return;
    }

    // 2. Click to execute Smash if in Smash Mode
    if (p.isSmashing) {
      p.isSmashing = false;
      physics.hitBall('player', p.smashPower * 1.3, physics.aimPoint);
      // Slower, more gradual smash
      physics.ball.vel.y = -3.8 - p.smashPower * 6.0;
      p.smashPower = 0;
      physics.ball.owner = null;
      p.isDribbling = false;
      return;
    }

    // 3. Click throws/volleys while dribbling
    if (b.owner === 'player') {
      physics.hitBall('player', 0.55, physics.aimPoint);
      physics.ball.owner = null;
      p.isDribbling = false;
      return;
    }

    // 4. Simple click to catch and start dribbling if the ball is close!
    const dx = Math.abs(b.pos.x - p.pos.x);
    const dz = Math.abs(b.pos.z - p.pos.z);
    const dy = Math.abs(b.pos.y - (1.2 + p.pos.y));

    if (dx < 1.4 && dz < 1.4 && dy < 1.1) {
      // Catch and dribble! "once i receive i can dribble"
      b.owner = 'player';
      p.isDribbling = true;
      p.dribbleTimer = 2.0;
    }
  };

  return (
    <>
      {/* Dynamic Lighting Setup */}
      <ambientLight intensity={1.5} />
      <directionalLight
        position={[4, 12, 6]}
        intensity={2.2}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
      />
      <pointLight position={[0, 0.5, 0]} intensity={1.2} distance={8} color="#fbfaf7" />

      {/* 3D COURT ENVIRONMENT */}
      <Court />

      {/* CHARACTERS & BALL */}
      <Player physics={physics} />
      <Opponent physics={physics} />
      <Ball physics={physics} />
      <Confetti />

      {/* AIM TARGET VISUAL RETICLE (Drawn on Opponent Side) */}
      <mesh
        position={[physics.aimPoint.x, 0.02, physics.aimPoint.z]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[0.2, 0.28, 32]} />
        <meshBasicMaterial color="#ef4444" transparent opacity={0.7} />
      </mesh>

      {/* INTERACTIVE RAYCAST SURFACE PLANE */}
      {/* Invisible plane covering full court to receive mouse/touch movements */}
      <mesh
        position={[0, 0, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
      >
        <planeGeometry args={[COURT_WIDTH * 2 + 6, COURT_LENGTH * 2 + 6]} />
        <meshBasicMaterial side={DoubleSide} transparent opacity={0} depthWrite={false} />
      </mesh>
    </>
  );
}
