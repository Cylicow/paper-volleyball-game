import React from 'react';
import { COURT_WIDTH, COURT_LENGTH } from './physics';

export default function Court() {
  return (
    <group>
      {/* 1. OAK WOOD CLASSROOM FLOOR */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[COURT_WIDTH * 2 + 10, COURT_LENGTH * 2 + 10]} />
        <meshStandardMaterial color="#eab308" roughness={0.4} metalness={0.1} />
      </mesh>

      {/* Subtle wood plank divisions for realism */}
      {[-3, -1.5, 0, 1.5, 3].map((xOffset) => (
        <mesh key={xOffset} position={[xOffset, 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.02, COURT_LENGTH * 2 + 10]} />
          <meshBasicMaterial color="#ca8a04" transparent opacity={0.35} />
        </mesh>
      ))}

      {/* 2. COURT LINES - BEAUTIFUL WHITE PAINTED LINES */}
      {/* Outer boundary box */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
        <planeGeometry args={[COURT_WIDTH * 2, COURT_LENGTH * 2]} />
        <meshBasicMaterial color="#ffffff" wireframe={true} />
      </mesh>

      {/* Thick center dividing line */}
      <mesh position={[0, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[COURT_WIDTH * 2, 0.3]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.9} />
      </mesh>

      {/* Side Boundaries (left & right painted lines) */}
      <mesh position={[-COURT_WIDTH, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.08, COURT_LENGTH * 2]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <mesh position={[COURT_WIDTH, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.08, COURT_LENGTH * 2]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>

      {/* Back Boundaries (top & bottom painted lines) */}
      <mesh position={[0, 0.003, -COURT_LENGTH]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[COURT_WIDTH * 2, 0.08]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0, 0.003, COURT_LENGTH]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[COURT_WIDTH * 2, 0.08]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>


      {/* 3. SOLID CLASSROOM REBOUND SURFACES */}
      
      {/* SHELF BEHIND THE AI (Z = -10.5) */}
      <group position={[0, 2.5, -COURT_LENGTH - 0.2]}>
        {/* Main Wall Backing */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[COURT_WIDTH * 2 + 4, 5, 0.3]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.9} />
        </mesh>
        
        {/* Giant Bookcase Shelf frame */}
        <group position={[0, -0.3, 0.22]}>
          {/* Outline wooden frame */}
          <mesh castShadow>
            <boxGeometry args={[7.2, 4.2, 0.6]} />
            <meshStandardMaterial color="#854d0e" roughness={0.6} />
          </mesh>
          {/* Darker backing inside bookshelf */}
          <mesh position={[0, 0, -0.05]}>
            <boxGeometry args={[7.0, 4.0, 0.1]} />
            <meshStandardMaterial color="#451a03" roughness={0.8} />
          </mesh>
          {/* Shelves (horizontal beams) */}
          {[-1.3, 0, 1.3].map((y, idx) => (
            <mesh key={idx} position={[0, y, 0.15]} castShadow>
              <boxGeometry args={[7.0, 0.08, 0.45]} />
              <meshStandardMaterial color="#854d0e" roughness={0.6} />
            </mesh>
          ))}
          
          {/* Textbooks and accessories scattered on the shelves */}
          {/* Shelf 1 (y = -1.3) */}
          <group position={[0, -1.0, 0.15]}>
            <mesh position={[-2.2, 0, 0]} castShadow><boxGeometry args={[0.3, 0.5, 0.45]} /><meshStandardMaterial color="#2563eb" /></mesh>
            <mesh position={[-1.9, 0, 0]} castShadow><boxGeometry args={[0.25, 0.45, 0.45]} /><meshStandardMaterial color="#dc2626" /></mesh>
            <mesh position={[-1.6, 0, 0]} castShadow><boxGeometry args={[0.3, 0.48, 0.45]} /><meshStandardMaterial color="#16a34a" /></mesh>
            <mesh position={[1.5, 0, 0]} castShadow><boxGeometry args={[0.8, 0.35, 0.4]} /><meshStandardMaterial color="#ea580c" /></mesh>
          </group>
          {/* Shelf 2 (y = 0.0) */}
          <group position={[0, 0.3, 0.15]}>
            <mesh position={[-0.8, 0, 0]} castShadow><boxGeometry args={[0.6, 0.48, 0.4]} /><meshStandardMaterial color="#7c3aed" /></mesh>
            <mesh position={[0.5, 0, 0]} castShadow><boxGeometry args={[0.3, 0.55, 0.45]} /><meshStandardMaterial color="#0891b2" /></mesh>
            <mesh position={[0.8, 0, 0]} castShadow><boxGeometry args={[0.25, 0.5, 0.45]} /><meshStandardMaterial color="#db2777" /></mesh>
            <mesh position={[1.1, 0, 0]} castShadow><boxGeometry args={[0.28, 0.48, 0.45]} /><meshStandardMaterial color="#ca8a04" /></mesh>
          </group>
          {/* Shelf 3 (y = 1.3) */}
          <group position={[0, 1.6, 0.15]}>
            <mesh position={[-1.8, 0, 0]} castShadow><boxGeometry args={[0.5, 0.4, 0.4]} /><meshStandardMaterial color="#475569" /></mesh>
            {/* Classroom Trophy */}
            <mesh position={[0, 0.1, 0]} castShadow>
              <cylinderGeometry args={[0.15, 0.15, 0.4, 16]} />
              <meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.1} />
            </mesh>
            <mesh position={[2.0, 0, 0]} castShadow><boxGeometry args={[0.6, 0.45, 0.45]} /><meshStandardMaterial color="#16a34a" /></mesh>
          </group>
        </group>
      </group>

      {/* CLASSROOM DOOR BEHIND PLAYER (Z = 10.5) */}
      <group position={[0, 2.5, COURT_LENGTH + 0.2]}>
        {/* Main Wall Backing */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[COURT_WIDTH * 2 + 4, 5, 0.3]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.9} />
        </mesh>
        
        {/* Wooden Door frame and slab */}
        <group position={[0, -0.9, -0.16]}>
          {/* Outer door frame */}
          <mesh castShadow>
            <boxGeometry args={[2.0, 3.2, 0.12]} />
            <meshStandardMaterial color="#451a03" roughness={0.7} />
          </mesh>
          {/* Main door slab */}
          <mesh position={[0, 0, -0.02]} castShadow>
            <boxGeometry args={[1.85, 3.1, 0.08]} />
            <meshStandardMaterial color="#b45309" roughness={0.6} />
          </mesh>
          {/* Door window panel */}
          <mesh position={[0, 0.6, 0.03]} castShadow>
            <boxGeometry args={[0.6, 1.0, 0.08]} />
            <meshStandardMaterial color="#bae6fd" transparent opacity={0.6} roughness={0.1} metalness={0.9} />
          </mesh>
          {/* Door handle lever */}
          <mesh position={[0.7, -0.1, 0.06]} castShadow>
            <cylinderGeometry args={[0.03, 0.03, 0.18, 12]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.1} />
          </mesh>
        </group>
      </group>


      {/* 4. CLASSROOM SIDE WALL FEATURES */}
      
      {/* SMART BOARD ON LEFT WALL */}
      <group position={[-COURT_WIDTH - 3.5, 2.5, 0]} rotation={[0, Math.PI / 2, 0]}>
        {/* Wall background */}
        <mesh receiveShadow>
          <planeGeometry args={[COURT_LENGTH * 2 + 6, 6]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.9} />
        </mesh>
        {/* Smart Board Frame (Dark Grey) */}
        <mesh position={[0, 0.5, 0.02]} castShadow>
          <boxGeometry args={[6.5, 3.5, 0.15]} />
          <meshStandardMaterial color="#1e293b" roughness={0.3} />
        </mesh>
        {/* Glossy Black Smart Board Screen */}
        <mesh position={[0, 0.5, 0.1]} castShadow>
          <boxGeometry args={[6.1, 3.1, 0.05]} />
          <meshStandardMaterial color="#0f172a" roughness={0.15} metalness={0.8} />
        </mesh>
        {/* Small green LED indicator light */}
        <mesh position={[-2.9, -1.3, 0.14]}>
          <sphereGeometry args={[0.04, 16, 16]} />
          <meshBasicMaterial color="#10b981" />
        </mesh>
        {/* Chalk/Pen Tray */}
        <mesh position={[0, -1.35, 0.1]} castShadow>
          <boxGeometry args={[6.1, 0.08, 0.2]} />
          <meshStandardMaterial color="#64748b" roughness={0.5} />
        </mesh>
      </group>

      {/* CLASSROOM WINDOWS ON RIGHT WALL */}
      <group position={[COURT_WIDTH + 3.5, 2.5, 0]} rotation={[0, -Math.PI / 2, 0]}>
        {/* Wall background */}
        <mesh receiveShadow>
          <planeGeometry args={[COURT_LENGTH * 2 + 6, 6]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.9} />
        </mesh>
        {/* Tall Windows */}
        {[-6, 0, 6].map((offsetZ, idx) => (
          <group key={idx} position={[offsetZ, 0.8, 0.02]}>
            {/* White Window Frame */}
            <mesh castShadow>
              <boxGeometry args={[2.5, 4.0, 0.12]} />
              <meshStandardMaterial color="#ffffff" roughness={0.5} />
            </mesh>
            {/* Blue Reflection Glass */}
            <mesh position={[0, 0, 0.02]}>
              <planeGeometry args={[2.2, 3.7]} />
              <meshStandardMaterial color="#bae6fd" roughness={0.1} metalness={0.9} transparent opacity={0.6} />
            </mesh>
          </group>
        ))}
      </group>


      {/* 5. CLASSROOM CHAIRS & BENCHES IN THE OUTER VICINITY */}
      <group>
        {/* Left-side Gym/Classroom wooden benches */}
        {[-6, 1, 7].map((z, idx) => (
          <group key={`bench-l-${idx}`} position={[-COURT_WIDTH - 1.8, 0, z]} rotation={[0, Math.PI / 2, 0]}>
            {/* Wooden seat plank */}
            <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
              <boxGeometry args={[2.4, 0.08, 0.45]} />
              <meshStandardMaterial color="#a16207" roughness={0.5} />
            </mesh>
            {/* Sturdy steel legs */}
            <mesh position={[-1.0, 0.22, 0]} castShadow>
              <boxGeometry args={[0.08, 0.44, 0.4]} />
              <meshStandardMaterial color="#334155" />
            </mesh>
            <mesh position={[1.0, 0.22, 0]} castShadow>
              <boxGeometry args={[0.08, 0.44, 0.4]} />
              <meshStandardMaterial color="#334155" />
            </mesh>
          </group>
        ))}

        {/* Right-side colorful student chairs */}
        {[-7, -3, 2, 6].map((z, idx) => (
          <group key={`chair-r-${idx}`} position={[COURT_WIDTH + 1.8, 0, z]} rotation={[0, -Math.PI / 2, 0]}>
            {/* Blue Plastic seat */}
            <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.5, 0.05, 0.5]} />
              <meshStandardMaterial color="#0284c7" roughness={0.4} />
            </mesh>
            {/* Ergonomic backrest */}
            <mesh position={[0, 0.8, -0.22]} castShadow>
              <boxGeometry args={[0.48, 0.35, 0.04]} />
              <meshStandardMaterial color="#0284c7" roughness={0.4} />
            </mesh>
            {/* Steel leg frame */}
            <mesh position={[-0.2, 0.22, -0.2]} castShadow>
              <cylinderGeometry args={[0.015, 0.015, 0.44, 8]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.2} />
            </mesh>
            <mesh position={[0.2, 0.22, -0.2]} castShadow>
              <cylinderGeometry args={[0.015, 0.015, 0.44, 8]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.2} />
            </mesh>
            <mesh position={[-0.2, 0.22, 0.2]} castShadow>
              <cylinderGeometry args={[0.015, 0.015, 0.44, 8]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.2} />
            </mesh>
            <mesh position={[0.2, 0.22, 0.2]} castShadow>
              <cylinderGeometry args={[0.015, 0.015, 0.44, 8]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.2} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
