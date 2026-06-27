import { Vector3D } from '../types';
import { useMatchStore } from './store';

export const COURT_WIDTH = 4; // x from -4 to 4
export const COURT_LENGTH = 10; // z from -10 to 10
export const WAIST_HEIGHT = 0.4; // Highly forgiving since we're in a classroom!
export const BALL_RADIUS = 0.18; // Smaller ball as requested!
export const NET_HEIGHT = 0.0; // Flat painted line on the floor instead of a net!

export class PhysicsEngine {
  ball = {
    pos: { x: 0, y: 4, z: 0 } as Vector3D,
    vel: { x: 0, y: 0, z: 0 } as Vector3D,
    radius: BALL_RADIUS,
    owner: null as 'player' | 'ai' | null,
    lastTouch: null as 'player' | 'ai' | null,
    lastTouchHeight: 1.5,
    lastTouchPos: { x: 0, y: 0, z: 0 } as Vector3D,
    wasLowHit: false,
  };

  player = {
    pos: { x: 0, y: 0, z: 5 } as Vector3D,
    vel: { x: 0, y: 0, z: 0 } as Vector3D,
    handPos: { x: 0, y: 1.2, z: 4.5 } as Vector3D,
    charge: 0,
    isCharging: false,
    isDribbling: false,
    dribbleTimer: 2.0,
    isRushing: false,
    isSmashing: false,
    smashPower: 0,
    smashAngle: 0,
    isServeTossing: false,
    faceMouse: false,
    isKeyboardMode: false,
    width: 0.8,
    depth: 0.8,
  };

  ai = {
    pos: { x: 0, y: 0, z: -5 } as Vector3D,
    vel: { x: 0, y: 0, z: 0 } as Vector3D,
    handPos: { x: 0, y: 1.2, z: -4.5 } as Vector3D,
    charge: 0,
    isCharging: false,
    isDribbling: false,
    dribbleTimer: 2.0,
    isRushing: false,
    width: 0.8,
    depth: 0.8,
    state: 'idle' as 'idle' | 'track' | 'dribble' | 'charge' | 'rush',
    targetPos: { x: 0, y: 0, z: -5 } as Vector3D,
    stunTimer: 0,
  };

  aimPoint = { x: 0, y: 0, z: -3 } as Vector3D; // Player mouse aim

  // Shift Receive Timing Bar State
  timingBarActive = false;
  timingProgress = 0; // 0 to 100
  timingDirection = 1; // 1 or -1
  timingFeedback = null as 'perfect' | 'good' | 'early' | 'late' | null;
  timingFeedbackTimer = 0;

  celebrationTimer = 0; // Tracks post-point celebration duration

  gravity = 6.2; // Extra floaty and slower falling rate for extremely comfortable reaction time
  drag = 0.28; // Increased drag to gradually slow down horizontal velocity and make flight smooth and cozy
  bounce = 0.52; // Controlled rebound for smooth gameplay pacing

  constructor() {
    this.resetBall('player');
  }

  teleportToHomePositions() {
    const swapped = useMatchStore.getState().swappedSides;
    this.player.pos = { x: 0, y: 0, z: swapped ? -5 : 5 };
    this.ai.pos = { x: 0, y: 0, z: swapped ? 5 : -5 };
    this.player.vel = { x: 0, y: 0, z: 0 };
    this.ai.vel = { x: 0, y: 0, z: 0 };
  }

