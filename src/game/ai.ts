import { PhysicsEngine } from './physics';
import { useMatchStore } from './store';

export function updateAI(physics: PhysicsEngine, dt: number, gamePhase: string) {
  if (physics.ai.stunTimer > 0) {
    physics.ai.stunTimer -= dt;
    physics.ai.state = 'idle';
    physics.ai.vel = { x: 0, y: 0, z: 0 };
    physics.ai.isCharging = false;
    physics.ai.isDribbling = false;
    physics.ai.charge = 0;
    return;
  }

  if (gamePhase !== 'rally' && gamePhase !== 'serve' || physics.celebrationTimer > 0) {
    // Reset AI state when not in active play or during point celebrations
    physics.ai.state = 'idle';
    physics.ai.vel = { x: 0, y: 0, z: 0 };
    physics.ai.isCharging = false;
    physics.ai.isDribbling = false;
    physics.ai.charge = 0;
    return;
  }

  const ai = physics.ai;
  const ball = physics.ball;
  const player = physics.player;

  const swapped = useMatchStore.getState().swappedSides;

  // AI speed constants (Slightly reduced for slower, more strategic play)
  const AI_NORMAL_SPEED = 3.2;
  const AI_RUSH_SPEED = 5.0;

  // Determine if ball is on AI's side (z < 0 unswapped, z > 0 swapped)
  const isBallOnAiSide = swapped ? ball.pos.z > 0 : ball.pos.z < 0;

  // State Machine
  if (ball.owner === 'ai') {
    // 1. AI is holding or dribbling the ball
    ai.state = gamePhase === 'serve' ? 'charge' : 'dribble';
    ai.vel = { x: 0, y: 0, z: 0 };

    // AI will choose to either serve (if serve phase) or hit back (rally)
    if (gamePhase === 'serve') {
      // Serves immediately after a short charging delay
      if (!ai.isCharging) {
        ai.isCharging = true;
        ai.charge = 0;
      } else {
        ai.charge += dt * 3.5; // much faster serve charge
        if (ai.charge >= 0.5 + Math.random() * 0.25) {
          // Serve ball! Target random position on player's back court
          const targetZOffset = 4.0 + Math.random() * 4.0;
          const target = {
            x: (Math.random() - 0.5) * 6,
            y: 0,
            z: swapped ? -targetZOffset : targetZOffset,
          };
          physics.hitBall('ai', ai.charge, target);
          ai.isCharging = false;
          ai.charge = 0;
          ai.state = 'idle';
        }
      }
    } else {
      // Rally phase dribble/hit logic
      // AI will dribble for a brief moment, reposition, then hit
      if (!ai.isDribbling && !ai.isCharging) {
        ai.isDribbling = true;
        ai.dribbleTimer = 0.15 + Math.random() * 0.2; // extremely quick dribble
      }

      if (ai.isDribbling) {
        ai.dribbleTimer -= dt;
        // Move slightly to find a better angle
        const targetX = (Math.random() - 0.5) * 3;
        const dx = targetX - ai.pos.x;
        const dist = Math.abs(dx);
        if (dist > 0.1) {
          ai.vel.x = Math.sign(dx) * AI_NORMAL_SPEED * 0.6;
        } else {
          ai.vel.x = 0;
        }

        if (ai.dribbleTimer <= 0) {
          // Transition to charging
          ai.isDribbling = false;
          ai.isCharging = true;
          ai.charge = 0;
        }
      }

      if (ai.isCharging) {
        ai.charge += dt * 4.5; // quick power charge
        if (ai.charge >= 0.35 + Math.random() * 0.2) {
          // Hit ball! Target player's court
          // AI aims away from the player
          const targetX = player.pos.x > 0 ? -2.0 - Math.random() * 1.5 : 2.0 + Math.random() * 1.5;
          const targetZOffset = 3.0 + Math.random() * 5.0; // hit deep
          const targetZ = swapped ? -targetZOffset : targetZOffset;
          physics.hitBall('ai', ai.charge, { x: targetX, y: 0, z: targetZ });
          ai.isCharging = false;
          ai.charge = 0;
          ai.state = 'idle';
          ai.vel = { x: 0, y: 0, z: 0 };
        }
      }
    }
  } else if (ball.owner === 'player') {
    // 2. Player is dribbling/holding the ball
    // Opportunity for AI to RUSH!
    // If player has been dribbling for more than 1.0 seconds, AI has a 60% chance to Q-Rush the player!
    if (player.isDribbling && player.dribbleTimer < 1.0 && ai.state !== 'rush') {
      if (Math.random() < 0.05) { // roll each frame
        ai.state = 'rush';
        ai.isRushing = true;
      }
    }

    if (ai.state === 'rush') {
      // Run directly towards the player's position to punch the ball!
      const dx = player.pos.x - ai.pos.x;
      const dz = player.pos.z - ai.pos.z;
      const dist = Math.sqrt(dx * dx + dz * dz);

      if (dist > 0.1) {
        ai.vel.x = (dx / dist) * AI_RUSH_SPEED;
        ai.vel.z = (dz / dist) * AI_RUSH_SPEED;
      }

      // If extremely close, punch!
      if (dist < 1.4) {
        const punched = physics.punchBall('ai');
        if (punched) {
          ai.state = 'idle';
          ai.isRushing = false;
          ai.vel = { x: 0, y: 0, z: 0 };
        }
      }

      // If ball is no longer owned by player, stop rushing
      if (ball.owner !== 'player') {
        ai.state = 'idle';
        ai.isRushing = false;
      }
    } else {
      // Idle on AI's side, stay centered
      const dx = -ai.pos.x;
      const targetZ = swapped ? 5.0 : -5.0;
      const dz = targetZ - ai.pos.z;
      const dist = Math.sqrt(dx * dx + dz * dz);
      if (dist > 0.1) {
        ai.vel.x = (dx / dist) * AI_NORMAL_SPEED * 0.7;
        ai.vel.z = (dz / dist) * AI_NORMAL_SPEED * 0.7;
      } else {
        ai.vel = { x: 0, y: 0, z: 0 };
      }
    }
  } else {
    // 3. Ball is in flight
    ai.isRushing = false; // can't rush while ball is in flight

    // Predict landing spot or head towards ball
    // If ball is moving towards AI side or already on AI side
    const isBallMovingToAi = swapped ? ball.vel.z > -2.0 : ball.vel.z < 2.0;
    if (isBallMovingToAi || isBallOnAiSide) {
      ai.state = 'track';

      // Advanced prediction: target is where ball is, plus slight adjustment for velocity
      // Adds slight hesitation/randomness so AI feels human
      const predictionOffset = Math.sin(Date.now() / 200) * 0.2;
      const targetX = ball.pos.x + predictionOffset;
      // AI positions slightly behind the ball to hit it forward
      const targetZ = ball.pos.z + (swapped ? 0.4 : -0.4);

      const dx = targetX - ai.pos.x;
      const dz = targetZ - ai.pos.z;
      const dist = Math.sqrt(dx * dx + dz * dz);

      if (dist > 0.2) {
        ai.vel.x = (dx / dist) * AI_NORMAL_SPEED;
        ai.vel.z = (dz / dist) * AI_NORMAL_SPEED;
      } else {
        ai.vel = { x: 0, y: 0, z: 0 };
      }

      // If ball is high and tracking on AI side, AI jumps occasionally!
      const isBallOnAiSideZ = swapped ? (ball.pos.z > 0) : (ball.pos.z < 0);
      if (ball.pos.y > 1.3 && ai.pos.y === 0 && isBallOnAiSideZ && Math.random() < 0.05) {
        ai.vel.y = 6.0; // Trigger Jump
        ai.pos.y = 0.01;
      }

      // Attempt to hit or catch the ball when in reach (offset by jump height)
      const handDistX = Math.abs(ball.pos.x - ai.pos.x);
      const handDistZ = Math.abs(ball.pos.z - ai.pos.z);
      const handDistY = Math.abs(ball.pos.y - (1.2 + ai.pos.y));

      const isBallReachableOnAiSide = swapped ? (ball.pos.z > 0) : (ball.pos.z < 0);

      if (handDistX < 1.2 && handDistZ < 1.2 && handDistY < 1.2 && isBallReachableOnAiSide) {
        const isIncomingFromPlayer = ball.lastTouch === 'player';
        const isReceiveSituation = isIncomingFromPlayer && ball.pos.y < 2.2;

        // AI receives (shift-style catch) when ball comes from player — catch into dribble
        if (isReceiveSituation && !ball.wasLowHit) {
          ball.owner = 'ai';
          ai.isDribbling = true;
          ai.isCharging = false;
          ai.charge = 0;
          ai.dribbleTimer = 0.6 + Math.random() * 0.5;
          ai.vel = { x: 0, y: 0, z: 0 };
          ai.state = 'dribble';
        } else if (Math.random() < 0.35 && !ball.wasLowHit) {
          ball.owner = 'ai';
          ai.isDribbling = true;
          ai.dribbleTimer = 0.4 + Math.random() * 0.4;
          ai.vel = { x: 0, y: 0, z: 0 };
        } else {
          // Smash opportunity: if ball is high, smash it!
          const isHighBall = ball.pos.y > 1.4;
          if (isHighBall && Math.random() < 0.85) {
            // Smash downward at extremely high speed
            const targetX = (Math.random() - 0.5) * 6;
            const targetZOffset = 1.0 + Math.random() * 4.0; // short/medium fast strike
            const targetZ = swapped ? -targetZOffset : targetZOffset;
            physics.hitBall('ai', 0.95, { x: targetX, y: 0, z: targetZ });
            // Add extra downward gravity in physics on hit
            ball.vel.y = -7.5;
          } else {
            // Normal hit
            const targetX = (Math.random() - 0.5) * 6;
            const targetZOffset = 2.0 + Math.random() * 7.0;
            const targetZ = swapped ? -targetZOffset : targetZOffset;
            const charge = 0.45 + Math.random() * 0.4;
            physics.hitBall('ai', charge, { x: targetX, y: 0, z: targetZ });
          }
          ai.state = 'idle';
          ai.vel = { x: 0, y: 0, z: 0 };
        }
      }
    } else {
      // Ball is going away, return to safe center-back position
      ai.state = 'idle';
      const targetX = 0;
      const targetZ = swapped ? 6.0 : -6.0;

      const dx = targetX - ai.pos.x;
      const dz = targetZ - ai.pos.z;
      const dist = Math.sqrt(dx * dx + dz * dz);

      if (dist > 0.3) {
        ai.vel.x = (dx / dist) * AI_NORMAL_SPEED * 0.7;
        ai.vel.z = (dz / dist) * AI_NORMAL_SPEED * 0.7;
      } else {
        ai.vel = { x: 0, y: 0, z: 0 };
      }
    }
  }

  // Update target aiming point for AI hands
  ai.targetPos = { x: ball.pos.x, y: ball.pos.y, z: ball.pos.z };
}
