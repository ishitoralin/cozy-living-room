import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { AnimalModelProps, CritterVariant } from '../types'

/**
 * 程序化建模的可愛圓潤動物（暫代模型）。
 * 只負責「外觀」與「把 pose 套用到節點」，行為邏輯全部在 AnimalBrain。
 * 之後可以用 GLBAnimalModel 取代，介面相同。
 */

// ---------- 共用幾何體（所有動物共享，降低記憶體與 draw 準備成本） ----------
const G = {
  sphere: new THREE.SphereGeometry(1, 32, 24),
  sphereLow: new THREE.SphereGeometry(1, 16, 12),
  cone: new THREE.ConeGeometry(1, 1, 20, 1),
  arc: new THREE.TorusGeometry(1, 0.22, 8, 20, Math.PI),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 8),
  capsule: new THREE.CapsuleGeometry(1, 1, 6, 12),
}

interface Palette {
  fur: string
  belly: string
  inner: string
  nose: string
}

const PALETTES: Record<CritterVariant, Palette> = {
  mochi: { fur: '#8fcdf2', belly: '#eaf7ff', inner: '#ffc9d6', nose: '#3a4b6b' },
  cat: { fur: '#f7c993', belly: '#fff3e2', inner: '#ffb7c5', nose: '#f08a9c' },
  bunny: { fur: '#fbf6f1', belly: '#ffffff', inner: '#ffc4d0', nose: '#f39bb0' },
  puppy: { fur: '#e9bd86', belly: '#fff1df', inner: '#c98d5b', nose: '#4a3428' },
}

const matCache = new Map<string, THREE.MeshStandardMaterial>()
function mat(color: string, rough = 0.78, opts: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  const key = color + rough + JSON.stringify(opts)
  let m = matCache.get(key)
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: rough, ...opts })
    matCache.set(key, m)
  }
  return m
}

/** 在半徑 r 的球面上，依 yaw / pitch 取得位置 */
function onSphere(r: number, yaw: number, pitch: number, out = new THREE.Vector3()) {
  return out.set(Math.sin(yaw) * Math.cos(pitch) * r, Math.sin(pitch) * r, Math.cos(yaw) * Math.cos(pitch) * r)
}

interface Shape {
  bodyR: number
  bodyY: number
  bodyScale: [number, number, number]
  /** 頭部中心（相對身體群組）；mochi 為一體成型，頭即身體 */
  headPos: [number, number, number]
  headR: number
  headScale: [number, number, number]
  separateHead: boolean
  eyeYaw: number
  eyePitch: number
  eyeSize: number
}

const SHAPES: Record<CritterVariant, Shape> = {
  mochi: {
    bodyR: 0.3,
    bodyY: 0.27,
    bodyScale: [1.08, 0.9, 1],
    headPos: [0, 0.27, 0],
    headR: 0.3,
    headScale: [1.08, 0.9, 1],
    separateHead: false,
    eyeYaw: 0.33,
    eyePitch: 0.12,
    eyeSize: 0.034,
  },
  cat: {
    bodyR: 0.19,
    bodyY: 0.19,
    bodyScale: [0.95, 1, 1.12],
    headPos: [0, 0.42, 0.06],
    headR: 0.19,
    headScale: [1.12, 0.96, 1],
    separateHead: true,
    eyeYaw: 0.36,
    eyePitch: 0.06,
    eyeSize: 0.03,
  },
  bunny: {
    bodyR: 0.19,
    bodyY: 0.18,
    bodyScale: [1, 0.95, 1.1],
    headPos: [0, 0.4, 0.07],
    headR: 0.17,
    headScale: [1.05, 1, 1],
    separateHead: true,
    eyeYaw: 0.42,
    eyePitch: 0.1,
    eyeSize: 0.028,
  },
  puppy: {
    bodyR: 0.2,
    bodyY: 0.2,
    bodyScale: [0.98, 1, 1.12],
    headPos: [0, 0.44, 0.06],
    headR: 0.19,
    headScale: [1.08, 1, 1],
    separateHead: true,
    eyeYaw: 0.38,
    eyePitch: 0.12,
    eyeSize: 0.03,
  },
}