  resetBall(servingTeam: 'player' | 'ai') {
    const lastWinner = useMatchStore.getState().lastPointWinner;
    
    if (lastWinner !== null) {
      // Awarded point, trigger celebration timer first!
      this.celebrationTimer = 2.4; // Celebrate for 2.4s
      this.ball.owner = servingTeam;
      this.ball.lastTouch = null;
      this.ball.vel = { x: 0, y: 0, z: 0 };
      this.ball.wasLowHit = false;

      // Lock ball to the home position of the server (where they will eventually return)
      const swapped = useMatchStore.getState().swappedSides;
      const serverZ = servingTeam === 'player' ? (swapped ? -5 : 5) : (swapped ? 5 : -5);
      const zOffset = servingTeam === 'player' ? (swapped ? 0.6 : -0.6) : (swapped ? -0.6 : 0.6);
      this.ball.pos = { x: 0, y: 1.2, z: serverZ + zOffset };

      // Stop ongoing movement and charges
      this.player.isDribbling = false;
      this.player.isCharging = false;
      this.player.charge = 0;
      this.player.isServeTossing = false;
      this.ai.isDribbling = false;
      this.ai.isCharging = false;
      this.ai.charge = 0;
    } else {
      // Standard setup
      this.teleportToHomePositions();
      this.ball.owner = servingTeam;
      this.ball.lastTouch = null;
      this.ball.vel = { x: 0, y: 0, z: 0 };
      this.ball.wasLowHit = false;

      const swapped = useMatchStore.getState().swappedSides;

      if (servingTeam === 'player') {
        const zOffset = swapped ? 0.6 : -0.6;
        this.ball.pos = { x: this.player.pos.x, y: 1.2, z: this.player.pos.z + zOffset };
        this.player.isDribbling = false;
        this.player.isCharging = false;
        this.player.charge = 0;
      } else {
        const zOffset = swapped ? -0.6 : 0.6;
        this.ball.pos = { x: this.ai.pos.x, y: 1.2, z: this.ai.pos.z + zOffset };
        this.ai.isDribbling = false;
        this.ai.isCharging = false;
        this.ai.charge = 0;
      }
    }
  }

  // Handle a direct hit of the ball
  hitBall(hitter: 'player' | 'ai', power: number, target: Vector3D) {
    const isServe = useMatchStore.getState().phase === 'serve';
    this.ball.owner = null;
    this.ball.lastTouch = hitter;
    this.ball.lastTouchHeight = this.ball.pos.y;
    this.ball.lastTouchPos = { ...this.ball.pos };

    // Highly forgiving waist hit checking in classroom setting
    const isInOpponentCamp =
      (hitter === 'player' && (useMatchStore.getState().swappedSides ? this.player.pos.z < 0 : this.player.pos.z > 0)) ||
      (hitter === 'ai' && (useMatchStore.getState().swappedSides ? this.ai.pos.z > 0 : this.ai.pos.z < 0));

    if (!isServe && !isInOpponentCamp && this.ball.pos.y < WAIST_HEIGHT) {
      this.ball.wasLowHit = true;
    } else {
      this.ball.wasLowHit = false;
    }

    // Calculate trajectory vector
    const dx = target.x - this.ball.pos.x;
    const dz = target.z - this.ball.pos.z;
    const distance = Math.sqrt(dx * dx + dz * dz);
    
    // Serve-specific flight: guarantee horizontal speed so it comfortably crosses the net,
    // and floats gracefully with our slower gravity!
    const speed = isServe ? (5.4 + power * 3.0) : (2.8 + power * 4.2);
    const vy = isServe ? (5.5 + (power * 1.6)) : (2.5 + (distance * 0.16) + (power * 1.2));

    // Normalize horizontal direction and scale
    const angle = Math.atan2(dz, dx);
    const vx = Math.cos(angle) * speed;
    const vz = Math.sin(angle) * speed;

    this.ball.vel = { x: vx, y: vy, z: vz };

    // Transition from serve phase to rally phase on any serve hit
    if (useMatchStore.getState().phase === 'serve') {
      useMatchStore.getState().setPhase('rally');
    }
  }

