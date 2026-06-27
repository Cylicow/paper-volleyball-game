import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useMatchStore } from './store';

interface Particle {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rot: THREE.Vector3;
  rotVel: THREE.Vector3;
  color: THREE.Color;
  size: number;
}

export default function Confetti() {
  const lastWinner = useMatchStore((state) => state.lastPointWinner);
  const phase = useMatchStore((state) => state.phase);
  
  const pointsRef = useRef<THREE.Group>(null);
  
  // Create static seed elements whenever the lastWinner changes to reset explosion
  const particles = useMemo(() => {
    if (phase !== 'serve' || !lastWinner) return [];
    
    const list: Particle[] = [];
    const colors = [
      new THREE.Color('#ef4444'), // Red paper
      new THREE.Color('#3b82f6'), // Blue
      new THREE.Color('#eab308'), // Gold
      new THREE.Color('#22c55e'), // Green
      new THREE.Color('#ec4899'), // Pink
      new THREE.Color('#ffffff'), // White classroom paper scrap
    ];
    
    // Spawn 80 celebration scraps
    for (let i = 0; i < 80; i++) {
      // Spawn near the floor on the scoring team's side
      const startZ = (lastWinner === 'player' ? 3 : -3) + (Math.random() - 0.5) * 2;
      const startX = (Math.random() - 0.5) * 5;
      
      list.push({
        pos: new THREE.Vector3(startX, 0.05, startZ),
        // Random upward fountain explosion vectors
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 4.5,
          5.0 + Math.random() * 5.0,
          (Math.random() - 0.5) * 4.0
        ),
        rot: new THREE.Vector3(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI),
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 12,
          (Math.random() - 0.5) * 12,
          (Math.random() - 0.5) * 12
        ),
        color: colors[Math.floor(Math.random() * colors.length)],
        size: 0.07 + Math.random() * 0.08,
      });
    }
    return list;
  }, [lastWinner, phase]);

  useFrame((state, delta) => {
    // Clamp delta to avoid huge physics jumps on slow ticks
    const dt = Math.min(0.03, delta);
    if (particles.length === 0 || !pointsRef.current) return;
    
    const children = pointsRef.current.children;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const mesh = children[i] as THREE.Mesh;
      if (!mesh) continue;
      
      // Gravity pulling confetti down
      p.vel.y -= 9.8 * dt;
      // High drag for lightweight paper float effect
      p.vel.x *= (1.0 - 1.2 * dt);
      p.vel.y *= (1.0 - 0.8 * dt);
      p.vel.z *= (1.0 - 1.2 * dt);
      
      p.pos.addScaledVector(p.vel, dt);
      p.rot.addScaledVector(p.rotVel, dt);
      
      // Land flat on the floor
      if (p.pos.y < 0.01) {
        p.pos.y = 0.01;
        p.vel.set(0, 0, 0);
        p.rotVel.set(0, 0, 0);
        p.rot.x = -Math.PI / 2; // lie flat on floor
      }
      
      mesh.position.copy(p.pos);
      mesh.rotation.set(p.rot.x, p.rot.y, p.rot.z);
    }
  });

  if (particles.length === 0) return null;

  return (
    <group ref={pointsRef}>
      {particles.map((p, i) => (
        <mesh key={i} position={p.pos} castShadow>
          <planeGeometry args={[p.size, p.size * 0.65]} />
          <meshBasicMaterial color={p.color} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}
