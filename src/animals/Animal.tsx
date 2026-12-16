import { Suspense, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CylinderCollider, RigidBody } from '@react-three/rapier'
import * as THREE from 'three'
import { AnimalBrain } from './AnimalBrain'
import type { AnimalDefinition, AnimalPose } from './types'
import { ProceduralCritter } from './models/ProceduralCritter'
import { GLBAnimalModel } from './models/GLBAnimalModel'
import { Food } from './Food'
import { Hearts } from './Hearts'
import { game } from '../game/gameState'

/**
 * 單一動物：組合「行為（AnimalBrain）」＋「模型（程序化 / GLB）」＋「碰撞」＋「互動用命中體」。
 */
export function Animal({ def }: { def: AnimalDefinition }) {
  const brain = useMemo(() => {
    const b = new AnimalBrain()
    b.origin.set(...def.position)
    b.baseRotation = def.rotationY
    b.energy = def.energy
    return b
  }, [def])
  const poseRef = useRef<AnimalPose>(brain.pose)
  const hit = useRef<THREE.Mesh>(null!)
  const scale = def.scale ?? 1
  const centerHeight = 0.32 * scale

  useEffect(() => {
    game.animals.set(def.id, {
      id: def.id,
      brain,
      position: new THREE.Vector3(...def.position),
      hitTarget: hit.current,
      centerHeight,
    })
    return () => void game.animals.delete(def.id)
  }, [def, brain, centerHeight])

  useFrame((_, dt) => {
    brain.update(dt, game.player.position, game.aimedAnimalId === def.id)
  })

  const fallback = <ProceduralCritter pose={poseRef} variant={def.variant} />

  return (
    <>
      {def.ownCollider && (
        <RigidBody type="fixed" colliders={false} position={def.position}>
          <CylinderCollider args={[0.3, def.colliderRadius]} position={[0, 0.3, 0]} />
        </RigidBody>
      )}
      <group position={def.position} rotation={[0, def.rotationY, 0]} scale={scale}>
        {def.modelUrl ? (
          <Suspense fallback={fallback}>
            <GLBAnimalModel pose={poseRef} url={def.modelUrl} />
          </Suspense>
        ) : (
          fallback
        )}
        <Hearts brain={brain} height={0.62} />
        {/* 隱形的互動命中體（比外觀稍大，比較好指到） */}
        <mesh ref={hit} position={[0, 0.3, 0]} userData={{ animalId: def.id }}>
          <sphereGeometry args={[0.36, 12, 8]} />
          <meshBasicMaterial visible={false} />
        </mesh>
      </group>
      <Food brain={brain} />
    </>
  )
}
