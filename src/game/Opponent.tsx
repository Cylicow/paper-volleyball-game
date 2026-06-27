import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PhysicsEngine } from './physics';
import { useMatchStore } from './store';

interface OpponentProps {
  physics: PhysicsEngine;
}

export default function Opponent({ physics }: OpponentProps) {
  const groupRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);
  const torsoRef = useRef<THREE.Group>(null);

  const currentRotation = useRef(Math.PI);

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    const ai = physics.ai;
    const b = physics.ball;

    groupRef.current.position.set(ai.pos.x, ai.pos.y, ai.pos.z);

    const dx = b.pos.x - ai.pos.x;
    const dz = b.pos.z - ai.pos.z;
    const swapped = useMatchStore.getState().swappedSides;
    let targetRotation = swapped ? 0 : Math.PI;

    if (Math.abs(dx) > 0.1 || Math.abs(dz) > 0.1) {
      targetRotation = Math.atan2(dx, dz);
    }

    const rotationSpeed = 12.0;
    let diff = targetRotation - currentRotation.current;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    currentRotation.current += diff * Math.min(1.0, delta * rotationSpeed);
    groupRef.current.rotation.y = currentRotation.current;

    const t = state.clock.getElapsedTime();
    const lastPointWinner = useMatchStore.getState().lastPointWinner;
    const phase = useMatchStore.getState().phase;
    const isCelebratingPoint = phase === 'serve' && lastPointWinner !== null;

    if (isCelebratingPoint) {
      if (lastPointWinner === 'ai') {
        if (torsoRef.current) {
          torsoRef.current.position.y = 0.9 + Math.abs(Math.sin(t * 15)) * 0.25;
          torsoRef.current.rotation.x = Math.sin(t * 10) * 0.1;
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
        }
        if (leftArmRef.current) leftArmRef.current.rotation.x = 0.15;
        if (rightArmRef.current) rightArmRef.current.rotation.x = 0.15;
        if (leftLegRef.current) leftLegRef.current.rotation.x = 0;
        if (rightLegRef.current) rightLegRef.current.rotation.x = 0;
      }
      return;
    }

    if (physics.ai.stunTimer > 0) {
      if (torsoRef.current) {
        torsoRef.current.position.y = 0.8 + Math.abs(Math.sin(t * 12)) * 0.15;
        torsoRef.current.rotation.x = 0.5;
        torsoRef.current.rotation.z = Math.sin(t * 15) * 0.2;
        torsoRef.current.scale.set(1.1, 0.8, 1.1);
      }
      if (leftArmRef.current) leftArmRef.current.rotation.x = Math.sin(t * 20) * 0.8;
      if (rightArmRef.current) rightArmRef.current.rotation.x = -Math.sin(t * 20) * 0.8;
      if (leftLegRef.current) leftLegRef.current.rotation.x = Math.sin(t * 20) * 0.5;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -Math.sin(t * 20) * 0.5;
      groupRef.current.rotation.y = t * 15;
      return;
    }

    if (torsoRef.current) {
      torsoRef.current.scale.set(1, 1, 1);
      torsoRef.current.rotation.z = 0;
    }

    const speed = Math.sqrt(ai.vel.x * ai.vel.x + ai.vel.z * ai.vel.z);
    const isMoving = speed > 0.1;

    if (ai.isRushing) {
      const rushFreq = 30;
      const rushAmp = 0.85;
      if (leftLegRef.current) leftLegRef.current.rotation.x = Math.sin(t * rushFreq) * rushAmp;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -Math.sin(t * rushFreq) * rushAmp;
      if (torsoRef.current) {
        torsoRef.current.position.y = 0.9 + Math.abs(Math.sin(t * rushFreq)) * 0.12;
        torsoRef.current.rotation.x = 0.55;
      }
      if (leftArmRef.current) leftArmRef.current.rotation.x = Math.sin(t * rushFreq) * 0.9;
      if (rightArmRef.current) rightArmRef.current.rotation.x = -Math.sin(t * rushFreq) * 0.9;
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
      }
    } else {
      if (leftLegRef.current) leftLegRef.current.rotation.x = 0;
      if (rightLegRef.current) rightLegRef.current.rotation.x = 0;
      if (torsoRef.current) {
        torsoRef.current.position.y = 0.9;
        torsoRef.current.rotation.x = 0;
      }
    }

    if (ai.isCharging) {
      if (rightArmRef.current) {
        rightArmRef.current.rotation.x = -Math.PI / 2.2 - ai.charge * 0.35;
        rightArmRef.current.rotation.z = 0.12;
      }
      if (leftArmRef.current) {
        leftArmRef.current.rotation.x = 0.35 + ai.charge * 0.2;
        leftArmRef.current.rotation.z = -0.25;
      }
    } else if (ai.isDribbling) {
      const dribbleAmt = Math.sin(t * 14) * 0.55;
      if (rightArmRef.current) {
        rightArmRef.current.rotation.x = -0.15 + dribbleAmt;
        rightArmRef.current.rotation.z = 0.08;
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

  const skinColor = '#ecd1be';
  const hairColor = '#e1b941';
  const jerseyColor = '#14b8a6';
  const shortsColor = '#1e293b';
  const sockColor = '#ffffff';
  const shoeColor = '#0f172a';

  return (
    <group ref={groupRef}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[0.32, 0.36, 32]} />
        <meshBasicMaterial color={jerseyColor} transparent opacity={0.6} />
      </mesh>

      {physics.ai.isRushing && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[0.08, 0.32, 32]} />
          <meshBasicMaterial color="#e0f2fe" transparent opacity={0.55} />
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