export function ProceduralCritter({ pose, variant }: AnimalModelProps & { variant: CritterVariant }) {
  const pal = PALETTES[variant]
  const sh = SHAPES[variant]

  const root = useRef<THREE.Group>(null!)
  const body = useRef<THREE.Group>(null!)
  const head = useRef<THREE.Group>(null!)
  const eyes = useRef<THREE.Group[]>([])
  const happy = useRef<THREE.Mesh[]>([])
  const mouthSmile = useRef<THREE.Mesh>(null!)
  const mouthOpen = useRef<THREE.Mesh>(null!)
  const ears = useRef<THREE.Group[]>([])
  const tail = useRef<THREE.Group[]>([])
  const blushMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#ff8fa8', transparent: true, opacity: 0.3, roughness: 1, depthWrite: false }),
    [],
  )

  const M = useMemo(
    () => ({
      fur: mat(pal.fur, 0.8),
      belly: mat(pal.belly, 0.85),
      inner: mat(pal.inner, 0.85),
      nose: mat(pal.nose, 0.4),
      eye: mat('#1f2333', 0.12, { metalness: 0.1 }),
      shine: mat('#ffffff', 0.3, { emissive: '#ffffff', emissiveIntensity: 0.6 }),
      dark: mat('#3b2a33', 0.6),
      tongue: mat('#ff8ca0', 0.6),
      whisker: mat('#c9a98a', 0.9),
    }),
    [pal],
  )

  // 臉部特徵位置（以頭部中心為原點）
  const face = useMemo(() => {
    const r = sh.headR
    const sx = sh.headScale
    const scale = (v: THREE.Vector3) => v.set(v.x * sx[0], v.y * sx[1], v.z * sx[2])
    const eyeL = scale(onSphere(r * 0.98, -sh.eyeYaw, sh.eyePitch))
    const eyeR = scale(onSphere(r * 0.98, sh.eyeYaw, sh.eyePitch))
    const cheekL = scale(onSphere(r * 0.97, -0.62, -0.12))
    const cheekR = scale(onSphere(r * 0.97, 0.62, -0.12))
    const mouth = scale(onSphere(r * (variant === 'puppy' ? 1.12 : 1.0), 0, -0.2))
    const nose = scale(onSphere(r * (variant === 'puppy' ? 1.22 : 1.01), 0, -0.04))
    return { eyeL, eyeR, cheekL, cheekR, mouth, nose }
  }, [sh, variant])

  const eyeSize = sh.eyeSize

  useFrame(() => {
    const p = pose.current
    root.current.rotation.y = p.turn
    root.current.position.set(Math.sin(p.turn) * p.forward, 0, Math.cos(p.turn) * p.forward)

    const b = body.current
    b.position.y = p.bounce
    const sy = p.breath * (1 - p.squash)
    const sxz = 1 + p.squash * 0.55 + (p.breath - 1) * 0.5
    b.scale.set(sxz, sy, sxz)
    b.rotation.x = p.lean
    b.rotation.z = p.sway

    const h = head.current
    const k = sh.separateHead ? 1 : 0.45 // 一體成型的角色頭部轉動幅度較小
    h.rotation.set(p.headPitch * k, p.headYaw * k, p.headRoll * k)

    const eo = Math.max(0.06, p.eyeOpen * (1 - p.happyEyes))
    for (const e of eyes.current) if (e) e.scale.set(1, eo, 1)
    for (const a of happy.current) if (a) a.scale.setScalar(Math.max(0.001, p.happyEyes) * eyeSize * 0.9)
    mouthOpen.current.scale.set(1, Math.max(0.001, p.mouthOpen), 1)
    mouthSmile.current.scale.setScalar(Math.max(0.001, 1 - p.mouthOpen * 1.4) * 0.016)

    for (let i = 0; i < ears.current.length; i++) {
      const e = ears.current[i]
      if (!e) continue
      const side = i === 0 ? -1 : 1
      e.rotation.z = side * p.earWiggle * (variant === 'puppy' ? -0.6 : 1)
      e.rotation.x = variant === 'bunny' ? -0.15 + p.earWiggle * 0.6 : 0
    }
    for (let i = 0; i < tail.current.length; i++) {
      const seg = tail.current[i]
      if (seg) seg.rotation.y = p.tailWag * (i === 0 ? 0.7 : 0.45)
    }
    blushMat.opacity = 0.18 + p.blush * 0.5
  })

  const eyeNode = (pos: THREE.Vector3, i: number) => (
    <group key={i} position={pos} rotation={[-sh.eyePitch, Math.atan2(pos.x, pos.z), 0]}>
      <group ref={(g) => void (g && (eyes.current[i] = g))}>
        <mesh geometry={G.sphere} material={M.eye} scale={[eyeSize * 0.85, eyeSize * 1.15, eyeSize * 0.55]} />
        <mesh
          geometry={G.sphereLow}
          material={M.shine}
          position={[eyeSize * 0.3, eyeSize * 0.45, eyeSize * 0.42]}
          scale={eyeSize * 0.3}
        />
      </group>
      <mesh
        ref={(m) => void (m && (happy.current[i] = m))}
        geometry={G.arc}
        material={M.eye}
        position={[0, -eyeSize * 0.4, eyeSize * 0.2]}
        scale={eyeSize * 0.9}
      />
    </group>
  )

  const earNodes = () => {
    const r = sh.headR
    if (variant === 'mochi') {
      return [-1, 1].map((s, i) => (
        <group key={i} ref={(g) => void (g && (ears.current[i] = g))} position={[s * 0.13, r * 0.82, -0.02]} rotation={[0, 0, -s * 0.35]}>
          <mesh geometry={G.sphere} material={M.fur} scale={[0.055, 0.06, 0.05]} position={[0, 0.03, 0]} />
        </group>
      ))
    }
    if (variant === 'cat') {
      return [-1, 1].map((s, i) => (
        <group key={i} ref={(g) => void (g && (ears.current[i] = g))} position={[s * 0.11, r * 0.78, -0.01]} rotation={[-0.1, 0, -s * 0.32]}>
          <mesh geometry={G.cone} material={M.fur} scale={[0.07, 0.12, 0.05]} position={[0, 0.05, 0]} />
          <mesh geometry={G.cone} material={M.inner} scale={[0.045, 0.08, 0.02]} position={[0, 0.04, 0.03]} />
        </group>
      ))
    }
    if (variant === 'bunny') {
      return [-1, 1].map((s, i) => (
        <group key={i} ref={(g) => void (g && (ears.current[i] = g))} position={[s * 0.07, r * 0.8, -0.02]} rotation={[0, 0, -s * 0.18]}>
          <mesh geometry={G.capsule} material={M.fur} scale={[0.045, 0.12, 0.03]} position={[0, 0.17, 0]} />
          <mesh geometry={G.capsule} material={M.inner} scale={[0.026, 0.1, 0.01]} position={[0, 0.17, 0.024]} />
        </group>
      ))
    }
    // puppy：垂耳
    return [-1, 1].map((s, i) => (
      <group key={i} ref={(g) => void (g && (ears.current[i] = g))} position={[s * 0.16, r * 0.55, -0.01]} rotation={[0, 0, s * 0.35]}>
        <mesh geometry={G.sphere} material={M.inner} scale={[0.06, 0.12, 0.035]} position={[s * 0.02, -0.08, 0]} />
      </group>
    ))
  }

  const tailNodes = () => {
    const by = sh.bodyR * sh.bodyScale[1]
    const bz = -sh.bodyR * sh.bodyScale[2]
    if (variant === 'cat') {
      // 兩節長尾巴，向上彎
      return (
        <group ref={(g) => void (g && (tail.current[0] = g))} position={[0, -by * 0.55, bz * 0.92]}>
          <mesh geometry={G.capsule} material={M.fur} scale={[0.032, 0.1, 0.032]} position={[0, 0.03, -0.1]} rotation={[-1.2, 0, 0]} />
          <group ref={(g) => void (g && (tail.current[1] = g))} position={[0, 0.08, -0.19]}>
            <mesh geometry={G.capsule} material={M.fur} scale={[0.03, 0.09, 0.03]} position={[0, 0.1, -0.02]} rotation={[-0.25, 0, 0]} />
            <mesh geometry={G.sphereLow} material={M.belly} scale={0.034} position={[0, 0.2, -0.04]} />
          </group>
        </group>
      )
    }
    if (variant === 'bunny') {
      return (
        <group ref={(g) => void (g && (tail.current[0] = g))} position={[0, -by * 0.45, bz * 0.95]}>
          <mesh geometry={G.sphere} material={M.belly} scale={0.065} />
        </group>
      )
    }
    if (variant === 'puppy') {
      return (
        <group ref={(g) => void (g && (tail.current[0] = g))} position={[0, -by * 0.2, bz * 0.95]}>
          <mesh geometry={G.capsule} material={M.fur} scale={[0.03, 0.06, 0.03]} position={[0, 0.06, -0.04]} rotation={[-0.7, 0, 0]} />
        </group>
      )
    }
    // mochi：小捲尾
    return (
      <group ref={(g) => void (g && (tail.current[0] = g))} position={[0, -by * 0.5, bz * 0.98]}>
        <mesh geometry={G.arc} material={M.fur} scale={0.045} rotation={[0, Math.PI / 2, 0]} position={[0, 0.03, -0.02]} />
      </group>
    )
  }

  const headContent = (
    <>
      {sh.separateHead && <mesh geometry={G.sphere} material={M.fur} scale={sh.headScale.map((s) => s * sh.headR) as [number, number, number]} castShadow />}
      {variant === 'puppy' && (
        <mesh geometry={G.sphere} material={M.belly} position={[0, -0.04, sh.headR * 0.85]} scale={[0.1, 0.075, 0.08]} />
      )}
      {(variant === 'cat' || variant === 'bunny') && (
        <mesh geometry={G.sphere} material={M.belly} position={[0, -0.05, sh.headR * 0.8]} scale={[0.085, 0.055, 0.06]} />
      )}
      {eyeNode(face.eyeL, 0)}
      {eyeNode(face.eyeR, 1)}
      {[face.cheekL, face.cheekR].map((c, i) => (
        <mesh
          key={i}
          geometry={G.sphereLow}
          material={blushMat}
          position={c}
          rotation={[0, Math.atan2(c.x, c.z), 0]}
          scale={[0.035, 0.022, 0.008]}
        />
      ))}
      {variant !== 'mochi' && (
        <mesh geometry={G.sphere} material={M.nose} position={face.nose} scale={variant === 'puppy' ? [0.032, 0.024, 0.024] : [0.016, 0.012, 0.012]} />
      )}
      <group position={face.mouth} rotation={[0.2, 0, 0]}>
        <mesh ref={mouthSmile} geometry={G.arc} material={M.dark} rotation={[0, 0, Math.PI]} scale={0.016} />
        <group ref={mouthOpen}>
          <mesh geometry={G.sphere} material={M.dark} scale={[0.022, 0.022, 0.01]} position={[0, -0.012, 0]} />
          <mesh geometry={G.sphereLow} material={M.tongue} scale={[0.014, 0.009, 0.008]} position={[0, -0.022, 0.004]} />
        </group>
      </group>
      {variant === 'cat' &&
        [-1, 1].flatMap((s) =>
          [0.06, -0.06].map((tilt, j) => (
            <mesh
              key={`${s}${j}`}
              geometry={G.cyl}
              material={M.whisker}
              position={[s * 0.1, -0.04 + tilt * 0.3, sh.headR * 0.78]}
              rotation={[0, 0, Math.PI / 2 + s * tilt]}
              scale={[0.0025, 0.09, 0.0025]}
            />
          )),
        )}
      {earNodes()}
    </>
  )

  const br = sh.bodyR
  const bs = sh.bodyScale
  return (
    <group ref={root}>
      <group ref={body} >
        <group position={[0, sh.bodyY, 0]}>
          <mesh geometry={G.sphere} material={M.fur} scale={[br * bs[0], br * bs[1], br * bs[2]]} castShadow receiveShadow />
          {/* 肚子 */}
          <mesh
            geometry={G.sphere}
            material={M.belly}
            position={[0, -br * 0.12, br * bs[2] * (sh.separateHead ? 0.6 : 0.55)]}
            scale={[br * 0.62, br * 0.6, br * 0.48]}
          />
          {/* 前腳 */}
          {[-1, 1].map((s) => (
            <mesh
              key={s}
              geometry={G.sphere}
              material={M.fur}
              position={[s * br * 0.45, -br * bs[1] * 0.78, br * bs[2] * 0.62]}
              scale={[br * 0.24, br * 0.2, br * 0.3]}
              castShadow
            />
          ))}
          {/* 後腳 */}
          {[-1, 1].map((s) => (
            <mesh
              key={s}
              geometry={G.sphere}
              material={M.fur}
              position={[s * br * 0.72, -br * bs[1] * 0.72, -br * 0.15]}
              scale={[br * 0.28, br * 0.24, br * 0.42]}
              castShadow
            />
          ))}
          {/* 小手 */}
          {[-1, 1].map((s) => (
            <mesh
              key={s}
              geometry={G.sphere}
              material={M.fur}
              position={[s * br * bs[0] * 0.92, -br * 0.15, br * 0.35]}
              rotation={[0.3, 0, s * 0.5]}
              scale={[br * 0.16, br * 0.26, br * 0.18]}
            />
          ))}
          {tailNodes()}
        </group>
        <group position={sh.headPos}>
          <group ref={head}>{headContent}</group>
        </group>
      </group>
    </group>
  )
}
