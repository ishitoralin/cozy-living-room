import { useMemo } from 'react'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { ROOM } from '../game/config'
import { woodFloorTexture, windowSkyTexture } from './textures'

const W = ROOM.width
const D = ROOM.depth
const H = ROOM.height
const T = ROOM.wallThickness

interface WallSpec {
  pos: [number, number, number]
  size: [number, number, number]
  color: string
  /** 牆面朝內的法線方向，用來放置護牆板 */
  normal: [number, number, number]
  length: number
}

/** 封閉式客廳：地板、四面牆、（可選）天花板，以及窗戶 */
export function LivingRoom() {
  const floorTex = useMemo(() => woodFloorTexture(), [])
  const skyTex = useMemo(() => windowSkyTexture(), [])

  const walls: WallSpec[] = [
    { pos: [0, H / 2, -D / 2 - T / 2], size: [W + T * 2, H, T], color: '#f8eadc', normal: [0, 0, 1], length: W },
    { pos: [0, H / 2, D / 2 + T / 2], size: [W + T * 2, H, T], color: '#f8eadc', normal: [0, 0, -1], length: W },
    { pos: [-W / 2 - T / 2, H / 2, 0], size: [T, H, D], color: '#f6e3e2', normal: [1, 0, 0], length: D },
    { pos: [W / 2 + T / 2, H / 2, 0], size: [T, H, D], color: '#f6e3e2', normal: [-1, 0, 0], length: D },
  ]

  const wainscot = new THREE.MeshStandardMaterial({ color: '#d5ebe0', roughness: 0.85 })
  const trim = new THREE.MeshStandardMaterial({ color: '#fffaf3', roughness: 0.6 })

  return (
    <group>
      {/* 地板 */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[W / 2, 0.1, D / 2]} position={[0, -0.1, 0]} />
      </RigidBody>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial map={floorTex} roughness={0.55} />
      </mesh>

      {/* 牆壁 */}
      {walls.map((w, i) => {
        const [nx, , nz] = w.normal
        const inner: [number, number, number] = [w.pos[0] + nx * (T / 2), 0, w.pos[2] + nz * (T / 2)]
        const along = nx === 0 // 沿 X 軸的牆
        const panelSize: [number, number, number] = along ? [w.length, 1, 0.03] : [0.03, 1, w.length]
        const railSize: [number, number, number] = along ? [w.length, 0.05, 0.06] : [0.06, 0.05, w.length]
        const baseSize: [number, number, number] = along ? [w.length, 0.12, 0.05] : [0.05, 0.12, w.length]
        return (
          <group key={i}>
            <RigidBody type="fixed" colliders={false}>
              <CuboidCollider args={[w.size[0] / 2, w.size[1] / 2, w.size[2] / 2]} position={w.pos} />
            </RigidBody>
            <mesh position={w.pos} receiveShadow>
              <boxGeometry args={w.size} />
              <meshStandardMaterial color={w.color} roughness={0.95} />
            </mesh>
            {/* 護牆板、腰線、踢腳板 */}
            <mesh position={[inner[0] + nx * 0.015, 0.5, inner[2] + nz * 0.015]} material={wainscot} receiveShadow>
              <boxGeometry args={panelSize} />
            </mesh>
            <mesh position={[inner[0] + nx * 0.03, 1.0, inner[2] + nz * 0.03]} material={trim}>
              <boxGeometry args={railSize} />
            </mesh>
            <mesh position={[inner[0] + nx * 0.025, 0.06, inner[2] + nz * 0.025]} material={trim}>
              <boxGeometry args={baseSize} />
            </mesh>
          </group>
        )
      })}

      {/* 天花板（預設隱藏） */}
      {ROOM.showCeiling && (
        <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[W, D]} />
          <meshStandardMaterial color="#fffaf3" side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* 左牆的窗戶 */}
      <group position={[-W / 2 + 0.01, 1.75, 0.6]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 0, 0.005]}>
          <planeGeometry args={[1.8, 1.25]} />
          <meshBasicMaterial map={skyTex} toneMapped={false} />
        </mesh>
        {/* 窗框 */}
        {[
          [0, 0.66, 1.95, 0.08],
          [0, -0.66, 1.95, 0.08],
          [-0.94, 0, 0.08, 1.4],
          [0.94, 0, 0.08, 1.4],
          [0, 0, 0.05, 1.3],
          [0, 0, 1.85, 0.05],
        ].map(([x, y, w, h], i) => (
          <RoundedBox key={i} args={[w, h, 0.07]} radius={0.02} position={[x, y, 0.03]} material={trim} castShadow />
        ))}
        {/* 窗台 */}
        <RoundedBox args={[2.1, 0.06, 0.22]} radius={0.025} position={[0, -0.72, 0.1]} material={trim} castShadow receiveShadow />
        {/* 窗簾 */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 1.18, 0.05, 0.12]}>
            {[0, 1, 2].map((k) => (
              <mesh key={k} position={[s * k * 0.09, 0, Math.sin(k * 2) * 0.02]} castShadow>
                <capsuleGeometry args={[0.06, 1.5, 4, 10]} />
                <meshStandardMaterial color="#ffd6dc" roughness={1} />
              </mesh>
            ))}
          </group>
        ))}
        <mesh position={[0, 0.88, 0.14]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.02, 0.02, 2.8, 8]} />
          <meshStandardMaterial color="#d4b48c" roughness={0.5} />
        </mesh>
      </group>
    </group>
  )
}
