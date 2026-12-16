import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useAnimations, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import type { AnimalModelProps } from '../types'

/**
 * GLB 模型轉接器：讓外部 GLB 角色沿用同一套 AnimalBrain 行為。
 *
 * 支援兩種方式（可同時使用）：
 * 1. 動畫片段：若 GLB 內含名稱為 Idle / Pet / Eat 的動畫，會依照 pose.weights 自動交叉淡入淡出。
 * 2. 骨架節點：若找到名稱包含 head / tail / ear 的節點，會直接套用頭部轉動、尾巴擺動、耳朵擺動。
 * 即使是完全靜態的模型，也會套用整體的呼吸、彈跳、擠壓、前傾與轉向，讓角色看起來是活的。
 */
export function GLBAnimalModel({ pose, url, modelScale = 1 }: AnimalModelProps & { url: string; modelScale?: number }) {
  const fullUrl = import.meta.env.BASE_URL + url.replace(/^\//, '')
  const gltf = useGLTF(fullUrl)
  const scene = useMemo(() => skeletonClone(gltf.scene), [gltf.scene])
  const root = useRef<THREE.Group>(null!)
  const body = useRef<THREE.Group>(null!)
  const { actions } = useAnimations(gltf.animations, body)

  const nodes = useMemo(() => {
    const find = (re: RegExp) => {
      let found: THREE.Object3D | undefined
      scene.traverse((o) => {
        if (!found && re.test(o.name)) found = o
      })
      return found
    }
    const ears: THREE.Object3D[] = []
    scene.traverse((o) => {
      if (/ear/i.test(o.name)) ears.push(o)
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true
        o.receiveShadow = true
      }
    })
    const head = find(/head/i)
    const tail = find(/tail/i)
    return {
      head,
      tail,
      ears,
      headRest: head?.quaternion.clone(),
      tailRest: tail?.quaternion.clone(),
      earRest: ears.map((e) => e.quaternion.clone()),
    }
  }, [scene])

  const clipFor = (name: string) =>
    Object.entries(actions).find(([k]) => k.toLowerCase() === name)?.[1] ?? null

  useEffect(() => {
    for (const n of ['idle', 'pet', 'eat']) {
      const a = clipFor(n)
      if (a) {
        a.reset().play()
        a.setEffectiveWeight(n === 'idle' ? 1 : 0)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actions])

  const tmpQ = new THREE.Quaternion()
  const tmpE = new THREE.Euler()

  useFrame(() => {
    const p = pose.current
    root.current.rotation.y = p.turn
    root.current.position.set(Math.sin(p.turn) * p.forward, p.bounce, Math.cos(p.turn) * p.forward)
    const sy = p.breath * (1 - p.squash)
    const sxz = 1 + p.squash * 0.55
    body.current.scale.set(sxz * modelScale, sy * modelScale, sxz * modelScale)
    body.current.rotation.set(p.lean, 0, p.sway)

    clipFor('idle')?.setEffectiveWeight(p.weights.idle)
    clipFor('pet')?.setEffectiveWeight(p.weights.pet)
    clipFor('eat')?.setEffectiveWeight(p.weights.eat)

    if (nodes.head && nodes.headRest) {
      tmpQ.setFromEuler(tmpE.set(p.headPitch, p.headYaw, p.headRoll))
      nodes.head.quaternion.copy(nodes.headRest).multiply(tmpQ)
    }
    if (nodes.tail && nodes.tailRest) {
      tmpQ.setFromEuler(tmpE.set(0, p.tailWag, 0))
      nodes.tail.quaternion.copy(nodes.tailRest).multiply(tmpQ)
    }
    nodes.ears.forEach((e, i) => {
      tmpQ.setFromEuler(tmpE.set(0, 0, (i % 2 ? 1 : -1) * p.earWiggle))
      e.quaternion.copy(nodes.earRest[i]).multiply(tmpQ)
    })
  })

  return (
    <group ref={root}>
      <group ref={body}>
        <primitive object={scene} />
      </group>
    </group>
  )
}