  // Custom Physics Update Loop
  update(dt: number, onPointAwarded: (winner: 'player' | 'ai', reason: string) => void) {
    if (dt > 0.1) dt = 0.1; // Caps dt to prevent tunnel bugs

    if (this.timingFeedbackTimer > 0) {
      this.timingFeedbackTimer -= dt;
      if (this.timingFeedbackTimer <= 0) {
        this.timingFeedback = null;
      }
    }

    // Update celebration timer and smooth returning of players to starting position
    if (this.celebrationTimer > 0) {
      this.celebrationTimer -= dt;

      const swapped = useMatchStore.getState().swappedSides;
      const pHomeZ = swapped ? -5 : 5;
      const aHomeZ = swapped ? 5 : -5;

      // Start smoothly returning during the latter part of celebration
      if (this.celebrationTimer <= 1.0) {
        const p = this.player;
        const a = this.ai;

        // Smoothly interpolate positions back to standard serve positions
        p.pos.x += (0 - p.pos.x) * dt * 7;
        p.pos.y += (0 - p.pos.y) * dt * 7;
        p.pos.z += (pHomeZ - p.pos.z) * dt * 7;
        p.vel = { x: 0, y: 0, z: 0 };

        a.pos.x += (0 - a.pos.x) * dt * 7;
        a.pos.y += (0 - a.pos.y) * dt * 7;
        a.pos.z += (aHomeZ - a.pos.z) * dt * 7;
        a.vel = { x: 0, y: 0, z: 0 };
      }

      if (this.celebrationTimer <= 0) {
        this.celebrationTimer = 0;
        this.teleportToHomePositions();
        // Clear lastPointWinner to complete celebration phase
        useMatchStore.setState({ lastPointWinner: null });
      }
    }

    const swapped = useMatchStore.getState().swappedSides;
    const phase = useMatchStore.getState().phase;
    const serveTurn = useMatchStore.getState().serveTurn;

    // 1. UPDATE PLAYER POSITION
    const p = this.player;

    if (phase === 'serve' && serveTurn === 'player') {
      // Lock position for initial serve only
      p.pos.x = 0;
      p.pos.y = 0;
      p.pos.z = swapped ? -5 : 5;
      p.vel = { x: 0, y: 0, z: 0 };
    } else {
      p.pos.x += p.vel.x * dt;
      p.pos.z += p.vel.z * dt;

      // Handle Player Jump gravity
      if (p.pos.y > 0 || p.vel.y !== 0) {
        p.vel.y -= 16.0 * dt; // Gravity pulling player down
        p.pos.y += p.vel.y * dt;
        if (p.pos.y <= 0) {
          p.pos.y = 0;
          p.vel.y = 0;
        }
      }

      // Constrain player bounds based on side swapping (crossing the center line is fully allowed!)
      const finalPlayerMinZ = -COURT_LENGTH;
      const finalPlayerMaxZ = COURT_LENGTH;

      p.pos.x = Math.max(-COURT_WIDTH, Math.min(COURT_WIDTH, p.pos.x));
      p.pos.z = Math.max(finalPlayerMinZ, Math.min(finalPlayerMaxZ, p.pos.z));
    }

    // Hands follow the cursor aiming point smoothly, offset by jump height
    p.handPos.x = p.pos.x + (this.aimPoint.x - p.pos.x) * 0.35;
    p.handPos.z = p.pos.z + (this.aimPoint.z - p.pos.z) * 0.35;
    p.handPos.y = p.pos.y + Math.max(0.6, Math.min(2.3, this.aimPoint.y));

    // 2. UPDATE AI POSITION
    const a = this.ai;

    if (phase === 'serve' && serveTurn === 'ai') {
      // Lock position for AI initial serve
      a.pos.x = 0;
      a.pos.y = 0;
      a.pos.z = swapped ? 5 : -5;
      a.vel = { x: 0, y: 0, z: 0 };
    } else {
      a.pos.x += a.vel.x * dt;
      a.pos.z += a.vel.z * dt;

      // Handle AI Jump gravity
      if (a.pos.y > 0 || a.vel.y !== 0) {
        a.vel.y -= 16.0 * dt;
        a.pos.y += a.vel.y * dt;
        if (a.pos.y <= 0) {
          a.pos.y = 0;
          a.vel.y = 0;
        }
      }

      // Constrain AI bounds based on side swapping
      const aiMinZ = swapped ? 0.2 : -COURT_LENGTH;
      const aiMaxZ = swapped ? COURT_LENGTH : -0.2;
      const finalAiMinZ = a.isRushing ? -COURT_LENGTH : aiMinZ;
      const finalAiMaxZ = a.isRushing ? COURT_LENGTH : aiMaxZ;

      a.pos.x = Math.max(-COURT_WIDTH, Math.min(COURT_WIDTH, a.pos.x));
      a.pos.z = Math.max(finalAiMinZ, Math.min(finalAiMaxZ, a.pos.z));
    }

    // Smooth AI hands, offset by jump height
    a.handPos.x = a.pos.x + (a.targetPos.x - a.pos.x) * 0.35;
    a.handPos.z = a.pos.z + (a.targetPos.z - a.pos.z) * 0.35;
    a.handPos.y = a.pos.y + 1.1;

    // 3. UPDATE BALL PHYSICS
    const b = this.ball;
    if (b.owner === 'player') {
      // Ball is held/dribbled by player
      b.pos.x = p.pos.x;
      // Dribbling visual: up and down bouncing relative to player
      if (p.isDribbling) {
        p.dribbleTimer -= dt;
        b.pos.y = p.pos.y + 0.5 + Math.abs(Math.sin(p.dribbleTimer * 6.5)) * 0.5;
        b.pos.z = p.pos.z + (swapped ? 0.5 : -0.5);

        if (p.dribbleTimer <= 0) {
          // Double bounce failed, drop ball!
          p.isDribbling = false;
          b.owner = null;
          b.pos.y = p.pos.y + 0.8;
          b.vel = { x: 0, y: -2, z: 0 };
          onPointAwarded('ai', 'Dribble timer expired! Ball was dropped.');
          return;
        }
      } else {
        // Holding before serving or throwing
        b.pos.y = p.pos.y + 1.2;
        b.pos.z = p.pos.z + (swapped ? 0.5 : -0.5);
      }
      b.vel = { x: 0, y: 0, z: 0 };
    } else if (b.owner === 'ai') {
      // Ball is held/dribbled by AI
      b.pos.x = a.pos.x;
      if (a.isDribbling) {
        a.dribbleTimer -= dt;
        // Make the bounce animation much slower and smoother
        b.pos.y = a.pos.y + 0.5 + Math.abs(Math.sin(a.dribbleTimer * 4.2)) * 0.6;
        b.pos.z = a.pos.z + (swapped ? -0.5 : 0.5);
      } else {
        b.pos.y = a.pos.y + 1.2;
        b.pos.z = a.pos.z + (swapped ? -0.5 : 0.5);
      }
      b.vel = { x: 0, y: 0, z: 0 };
    } else {
      // Ball is in flight
      const isWaitingForServe =
        phase === 'serve' &&
        b.lastTouch === null &&
        Math.abs(b.vel.x) + Math.abs(b.vel.y) + Math.abs(b.vel.z) < 0.05;

      if (isWaitingForServe) {
        // Prevent gravity, make the ball hover nicely at its serve position waiting for input!
        b.vel = { x: 0, y: 0, z: 0 };
        b.pos.x = 0;
        // Hover gently up and down
        const time = (typeof window !== 'undefined' ? window.performance.now() * 0.003 : 0);
        b.pos.y = 1.4 + Math.sin(time) * 0.12;
        b.pos.z = serveTurn === 'player' ? (swapped ? -5 : 5) : (swapped ? 5 : -5);
      } else {
        b.pos.x += b.vel.x * dt;
        b.pos.y += b.vel.y * dt;
        b.pos.z += b.vel.z * dt;

        // Apply gravity and drag
        b.vel.y -= this.gravity * dt;
        b.vel.x *= (1 - this.drag * dt);
        b.vel.y *= (1 - this.drag * dt);
        b.vel.z *= (1 - this.drag * dt);
      }

      // Rebounds off back shelves and walls (Z limit)
      if (b.pos.z > COURT_LENGTH) {
        b.pos.z = COURT_LENGTH;
        b.vel.z = -Math.abs(b.vel.z) * this.bounce;
        b.vel.x *= 0.9; // some friction
      } else if (b.pos.z < -COURT_LENGTH) {
        b.pos.z = -COURT_LENGTH;
        b.vel.z = Math.abs(b.vel.z) * this.bounce;
        b.vel.x *= 0.9;
      }

      // Rebounds off left and right walls (makes game fully self-contained)
      if (b.pos.x > COURT_WIDTH) {
        b.pos.x = COURT_WIDTH;
        b.vel.x = -Math.abs(b.vel.x) * this.bounce;
      } else if (b.pos.x < -COURT_WIDTH) {
        b.pos.x = -COURT_WIDTH;
        b.vel.x = Math.abs(b.vel.x) * this.bounce;
      }

      // No high net barrier collision anymore - it's a flat white painted line on the floor!
      // This is perfect!

      // Floor hit check
      if (b.pos.y <= b.radius) {
        b.pos.y = b.radius;
        b.vel = { x: 0, y: 0, z: 0 };

        // Award Point Rules:
        const wasOut = Math.abs(b.pos.x) > COURT_WIDTH - 0.2 || Math.abs(b.pos.z) > COURT_LENGTH - 0.2;

        if (wasOut) {
          if (b.lastTouch === 'player') {
            onPointAwarded('ai', 'Out! Ball went out of bounds from Player.');
          } else if (b.lastTouch === 'ai') {
            onPointAwarded('player', 'Out! Ball went out of bounds from AI.');
          } else {
            // No touch: standard court side
            if (b.pos.z > 0) {
              onPointAwarded(swapped ? 'player' : 'ai', swapped ? 'Out of bounds on AI side.' : 'Out of bounds on Player side.');
            } else {
              onPointAwarded(swapped ? 'ai' : 'player', swapped ? 'Out of bounds on Player side.' : 'Out of bounds on AI side.');
            }
          }
        } else {
          // Ball hit inside court!
          if (b.wasLowHit) {
            if (b.lastTouch === 'player') {
              onPointAwarded('ai', 'Fault! Ball was hit below waist height on Player side.');
            } else {
              onPointAwarded('player', 'Fault! Ball was hit below waist height on AI side.');
            }
          } else {
            // Standard inside-court point
            if (b.pos.z > 0) {
              onPointAwarded(swapped ? 'player' : 'ai', swapped ? 'Point! Ball hit the floor on AI side.' : 'Point! Ball hit the floor on Player side.');
            } else {
              onPointAwarded(swapped ? 'ai' : 'player', swapped ? 'Point! Ball hit the floor on Player side.' : 'Point! Ball hit the floor on AI side.');
            }
          }
        }
      }
    }
  }

