import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { game } from '../game/gameState'

const sphere = new THREE.SphereGeometry(1, 32, 24)
const capsule = new THREE.CapsuleGeometry(1, 1, 6, 14)
const arc = new THREE.TorusGeometry(1, 0.25, 8, 16, Math.PI)

const damp = THREE.MathUtils.damp

/**
 * 玩家角色：戴著熊耳兜帽的圓滾滾小人。
 * 動畫：走路（擺手擺腳、上下彈）、待機呼吸、撫摸（伸手來回摸）、餵食（遞出食物）。
 */
export function PlayerModel() {
  const M = useMemo(
    () => ({
      hood: new THREE.MeshStandardMaterial({ color: '#ffd9a8', roughness: 0.85 }),
      hoodInner: new THREE.MeshStandardMaterial({ color: '#fff1de', roughness: 0.9 }),
      skin: new THREE.MeshStandardMaterial({ color: '#ffe6d6', roughness: 0.7 }),
      pants: new THREE.MeshStandardMaterial({ color: '#a9d8c8', roughness: 0.85 }),
      shoe: new THREE.MeshStandardMaterial({ color: '#8a6f63', roughness: 0.7 }),
      eye: new THREE.MeshStandardMaterial({ color: '#2b2630', roughness: 0.2 }),
      blush: new THREE.MeshStandardMaterial({ color: '#ff9fb0', roughness: 1, transparent: true, opacity: 0.55 }),
    }),
    [],
  )

  const root = useRef<THREE.Group>(null!)
  const torso = useRef<THREE.Group>(null!)
  const head = useRef<THREE.Group>(null!)
  const legL = useRef<THREE.Group>(null!)
  const legR = useRef<THREE.Group>(null!)
  const armL = useRef<THREE.Group>(null!)
  const armR = useRef<THREE.Group>(null!)
  const state = useRef({ phase: 0, walk: 0, reach: 0, feedReach: 0, t: 0 })

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const s = state.current
    s.t += dt
    const pl = game.player
    const speed = Math.hypot(pl.velocity.x, pl.velocity.z)
    s.walk = damp(s.walk, Math.min(1, speed / 2), 10, dt)
    s.phase += dt * (4 + speed * 3.2)

    const act = pl.action
    const petting = act.type === 'pet'
    const feeding = act.type === 'feed' && act.time < 1.0
    s.reach = damp(s.reach, petting ? 1 : 0, 7, dt)
    s.feedReach = damp(s.feedReach, feeding ? 1 : 0, 9, dt)

    const sw = Math.sin(s.phase) * s.walk
    const bob = Math.abs(Math.cos(s.phase)) * 0.045 * s.walk
    const breathe = Math.sin(s.t * 2.2) * 0.012 * (1 - s.walk)

    root.current.position.y = bob
    // 鏡頭被牆壁擠到非常靠近時，暫時隱藏角色避免畫面被擋住
    root.current.visible = game.camera.closeness < 0.85
    torso.current.scale.set(1 + breathe * 0.5, 1 + breathe, 1 + breathe * 0.5)
    torso.current.rotation.x = 0.06 * s.walk + 0.12 * s.reach + 0.06 * s.feedReach
    torso.current.rotation.z = Math.sin(s.phase) * 0.04 * s.walk

    legL.current.rotation.x = sw * 0.7
    legR.current.rotation.x = -sw * 0.7

    // 手臂：走路擺動 → 伸手撫摸（上下來回）/ 遞食物
    const stroke = Math.sin(s.t * 6.5)
    const swingL = -sw * 0.6
    const swingR = sw * 0.6
    const petR = -1.15 + stroke * 0.22
    const petL = -0.35
    const feedR = -1.35
    const r = s.reach
    const f = s.feedReach
    armR.current.rotation.x = THREE.MathUtils.lerp(THREE.MathUtils.lerp(swingR, petR, r), feedR, f)
    armR.current.rotation.z = THREE.MathUtils.lerp(0.12, -0.15 + stroke * 0.06, r)
    armL.current.rotation.x = THREE.MathUtils.lerp(THREE.MathUtils.lerp(swingL, petL, r), -1.2, f)
    armL.current.rotation.z = THREE.MathUtils.lerp(-0.12, 0.1, Math.max(r, f) * 0.6)

    head.current.rotation.x = 0.1 * r + Math.sin(s.t * 1.3) * 0.02
    head.current.rotation.z = Math.sin(s.t * 0.8) * 0.04 + 0.12 * r * Math.sin(s.t * 2)
  })

  return (
    <group ref={root}>
      {/* 腿 */}
      {([-1, 1] as const).map((side) => (
        <group key={side} ref={side < 0 ? legL : legR} position={[side * 0.11, 0.3, 0]}>
          <mesh geometry={capsule} material={M.pants} scale={[0.075, 0.1, 0.075]} position={[0, -0.13, 0]} castShadow />
          <mesh geometry={sphere} material={M.shoe} scale={[0.085, 0.06, 0.11]} position={[0, -0.27, 0.025]} castShadow />
        </group>
      ))}
      <group ref={torso} position={[0, 0.3, 0]}>
        {/* 身體 */}
        <mesh geometry={sphere} material={M.hood} scale={[0.25, 0.27, 0.22]} position={[0, 0.2, 0]} castShadow receiveShadow />
        <mesh geometry={sphere} material={M.hoodInner} scale={[0.13, 0.12, 0.06]} position={[0, 0.17, 0.175]} />
        {/* 手臂（肩膀為旋轉中心） */}
        {([-1, 1] as const).map((side) => (
          <group key={side} ref={side < 0 ? armL : armR} position={[side * 0.24, 0.34, 0]}>
            <mesh geometry={capsule} material={M.hood} scale={[0.06, 0.1, 0.06]} position={[0, -0.12, 0]} castShadow />
            <mesh geometry={sphere} material={M.skin} scale={0.065} position={[0, -0.26, 0]} castShadow />
          </group>
        ))}
        {/* 頭 */}
        <group ref={head} position={[0, 0.62, 0]}>
          <mesh geometry={sphere} material={M.hood} scale={[0.32, 0.3, 0.3]} castShadow />
          <mesh geometry={sphere} material={M.skin} scale={[0.255, 0.235, 0.2]} position={[0, -0.02, 0.13]} />
          {([-1, 1] as const).map((side) => (
            <group key={side}>
              {/* 熊耳 */}
              <mesh geometry={sphere} material={M.hood} scale={[0.09, 0.09, 0.06]} position={[side * 0.2, 0.24, -0.02]} castShadow />
              <mesh geometry={sphere} material={M.hoodInner} scale={[0.05, 0.05, 0.03]} position={[side * 0.2, 0.24, 0.025]} />
              {/* 眼睛 */}
              <mesh geometry={sphere} material={M.eye} scale={[0.024, 0.034, 0.015]} position={[side * 0.085, 0.0, 0.32]} />
              {/* 臉頰 */}
              <mesh geometry={sphere} material={M.blush} scale={[0.04, 0.022, 0.01]} position={[side * 0.15, -0.06, 0.3]} rotation={[0, side * 0.45, 0]} />
            </group>
          ))}
          <mesh geometry={arc} material={M.eye} scale={0.022} rotation={[0, 0, Math.PI]} position={[0, -0.06, 0.33]} />
        </group>
      </group>
    </group>
  )
}
