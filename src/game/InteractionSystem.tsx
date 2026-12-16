import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { INTERACTION } from './config'
import { input } from './input'
import { game } from './gameState'
import { ANIMAL_BY_ID } from '../animals/registry'

const raycaster = new THREE.Raycaster()
const ndc = new THREE.Vector2()
const toAnimal = new THREE.Vector3()
const from = new THREE.Vector3()
const to = new THREE.Vector3()

/**
 * 每幀計算「滑鼠指向的動物」，並處理左鍵（撫摸）／右鍵（餵食）。
 * 鎖定游標時以畫面中心瞄準；未鎖定時以游標位置瞄準。
 * 沒有任何 UI 提示——被指到的動物會自己轉頭、歪頭看你。
 */
export function InteractionSystem() {
  const camera = useThree((s) => s.camera)
  if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__debug = { game, camera, input }

  const pick = (x: number, y: number): string | null => {
    ndc.set(x, y)
    raycaster.setFromCamera(ndc, camera)
    const pl = game.player.position
    let best: string | null = null
    let bestScore = Infinity
    for (const h of game.animals.values()) {
      const horiz = Math.hypot(h.position.x - pl.x, h.position.z - pl.z)
      if (horiz > INTERACTION.maxDistance) continue
      // 1) 精準命中
      if (h.hitTarget) {
        const hits = raycaster.intersectObject(h.hitTarget, false)
        if (hits.length) {
          const score = hits[0].distance - 100
          if (score < bestScore) {
            bestScore = score
            best = h.id
          }
          continue
        }
      }
      // 2) 角度容差（沒有準星時比較好瞄）
      toAnimal.set(h.position.x, h.position.y + h.centerHeight, h.position.z).sub(raycaster.ray.origin)
      const angle = toAnimal.angleTo(raycaster.ray.direction)
      if (angle < INTERACTION.aimTolerance && angle < bestScore) {
        bestScore = angle
        best = h.id
      }
    }
    return best
  }

  useFrame((_, dt) => {
    const ax = input.locked ? 0 : input.ndcX
    const ay = input.locked ? 0 : input.ndcY
    game.aimedAnimalId = pick(ax, ay)

    const pl = game.player
    if (pl.action.type !== 'none') pl.action.time += dt

    // 處理按鍵事件
    while (input.buttonEvents.length) {
      const ev = input.buttonEvents.shift()!
      if (ev.button === 0 && !ev.down) {
        // 放開左鍵：動物會在完成最短撫摸時間後自然回到待機
        if (pl.action.type === 'pet') game.animals.get(pl.action.animalId)?.brain.stopPet()
        continue
      }
      if (!ev.down) continue
      const id = input.locked ? game.aimedAnimalId : pick(ev.x, ev.y)
      if (!id) continue
      const h = game.animals.get(id)
      if (!h) continue

      if (ev.button === 0) {
        if (h.brain.startPet()) pl.action = { type: 'pet', animalId: id, time: 0 }
      } else {
        const def = ANIMAL_BY_ID.get(id)
        const dist = def?.foodDistance ?? 0.42
        const dx = pl.position.x - h.position.x
        const dz = pl.position.z - h.position.z
        const len = Math.hypot(dx, dz) || 1
        to.set(h.position.x + (dx / len) * dist, h.position.y, h.position.z + (dz / len) * dist)
        from.set(pl.position.x + Math.sin(pl.facing) * 0.3, 0.6, pl.position.z + Math.cos(pl.facing) * 0.3)
        if (h.brain.feed(from, to)) {
          if (pl.action.type === 'pet') game.animals.get(pl.action.animalId)?.brain.stopPet()
          pl.action = { type: 'feed', animalId: id, time: 0 }
        }
      }
    }

    // 結束條件
    const act = pl.action
    if (act.type === 'pet') {
      const h = game.animals.get(act.animalId)
      const far = h ? Math.hypot(h.position.x - pl.position.x, h.position.z - pl.position.z) > INTERACTION.maxDistance + 0.4 : true
      if (far || (!input.leftHeld && act.time > INTERACTION.petMinDuration * 0.85)) {
        h?.brain.stopPet()
        pl.action = { type: 'none' }
      }
    } else if (act.type === 'feed' && act.time > 1.6) {
      pl.action = { type: 'none' }
    }
  })

  return null
}
