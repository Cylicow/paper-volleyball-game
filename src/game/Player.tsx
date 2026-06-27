import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PhysicsEngine } from './physics';
import { useMatchStore, CHARACTERS } from './store';

interface PlayerProps {
  physics: PhysicsEngine;
}

export default function Player({ physics }: PlayerProps) {
  const groupRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);
  const torsoRef = useRef<THREE.Group>(null);

  const currentRotation = useRef(0);
  const lastIsCharging = useRef(false);
  const lastIsSmashing = useRef(false);
  const swingFollowThrough = useRef(0);
  const smashFollowThrough = useRef(0);

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    const p = physics.player;
    const b = physics.ball;

    groupRef.current.position.set(p.pos.x, p.pos.y, p.pos.z);

    const swapped = useMatchStore.getState().swappedSides;
    let targetRotation = swapped ? Math.PI : 0;

    if (p.faceMouse) {
      const adx = physics.aimPoint.x - p.pos.x;
      const adz = physics.aimPoint.z - p.pos.z;
      if (Math.abs(adx) > 0.1 || Math.abs(adz) > 0.1) {
        targetRotation = Math.atan2(adx, adz);
      }
    } else {
      const dx = b.pos.x - p.pos.x;
      const dz = b.pos.z - p.pos.z;
      if (Math.abs(dx) > 0.1 || Math.abs(dz) > 0.1) {
        targetRotation = Math.atan2(dx, dz);
      }
    }

    const rotationSpeed = 12.0;
    let diff = targetRotation - currentRotation.current;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    currentRotation.current += diff * Math.min(1.0, delta * rotationSpeed);

    if (smashFollowThrough.current <= 0) {
      groupRef.current.rotation.y = currentRotation.current;
    }

    if (swingFollowThrough.current > 0) {
      swingFollowThrough.current -= delta;
      if (swingFollowThrough.current < 0) swingFollowThrough.current = 0;
    }
    if (smashFollowThrough.current > 0) {
      smashFollowThrough.current -= delta;
      if (smashFollowThrough.current < 0) smashFollowThrough.current = 0;
    }

    if (lastIsCharging.current && !p.isCharging) {
      swingFollowThrough.current = 0.4;
    }
    if (lastIsSmashing.current && !p.isSmashing) {
      smashFollowThrough.current = 0.5;
    }

    lastIsCharging.current = p.isCharging;
    lastIsSmashing.current = p.isSmashing;

    const t = state.clock.getElapsedTime();
    const lastPointWinner = useMatchStore.getState().lastPointWinner;
    const phase = useMatchStore.getState().phase;
    const isCelebratingPoint = phase === 'serve' && lastPointWinner !== null;

    if (isCelebratingPoint) {
      if (lastPointWinner === 'player') {
        if (torsoRef.current) {
          torsoRef.current.position.y = 0.9 + Math.abs(Math.sin(t * 15)) * 0.25;
          torsoRef.current.rotation.x = Math.sin(t * 10) * 0.1;
          torsoRef.current.scale.set(1, 1, 1);
        }
        if (leftArmRef.current) leftArmRef.current.rotation.x = -Math.PI / 1.1 + Math.sin(t * 18) * 0.4;
        if (rightArmRef.current) rightArmRef.current.rotation.x = -Math.PI / 1.1 + Math.cos(t * 18) * 0.4;
        if (leftLegRef.current) leftLegRef.current.rotation.x = Math.sin(t * 15) * 0.3;
        if (rightLegRef.current) rightLegRef.current.rotation.x = -Math.sin(t * 15) * 0.3;
        groupRef.current.rotation.y = t * 4.5;
      } else {
        if (torsoRef.current) {
          torsoRef.current.position.y = 0.85;
          torsoRef.current.rotation.x = 0.35;
          torsoRef.current.scale.set(1, 1, 1);
        }
        if (leftArmRef.current) leftArmRef.current.rotation.x = 0.15;
        if (rightArmRef.current) rightArmRef.current.rotation.x = 0.15;
        if (leftLegRef.current) leftLegRef.current.rotation.x = 0;
        if (rightLegRef.current) rightLegRef.current.rotation.x = 0;
      }
      return;
    }

    const speed = Math.sqrt(p.vel.x * p.vel.x + p.vel.z * p.vel.z);
    const isMoving = speed > 0.1;

    // --- RUSH SPRINT ANIMATION (high priority) ---
    if (p.isRushing) {
      const rushFreq = 30;
      const rushAmp = 0.85;
      if (leftLegRef.current) leftLegRef.current.rotation.x = Math.sin(t * rushFreq) * rushAmp;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -Math.sin(t * rushFreq) * rushAmp;
      if (torsoRef.current) {
        torsoRef.current.position.y = 0.9 + Math.abs(Math.sin(t * rushFreq)) * 0.12;
        torsoRef.current.rotation.x = 0.55;
        torsoRef.current.scale.set(1, 0.92, 1);
      }
      // Arms pump aggressively while sprinting
      if (leftArmRef.current) leftArmRef.current.rotation.x = Math.sin(t * rushFreq) * 0.9;
      if (rightArmRef.current) rightArmRef.current.rotation.x = -Math.sin(t * rushFreq) * 0.9;
      if (leftArmRef.current) leftArmRef.current.rotation.z = 0.15;
      if (rightArmRef.current) rightArmRef.current.rotation.z = -0.15;
      return;
    }

    const swingFreq = 14;
    const swingAmp = 0.45;

    if (isMoving) {
      if (leftLegRef.current) leftLegRef.current.rotation.x = Math.sin(t * swingFreq) * swingAmp;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -Math.sin(t * swingFreq) * swingAmp;
      if (torsoRef.current) {
        torsoRef.current.position.y = 0.9 + Math.abs(Math.sin(t * swingFreq)) * 0.08;
        torsoRef.current.rotation.x = 0.05;
        torsoRef.current.scale.set(1, 1, 1);
      }
    } else {
      if (leftLegRef.current) leftLegRef.current.rotation.x = 0;
      if (rightLegRef.current) rightLegRef.current.rotation.x = 0;
      if (torsoRef.current) {
        torsoRef.current.position.y = 0.9;
        torsoRef.current.rotation.x = 0;
        torsoRef.current.scale.set(1, 1, 1);
      }
    }

    // Reset arm Z rotation unless overridden below
    if (leftArmRef.current) leftArmRef.current.rotation.z = 0;
    if (rightArmRef.current) rightArmRef.current.rotation.z = 0;

    if (p.isSmashing) {
      if (torsoRef.current) {
        torsoRef.current.scale.set(0.95, 0.72, 0.95);
        torsoRef.current.position.y = 0.68;
      }
      const armAngle = -Math.PI / 0.85 - p.smashPower * 0.4;
      if (rightArmRef.current) rightArmRef.current.rotation.x = armAngle;
      if (leftArmRef.current) leftArmRef.current.rotation.x = 0.2;
    } else if (p.isServeTossing) {
      // Tennis serve toss — right arm raised, left arm out for balance
      if (torsoRef.current) {
        torsoRef.current.rotation.x = -0.12;
        torsoRef.current.position.y = 0.92;
      }
      if (rightArmRef.current) {
        rightArmRef.current.rotation.x = -Math.PI / 1.05 - p.charge * 0.15;
        rightArmRef.current.rotation.z = -0.08;
      }
      if (leftArmRef.current) {
        leftArmRef.current.rotation.x = -0.55;
        leftArmRef.current.rotation.z = 0.35;
      }
    } else if (p.isCharging) {
      // Tennis-style wind-up — one hitting arm extended outward
      if (torsoRef.current) {
        torsoRef.current.rotation.x = -p.charge * 0.28;
      }
      if (rightArmRef.current) {
        rightArmRef.current.rotation.x = -Math.PI / 2.2 - p.charge * 0.35;
        rightArmRef.current.rotation.z = -0.12;
      }
      if (leftArmRef.current) {
        leftArmRef.current.rotation.x = 0.35 + p.charge * 0.2;
        leftArmRef.current.rotation.z = 0.25;
      }
    } else if (smashFollowThrough.current > 0) {
      if (groupRef.current) {
        groupRef.current.rotation.y = currentRotation.current + (0.5 - smashFollowThrough.current) * (Math.PI * 2) * 2;
      }
      if (torsoRef.current) {
        torsoRef.current.scale.set(0.82, 1.4, 0.82);
        torsoRef.current.rotation.x = 0.42;
        torsoRef.current.position.y = 1.05;
      }
      if (rightArmRef.current) rightArmRef.current.rotation.x = 1.15;
      if (leftArmRef.current) leftArmRef.current.rotation.x = 0.4;
    } else if (swingFollowThrough.current > 0) {
      if (torsoRef.current) torsoRef.current.rotation.x = 0.35;
      if (rightArmRef.current) rightArmRef.current.rotation.x = 0.82;
      if (leftArmRef.current) leftArmRef.current.rotation.x = 0.15;
    } else if (p.isDribbling) {
      // Single-hand dribble — only the right (dominant) arm bounces
      const dribbleAmt = Math.sin(t * 14) * 0.55;
      if (rightArmRef.current) {
        rightArmRef.current.rotation.x = -0.15 + dribbleAmt;
        rightArmRef.current.rotation.z = -0.08;
      }
      if (leftArmRef.current) leftArmRef.current.rotation.x = -0.2;
    } else if (isMoving) {
      if (leftArmRef.current) leftArmRef.current.rotation.x = -Math.sin(t * swingFreq) * (swingAmp * 0.8);
      if (rightArmRef.current) rightArmRef.current.rotation.x = Math.sin(t * swingFreq) * (swingAmp * 0.8);
    } else {
      if (leftArmRef.current) leftArmRef.current.rotation.x = -0.15;
      if (rightArmRef.current) rightArmRef.current.rotation.x = -0.15;
    }
  });

  const selectedCharacterId = useMatchStore((state) => state.selectedCharacterId);
  const character = CHARACTERS.find((c) => c.id === selectedCharacterId) || CHARACTERS[0];

  const skinColor = character.skinColor;
  const hairColor = character.hairColor;
  const jerseyColor = character.jerseyColor;
  const shortsColor = character.shortsColor;
  const sockColor = '#ffffff';
  const shoeColor = character.shoeColor;

  return (
    <group ref={groupRef}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[0.32, 0.36, 32]} />
        <meshBasicMaterial color={jerseyColor} transparent opacity={0.6} />
      </mesh>

      {physics.player.isRushing && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[0.08, 0.32, 32]} />
          <meshBasicMaterial color="#ffedd5" transparent opacity={0.55} />
        </mesh>
      )}

      <group ref={torsoRef} position={[0, 0.9, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.38, 0.65, 0.26]} />
          <meshStandardMaterial color={jerseyColor} roughness={0.4} />
        </mesh>

        <group position={[0, 0.52, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.32, 0.32, 0.32]} />
            <meshStandardMaterial color={skinColor} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.12, -0.02]} castShadow>
            <boxGeometry args={[0.36, 0.2, 0.36]} />
            <meshStandardMaterial color={hairColor} roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.1, 0.1]}>
            <boxGeometry args={[0.36, 0.1, 0.18]} />
            <meshStandardMaterial color={hairColor} roughness={0.7} />
          </mesh>
          <group position={[0, 0.05, 0.165]}>
            <mesh position={[-0.08, 0, 0.01]}>
              <boxGeometry args={[0.06, 0.06, 0.02]} />
              <meshBasicMaterial color="#000000" />
            </mesh>
            <mesh position={[0.08, 0, 0.01]}>
              <boxGeometry args={[0.06, 0.06, 0.02]} />
              <meshBasicMaterial color="#000000" />
            </mesh>
          </group>
        </group>

        <mesh ref={leftArmRef} position={[-0.28, 0.15, 0]} castShadow>
          <boxGeometry args={[0.1, 0.5, 0.1]} />
          <meshStandardMaterial color={jerseyColor} roughness={0.4} />
          <mesh position={[0, -0.28, 0]}>
            <boxGeometry args={[0.09, 0.09, 0.09]} />
            <meshStandardMaterial color={skinColor} />
          </mesh>
        </mesh>

        <mesh ref={rightArmRef} position={[0.28, 0.15, 0]} castShadow>
          <boxGeometry args={[0.1, 0.5, 0.1]} />
          <meshStandardMaterial color={jerseyColor} roughness={0.4} />
          <mesh position={[0, -0.28, 0]}>
            <boxGeometry args={[0.09, 0.09, 0.09]} />
            <meshStandardMaterial color={skinColor} />
          </mesh>
        </mesh>

        <mesh position={[0, -0.38, 0]} castShadow>
          <boxGeometry args={[0.4, 0.18, 0.28]} />
          <meshStandardMaterial color={shortsColor} roughness={0.5} />
        </mesh>
      </group>

      <mesh ref={leftLegRef} position={[-0.12, 0.24, 0]} castShadow>
        <boxGeometry args={[0.13, 0.48, 0.13]} />
        <meshStandardMaterial color={shortsColor} roughness={0.5} />
        <mesh position={[0, -0.26, 0]}>
          <boxGeometry args={[0.12, 0.22, 0.12]} />
          <meshStandardMaterial color={skinColor} />
        </mesh>
        <mesh position={[0, -0.38, 0]}>
          <boxGeometry args={[0.13, 0.12, 0.13]} />
          <meshStandardMaterial color={sockColor} />
        </mesh>
        <mesh position={[0, -0.46, 0.04]} castShadow>
          <boxGeometry args={[0.15, 0.1, 0.22]} />
          <meshStandardMaterial color={shoeColor} roughness={0.3} />
        </mesh>
      </mesh>

      <mesh ref={rightLegRef} position={[0.12, 0.24, 0]} castShadow>
        <boxGeometry args={[0.13, 0.48, 0.13]} />
        <meshStandardMaterial color={shortsColor} roughness={0.5} />
        <mesh position={[0, -0.26, 0]}>
          <boxGeometry args={[0.12, 0.22, 0.12]} />
          <meshStandardMaterial color={skinColor} />
        </mesh>
        <mesh position={[0, -0.38, 0]}>
          <boxGeometry args={[0.13, 0.12, 0.13]} />
          <meshStandardMaterial color={sockColor} />
        </mesh>
        <mesh position={[0, -0.46, 0.04]} castShadow>
          <boxGeometry args={[0.15, 0.1, 0.22]} />
          <meshStandardMaterial color={shoeColor} roughness={0.3} />
        </mesh>
      </mesh>
    </group>
  );
}
