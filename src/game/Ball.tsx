import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PhysicsEngine } from './physics';

interface BallProps {
  physics: PhysicsEngine;
}

export default function Ball({ physics }: BallProps) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (!meshRef.current) return;

    const b = physics.ball;
    
    // 1. Update position from physics state
    meshRef.current.position.set(b.pos.x, b.pos.y, b.pos.z);

    // 2. Add realistic rotational roll based on flight velocity
    const speed = Math.sqrt(b.vel.x * b.vel.x + b.vel.z * b.vel.z);
    if (speed > 0.1 && !b.owner) {
      // Rotate perpendicular to velocity vector
      meshRef.current.rotation.x += b.vel.z * delta * 2.5;
      meshRef.current.rotation.z -= b.vel.x * delta * 2.5;
    } else if (b.owner) {
      // Small idle wiggle or spin while being dribbled
      meshRef.current.rotation.y += delta * 4.0;
    }
  });

  return (
    <group>
      {/* 3D Faceted Crumpled White Paper Ball */}
      <mesh ref={meshRef} castShadow receiveShadow>
        {/* Icosahedron geometry gives realistic crumpled multi-faceted paper look */}
        <icosahedronGeometry args={[physics.ball.radius, 1]} />
        <meshStandardMaterial
          color="#fcfbf9" // Clean warm white notebook paper color
          roughness={1.0} // High roughness for matte paper look
          metalness={0.0}
          flatShading={true} // Emphasizes the facets so it looks like crumpled paper!
        />
      </mesh>

      {/* Dynamic Floor Shadow Projection under the ball */}
      <ShadowProjection physics={physics} />
    </group>
  );
}

// Separate helper component for drawing an elegant shadow on the floor
function ShadowProjection({ physics }: { physics: PhysicsEngine }) {
  const shadowRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    if (!shadowRef.current) return;
    const b = physics.ball;
    // Set shadow directly underneath the ball on the floor
    shadowRef.current.position.set(b.pos.x, 0.005, b.pos.z);
    // Scale shadow size & opacity based on ball height
    const heightFactor = Math.max(0, 1.0 - b.pos.y / 6.0);
    shadowRef.current.scale.setScalar(heightFactor * 1.1 + 0.1);
    
    const mat = shadowRef.current.material as THREE.MeshBasicMaterial;
    if (mat) {
      mat.opacity = heightFactor * 0.45;
    }
  });

  return (
    <mesh ref={shadowRef} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0, physics.ball.radius * 1.5, 32]} />
      <meshBasicMaterial color="#2d2a25" transparent opacity={0.4} />
    </mesh>
  );
}
