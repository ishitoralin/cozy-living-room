import { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { CAMERA, PLAYER, ROOM } from '../game/config'
import { consumeMouseDelta } from '../game/input'
import { game } from '../game/gameState'

const pivot = new THREE.Vector3()
const dir = new THREE.Vector3()
const smoothPivot = new THREE.Vector3()

/** 計算從房間內部的點 o 沿方向 d 射出，碰到牆面（含天花板、地板）前的距離 */
function distanceToRoomBounds(o: THREE.Vector3, d: THREE.Vector3, pad: number) {
  const hx = ROOM.width / 2 - pad
  const hz = ROOM.depth / 2 - pad
  const yMin = 0.25
  const yMax = ROOM.height - pad
  let t = Infinity
  if (d.x > 1e-6) t = Math.min(t, (hx - o.x) / d.x)
  else if (d.x < -1e-6) t = Math.min(t, (-hx - o.x) / d.x)
  if (d.z > 1e-6) t = Math.min(t, (hz - o.z) / d.z)
  else if (d.z < -1e-6) t = Math.min(t, (-hz - o.z) / d.z)
  if (d.y > 1e-6) t = Math.min(t, (yMax - o.y) / d.y)
  else if (d.y < -1e-6) t = Math.min(t, (yMin - o.y) / d.y)
  return Math.max(0, t)
}

/**
 * 第三人稱跟隨鏡頭：
 * - 滑鼠控制 yaw / pitch，並做平滑
 * - 鏡頭位置被限制在房間內（不會穿牆），碰牆時拉近，離開後再平滑拉遠
 */
export function ThirdPersonCamera() {
  const camera = useThree((s) => s.camera)
  const target = useRef({ yaw: game.camera.yaw, pitch: game.camera.pitch })
  const dist = useRef<number>(CAMERA.distance)
  const init = useRef(false)
  const idle = useRef(0)

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const m = consumeMouseDelta()
    const tg = target.current
    tg.yaw -= m.x * CAMERA.sensitivity
    tg.pitch = THREE.MathUtils.clamp(tg.pitch + m.y * CAMERA.sensitivity, CAMERA.minPitch, CAMERA.maxPitch)

    // 互動輔助：撫摸／餵食時，若玩家沒有移動滑鼠，鏡頭會慢慢繞到斜側方，讓角色不會擋住動物
    const act = game.player.action
    if (Math.abs(m.x) + Math.abs(m.y) > 0.5) idle.current = 0
    else idle.current += dt
    if (act.type !== 'none' && idle.current > 0.25) {
      const h = game.animals.get(act.animalId)
      if (h) {
        const pl = game.player.position
        const phi = Math.atan2(h.position.x - pl.x, h.position.z - pl.z)
        const base = phi + Math.PI
        const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
        const dA = wrap(base + 0.75 - tg.yaw)
        const dB = wrap(base - 0.75 - tg.yaw)
        const d = Math.abs(dA) < Math.abs(dB) ? dA : dB
        const a = 1 - Math.exp(-1.6 * dt)
        tg.yaw += d * a
        tg.pitch += (Math.max(tg.pitch, 0.55) - tg.pitch) * a
      }
    }

    const k = 1 - Math.exp(-CAMERA.rotationSmoothing * dt)
    game.camera.yaw += (tg.yaw - game.camera.yaw) * k
    game.camera.pitch += (tg.pitch - game.camera.pitch) * k

    const pl = game.player.position
    // 越肩視角：注視點偏向角色右側，避免角色擋住正前方的動物
    const cy = game.camera.yaw
    pivot.set(pl.x + Math.cos(cy) * CAMERA.shoulderOffset, PLAYER.eyeHeight, pl.z - Math.sin(cy) * CAMERA.shoulderOffset)
    const lim = CAMERA.wallPadding + 0.05
    pivot.x = THREE.MathUtils.clamp(pivot.x, -ROOM.width / 2 + lim, ROOM.width / 2 - lim)
    pivot.z = THREE.MathUtils.clamp(pivot.z, -ROOM.depth / 2 + lim, ROOM.depth / 2 - lim)
    if (!init.current) {
      smoothPivot.copy(pivot)
      init.current = true
    }
    smoothPivot.lerp(pivot, 1 - Math.exp(-CAMERA.followSmoothing * dt))

    const { yaw, pitch } = game.camera
    dir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))

    // 牆面限制優先於最小距離：鏡頭永遠不會跑到牆外
    const maxD = Math.min(CAMERA.distance, distanceToRoomBounds(smoothPivot, dir, CAMERA.wallPadding))
    // 碰牆時立即拉近（避免穿牆），離開牆面時慢慢拉遠
    dist.current = maxD < dist.current ? maxD : THREE.MathUtils.damp(dist.current, maxD, 4, dt)

    camera.position.copy(smoothPivot).addScaledVector(dir, dist.current)
    // 背靠牆時鏡頭距離很短：把鏡頭抬高，改成由上往下看，避免鏡頭卡進角色身體
    const close = THREE.MathUtils.clamp(1 - dist.current / 1.5, 0, 1)
    camera.position.y = Math.min(ROOM.height - CAMERA.wallPadding, camera.position.y + close * 0.9)
    game.camera.closeness = close
    // 稍微往上看，讓角色位於畫面中下方
    // 靠牆時注視點往前移，讓視線看向房間而不是腳下
    camera.lookAt(smoothPivot.x - dir.x * close * 2.2, smoothPivot.y + 0.15 - close * 0.3, smoothPivot.z - dir.z * close * 2.2)
  })

  return null
}
