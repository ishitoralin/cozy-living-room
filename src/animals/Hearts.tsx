import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { AnimalBrain } from './AnimalBrain'

function heartGeometry() {
  const s = new THREE.Shape()
  s.moveTo(0, -0.5)
  s.bezierCurveTo(-0.1, -0.35, -0.6, -0.1, -0.6, 0.2)
  s.bezierCurveTo(-0.6, 0.5, -0.25, 0.65, 0, 0.35)
  s.bezierCurveTo(0.25, 0.65, 0.6, 0.5, 0.6, 0.2)
  s.bezierCurveTo(0.6, -0.1, 0.1, -0.35, 0, -0.5)
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.25, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 3, curveSegments: 10 })
  g.center()
  return g
}
const HEART = heartGeometry()
const POOL = 6

/** 動物開心時冒出的立體小愛心（物件池，不會產生新物件） */
export function Hearts({ brain, height }: { brain: AnimalBrain; height: number }) {
  const meshes = useRef<THREE.Mesh[]>([])
  const life = useRef(new Float32Array(POOL).fill(-1))
  const drift = useRef(new Float32Array(POOL))
  const next = useRef(0)
  const mats = useRef(
    Array.from({ length: POOL }, () => new THREE.MeshStandardMaterial({ color: '#ff7f9f', emissive: '#ff4f7a', emissiveIntensity: 0.35, roughness: 0.4, transparent: true })),
  )

  useFrame((_, dt) => {
    if (brain.heartPulse) {
      const i = next.current
      next.current = (i + 1) % POOL
      life.current[i] = 0
      drift.current[i] = (Math.random() - 0.5) * 0.5
    }
    for (let i = 0; i < POOL; i++) {
      const m = meshes.current[i]
      if (!m) continue
      const l = life.current[i]
      if (l < 0) {
        m.visible = false
        continue
      }
      const nl = l + dt / 1.3
      life.current[i] = nl >= 1 ? -1 : nl
      m.visible = nl < 1
      const x = drift.current[i] * nl + Math.sin(nl * 9 + i) * 0.03
      m.position.set(x, height + nl * 0.45, 0.05)
      const pop = Math.min(1, nl * 6)
      m.scale.setScalar(0.06 * pop * (1 - nl * 0.3))
      m.rotation.y = Math.sin(nl * 6 + i) * 0.5
      mats.current[i].opacity = 1 - Math.max(0, (nl - 0.6) / 0.4)
    }
  })

  return (
    <group>
      {mats.current.map((mat, i) => (
        <mesh key={i} ref={(m) => void (m && (meshes.current[i] = m))} geometry={HEART} material={mat} visible={false} />
      ))}
    </group>
  )
}