  // Punch ball when rushing
  punchBall(puncher: 'player' | 'ai') {
    const b = this.ball;
    const target = puncher === 'player' ? this.player : this.ai;
    const opponent = puncher === 'player' ? this.ai : this.player;

    const dx = b.pos.x - target.pos.x;
    const dy = b.pos.y - (target.pos.y + 1.2);
    const dz = b.pos.z - target.pos.z;
    const distToBall = Math.sqrt(dx * dx + dy * dy + dz * dz);

    const isNearOpponent = Math.sqrt(
      Math.pow(target.pos.x - opponent.pos.x, 2) +
      Math.pow(target.pos.z - opponent.pos.z, 2)
    ) < 1.6;

    // We can punch if:
    // 1. The opponent owns/dribbles the ball (steal/disrupt)
    // 2. The ball is unowned but we are very close to it (intercept in mid-air/on bounce)
    // 3. Or the opponent is near us, and we punch the ball away from them
    const canPunch = 
      b.owner === (puncher === 'player' ? 'ai' : 'player') ||
      (!b.owner && distToBall < 2.0) ||
      (b.owner === null && isNearOpponent && distToBall < 2.8);

    if (canPunch) {
      // Release possession and fly it
      b.owner = null;
      b.lastTouch = puncher;
      b.wasLowHit = false;

      // Knock the ball loose towards the opponent's back wall
      const swapped = useMatchStore.getState().swappedSides;
      const baseDir = puncher === 'player' ? -1 : 1;
      const dir = swapped ? -baseDir : baseDir;

      b.vel = {
        x: (Math.random() - 0.5) * 8,
        y: 6 + Math.random() * 4,
        z: dir * (10 + Math.random() * 5),
      };
      return true;
    }
    return false;
  }
}
