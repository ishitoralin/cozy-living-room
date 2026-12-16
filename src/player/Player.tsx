import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CapsuleCollider, RigidBody, useRapier, type RapierCollider, type RapierRigidBody } from '@react-three/rapier'
import * as THREE from 'three'
import { PLAYER } from '../game/config'
import { axis } from '../game/input'
import { game } from '../game/gameState'
import { ANIMAL_BY_ID } from '../animals/registry'
import { PlayerModel } from './PlayerModel'

const tmpDesired = new THREE.Vector3()
const tmpForward = new THREE.Vector3()
const tmpRight = new THREE.Vector3()

/**
 * 玩家：Rapier 運動學剛體 + 角色控制器（Character Controller）。
 * - 移動方向依照鏡頭 yaw 計算
 * - 與牆壁、家具、動物做碰撞並沿表面滑動
 * - 撫摸／餵食時若距離稍遠，會自動走近一點並面向動物
 */
export function Player() {
  const body = useRef<RapierRigidBody>(null!)
  const collider = useRef<RapierCollider>(null!)
  const model = useRef<THREE.Group>(null!)
  const { world } = useRapier()

  const controllerRef = useRef<ReturnType<typeof world.createCharacterController> | null>(null)

  useEffect(() => {
    const c = world.createCharacterController(0.02)
    c.setSlideEnabled(true)
    c.setApplyImpulsesToDynamicBodies(false)
    c.disableAutostep()
    c.disableSnapToGround()
    controllerRef.current = c
    return () => {
      controllerRef.current = null
      world.removeCharacterController(c)
    }
  }, [world])

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const rb = body.current
    const col = collider.current
    const controller = controllerRef.current
    if (!rb || !col || !controller) return
    const pl = game.player
    const { forward, right } = axis()

    const yaw = game.camera.yaw
    tmpForward.set(-Math.sin(yaw), 0, -Math.cos(yaw))
    tmpRight.set(Math.cos(yaw), 0, -Math.sin(yaw))
    tmpDesired.set(0, 0, 0).addScaledVector(tmpForward, forward).addScaledVector(tmpRight, right)
    const hasInput = tmpDesired.lengthSq() > 0
    if (hasInput) tmpDesired.normalize().multiplyScalar(PLAYER.speed)

    // 互動時：面向動物，必要時自動走近
    const act = pl.action
    let faceTarget: number | null = null
    if (act.type !== 'none') {
      const h = game.animals.get(act.animalId)
      const def = ANIMAL_BY_ID.get(act.animalId)
      if (h && def) {
        const dx = h.position.x - pl.position.x
        const dz = h.position.z - pl.position.z
        const d = Math.hypot(dx, dz)
        faceTarget = Math.atan2(dx, dz)
        const comfy = def.colliderRadius + PLAYER.radius + 0.28
        if (!hasInput && d > comfy + 0.05) {
          tmpDesired.set(dx / d, 0, dz / d).multiplyScalar(Math.min(1.6, (d - comfy) * 4))
        }
      }
    }

    // 平滑加速／減速
    const k = 1 - Math.exp(-PLAYER.acceleration * dt)
    pl.velocity.lerp(tmpDesired, k)
    if (pl.velocity.lengthSq() < 1e-5) pl.velocity.set(0, 0, 0)

    const move = { x: pl.velocity.x * dt, y: 0, z: pl.velocity.z * dt }
    controller.computeColliderMovement(col, move)
    const m = controller.computedMovement()
    const t = rb.translation()
    const nx = t.x + m.x
    const nz = t.z + m.z
    rb.setNextKinematicTranslation({ x: nx, y: t.y, z: nz })
    pl.position.set(nx, 0, nz)

    // 角色轉向：移動方向優先，其次是互動目標
    const speed = Math.hypot(pl.velocity.x, pl.velocity.z)
    let targetFacing = pl.facing
    if (hasInput && speed > 0.2) targetFacing = Math.atan2(pl.velocity.x, pl.velocity.z)
    else if (faceTarget !== null) targetFacing = faceTarget
    let d = targetFacing - pl.facing
    d = Math.atan2(Math.sin(d), Math.cos(d))
    pl.facing += d * (1 - Math.exp(-PLAYER.turnSpeed * dt))

    model.current.position.set(nx, 0, nz)
    model.current.rotation.y = pl.facing
  })

  const p = game.player.position
  return (
    <>
      <RigidBody ref={body} type="kinematicPosition" colliders={false} position={[p.x, 0, p.z]} enabledRotations={[false, false, false]}>
        <CapsuleCollider ref={collider} args={[PLAYER.halfHeight, PLAYER.radius]} position={[0, PLAYER.halfHeight + PLAYER.radius + 0.02, 0]} />
      </RigidBody>
      <group ref={model}>
        <PlayerModel />
      </group>
    </>
  )
}
