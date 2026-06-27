export type GamePhase = 'menu' | 'toss' | 'serve' | 'rally' | 'over';

export interface Score {
  player: number;
  ai: number;
}

export interface Vector3D {
  x: number;
  y: number;
  z: number;
}

export interface PlayerState {
  pos: Vector3D;
  vel: Vector3D;
  handPos: Vector3D; // Where hands are aiming
  charge: number; // 0 to 1 power charge
  isCharging: boolean;
  isDribbling: boolean;
  dribbleTimer: number; // 2.0s timer
  isRushing: boolean;
  isSmashing: boolean;
  smashPower: number;
  smashAngle: number;
  isServeTossing: boolean;
  faceMouse?: boolean;
}

export interface BallState {
  pos: Vector3D;
  vel: Vector3D;
  owner: 'player' | 'ai' | null;
  lastTouch: 'player' | 'ai' | null;
}
