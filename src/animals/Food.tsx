import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { AnimalBrain } from './AnimalBrain'

const bowlGeo = new THREE.CylinderGeometry(0.1, 0.075, 0.06, 28, 1, true)
const bowlBottom = new THREE.CircleGeometry(0.075, 28)
const rimGeo = new THREE.TorusGeometry(0.1, 0.012, 8, 32)
const kibbleGeo = new THREE.SphereGeometry(1, 16, 10)
const bowlMat = new THREE.MeshStandardMaterial({ color: '#ffd1dc', roughness: 0.45, side: THREE.DoubleSide })
const rimMat = new THREE.MeshStandardMaterial({ color: '#fff5f8', roughness: 0.4 })
const kibbleMats = ['#e9a15c', '#f3c27a', '#d98b4a'].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 }))

// 預先決定飼料堆的分布
const KIBBLES = Array.from({ length: 14 }, (_, i) => {
  const a = i * 2.399
  const r = 0.018 + Math.sqrt(i / 14) * 0.05
  return { x: Math.cos(a) * r, z: Math.sin(a) * r, y: 0.035 + (1 - r / 0.07) * 0.03, s: 0.016 + (i % 3) * 0.003, m: i % 3 }
})

/**
 * 餵食用的小碗：從玩家手上以拋物線飛到動物面前，被吃掉時飼料一顆顆減少，吃完後縮小消失。
 * 位置／進度全由 AnimalBrain.food 驅動。
 */
export function Food({ brain }: { brain: AnimalBrain }) {
  const g = useRef<THREE.Group>(null!)
  const pile = useRef<THREE.Group>(null!)

  useFrame(() => {
    const f = brain.food
    const group = g.current
    group.visible = f.active
    if (!f.active) return
    const k = f.arrive
    const e = 1 - Math.pow(1 - k, 3)
    group.position.lerpVectors(f.from, f.to, e)
    group.position.y += Math.sin(k * Math.PI) * 0.35
    group.rotation.y = (1 - e) * 2.5
    // 落地時的小彈跳
    const land = k >= 1 ? 1 : 0.6 + 0.4 * e
    const s = f.visible * land
    group.scale.setScalar(Math.max(0.001, s))
    const n = Math.round(f.remaining * KIBBLES.length)
    pile.current.children.forEach((c, i) => (c.visible = i < n))
  })

  return (
    <group ref={g} visible={false}>
      <mesh geometry={bowlGeo} material={bowlMat} position={[0, 0.03, 0]} castShadow />
      <mesh geometry={bowlBottom} material={bowlMat} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} />
      <mesh geometry={rimGeo} material={rimMat} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.06, 0]} />
      <group ref={pile}>
        {KIBBLES.map((kb, i) => (
          <mesh key={i} geometry={kibbleGeo} material={kibbleMats[kb.m]} position={[kb.x, kb.y, kb.z]} scale={[kb.s, kb.s * 0.7, kb.s]} />
        ))}
      </group>
    </group>
  )
}
