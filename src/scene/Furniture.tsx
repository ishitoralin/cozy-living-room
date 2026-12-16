import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { artTexture, rugTexture, tvScreenTexture } from './textures'

const m = (color: string, roughness = 0.7, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, ...extra })

/** 固定碰撞體的小工具 */
function Box({ pos, half }: { pos: [number, number, number]; half: [number, number, number] }) {
  return (
    <RigidBody type="fixed" colliders={false}>
      <CuboidCollider args={half} position={pos} />
    </RigidBody>
  )
}

function TV() {
  const screenTex = useMemo(() => tvScreenTexture(), [])
  const screen = useRef<THREE.MeshBasicMaterial>(null!)
  // 螢幕亮度輕微呼吸，讓房間有生氣
  useFrame(({ clock }) => {
    const k = 0.92 + Math.sin(clock.elapsedTime * 0.6) * 0.04
    screen.current.color.setScalar(k)
  })
  const wood = m('#e8c9a4', 0.6)
  const white = m('#fffaf3', 0.5)
  return (
    <group position={[0, 0, -3.55]}>
      <Box pos={[0, 0.3, 0]} half={[1.25, 0.3, 0.3]} />
      {/* 電視櫃 */}
      <RoundedBox args={[2.5, 0.5, 0.56]} radius={0.08} smoothness={4} position={[0, 0.33, 0]} material={wood} castShadow receiveShadow />
      {[-0.62, 0.62].map((x) => (
        <RoundedBox key={x} args={[1.1, 0.34, 0.02]} radius={0.01} position={[x, 0.33, 0.28]} material={white} />
      ))}
      {[-0.62, 0.62].map((x) => (
        <mesh key={x} position={[x, 0.33, 0.3]} material={wood}>
          <sphereGeometry args={[0.025, 12, 8]} />
        </mesh>
      ))}
      {[-1.05, 1.05].map((x) =>
        [-0.18, 0.18].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 0.04, z]} material={wood}>
            <cylinderGeometry args={[0.04, 0.03, 0.08, 10]} />
          </mesh>
        )),
      )}
      {/* 電視 */}
      <group position={[0, 1.18, -0.02]}>
        <RoundedBox args={[1.74, 1.04, 0.08]} radius={0.05} smoothness={4} material={m('#4a4f5c', 0.35)} castShadow />
        <mesh position={[0, 0, 0.042]}>
          <planeGeometry args={[1.62, 0.92]} />
          <meshBasicMaterial ref={screen} map={screenTex} toneMapped={false} />
        </mesh>
        <mesh position={[0, -0.6, 0]} material={m('#4a4f5c', 0.35)}>
          <cylinderGeometry args={[0.05, 0.05, 0.16, 10]} />
        </mesh>
        <RoundedBox args={[0.5, 0.03, 0.2]} radius={0.012} position={[0, -0.67, 0]} material={m('#4a4f5c', 0.35)} />
      </group>
      {/* 櫃上小物 */}
      <mesh position={[-1.0, 0.68, 0.05]} castShadow material={m('#bfe3d0', 0.5)}>
        <cylinderGeometry args={[0.07, 0.09, 0.2, 20]} />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[-1.0 + Math.cos(i * 1.3) * 0.05, 0.84 + (i % 2) * 0.04, 0.05 + Math.sin(i * 1.3) * 0.05]} material={m('#ffb5c5', 0.8)} castShadow>
          <sphereGeometry args={[0.045, 12, 8]} />
        </mesh>
      ))}
      <group position={[1.0, 0.58, 0.05]}>
        {[0, 1, 2].map((i) => (
          <RoundedBox key={i} args={[0.28 - i * 0.04, 0.05, 0.2 - i * 0.02]} radius={0.015} position={[0, 0.025 + i * 0.05, 0]} rotation={[0, i * 0.2, 0]} material={m(['#ffd8a8', '#c8e0ff', '#ffc9d6'][i], 0.7)} castShadow />
        ))}
      </group>
    </group>
  )
}

function CoffeeTable() {
  const top = m('#f3d9b8', 0.45)
  const leg = m('#e2bf95', 0.55)
  return (
    <group position={[0, 0, -0.6]}>
      <RigidBody type="fixed" colliders={false}>
        <CylinderCollider args={[0.22, 0.7]} position={[0, 0.22, 0]} />
      </RigidBody>
      <mesh position={[0, 0.4, 0]} material={top} castShadow receiveShadow>
        <cylinderGeometry args={[0.7, 0.7, 0.06, 48]} />
      </mesh>
      <mesh position={[0, 0.4, 0]} rotation={[Math.PI / 2, 0, 0]} material={top} castShadow>
        <torusGeometry args={[0.7, 0.032, 10, 64]} />
      </mesh>
      {[0, 1, 2, 3].map((i) => {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4
        return (
          <mesh key={i} position={[Math.cos(a) * 0.45, 0.19, Math.sin(a) * 0.45]} material={leg} castShadow>
            <cylinderGeometry args={[0.05, 0.04, 0.38, 12]} />
          </mesh>
        )
      })}
      {/* 桌上：茶壺與杯子 */}
      <group position={[0.15, 0.43, 0.1]}>
        <mesh position={[0, 0.1, 0]} material={m('#bfe3d0', 0.35)} castShadow>
          <sphereGeometry args={[0.12, 24, 16]} />
        </mesh>
        <mesh position={[0, 0.22, 0]} material={m('#fffaf3', 0.4)}>
          <sphereGeometry args={[0.03, 12, 8]} />
        </mesh>
        <mesh position={[0.14, 0.12, 0]} rotation={[0, 0, -0.8]} material={m('#bfe3d0', 0.35)}>
          <cylinderGeometry args={[0.015, 0.025, 0.12, 8]} />
        </mesh>
        <mesh position={[-0.12, 0.11, 0]} rotation={[0, 0, Math.PI / 2]} material={m('#bfe3d0', 0.35)}>
          <torusGeometry args={[0.05, 0.012, 8, 16, Math.PI]} />
        </mesh>
      </group>
      {[
        [-0.25, -0.15],
        [-0.05, -0.32],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.47, z]} material={m('#fffaf3', 0.4)} castShadow>
          <cylinderGeometry args={[0.045, 0.038, 0.08, 16]} />
        </mesh>
      ))}
      <mesh position={[0.3, 0.44, -0.3]} material={m('#ffd8a8', 0.6)} castShadow>
        <cylinderGeometry args={[0.12, 0.12, 0.02, 24]} />
      </mesh>
    </group>
  )
}

function Cushion({ pos, color, size = 0.9, rot = 0 }: { pos: [number, number]; color: string; size?: number; rot?: number }) {
  const mat = useMemo(() => m(color, 0.95), [color])
  const button = useMemo(() => m('#ffffff', 0.8), [])
  return (
    <group position={[pos[0], 0, pos[1]]} rotation={[0, rot, 0]}>
      <Box pos={[0, 0.1, 0]} half={[size / 2, 0.1, size / 2]} />
      <RoundedBox args={[size, 0.2, size]} radius={0.09} smoothness={4} position={[0, 0.1, 0]} material={mat} castShadow receiveShadow />
      <mesh position={[0, 0.2, 0]} scale={[1, 0.35, 1]} material={button}>
        <sphereGeometry args={[0.035, 12, 8]} />
      </mesh>
    </group>
  )
}

function Plant({ pos, scale = 1 }: { pos: [number, number, number]; scale?: number }) {
  const leaf = m('#8cc99a', 0.8)
  const leaf2 = m('#a8d8a8', 0.8)
  const pot = m('#f5b8a5', 0.6)
  return (
    <group position={pos} scale={scale}>
      <RigidBody type="fixed" colliders={false}>
        <CylinderCollider args={[0.4, 0.3]} position={[0, 0.4, 0]} />
      </RigidBody>
      <mesh position={[0, 0.22, 0]} material={pot} castShadow receiveShadow>
        <cylinderGeometry args={[0.24, 0.18, 0.44, 24]} />
      </mesh>
      <mesh position={[0, 0.44, 0]} rotation={[Math.PI / 2, 0, 0]} material={pot}>
        <torusGeometry args={[0.24, 0.03, 8, 24]} />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => {
        const a = i * 2.4
        const r = 0.1 + (i % 3) * 0.06
        const y = 0.65 + (i % 4) * 0.13
        return (
          <mesh key={i} position={[Math.cos(a) * r, y, Math.sin(a) * r]} scale={[0.17, 0.11, 0.17]} rotation={[Math.cos(a) * 0.5, a, Math.sin(a) * 0.5]} material={i % 2 ? leaf : leaf2} castShadow>
            <sphereGeometry args={[1, 16, 12]} />
          </mesh>
        )
      })}
    </group>
  )
}

function FloorLamp({ pos }: { pos: [number, number, number] }) {
  const metal = m('#e8d3b5', 0.4)
  return (
    <group position={pos}>
      <RigidBody type="fixed" colliders={false}>
        <CylinderCollider args={[0.8, 0.22]} position={[0, 0.8, 0]} />
      </RigidBody>
      <mesh position={[0, 0.03, 0]} material={metal} castShadow>
        <cylinderGeometry args={[0.2, 0.22, 0.05, 24]} />
      </mesh>
      <mesh position={[0, 0.8, 0]} material={metal}>
        <cylinderGeometry args={[0.02, 0.02, 1.5, 8]} />
      </mesh>
      <mesh position={[0, 1.6, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.28, 0.34, 28, 1, true]} />
        <meshStandardMaterial color="#fff3d6" emissive="#ffd59a" emissiveIntensity={0.9} side={THREE.DoubleSide} roughness={0.9} />
      </mesh>
      <pointLight position={[0, 1.5, 0]} color="#ffcf91" intensity={3.2} distance={6} decay={1.6} />
    </group>
  )
}

function Bookshelf() {
  const wood = m('#f1dcc0', 0.6)
  const colors = ['#ffc9d6', '#c8e0ff', '#ffe3a8', '#bfe3d0', '#e4d4ff', '#ffd0b0']
  return (
    <group position={[4.78, 0, -1.2]} rotation={[0, -Math.PI / 2, 0]}>
      <Box pos={[0, 0.45, 0]} half={[0.85, 0.45, 0.2]} />
      <RoundedBox args={[1.7, 0.9, 0.38]} radius={0.05} position={[0, 0.45, 0]} material={wood} castShadow receiveShadow />
      <mesh position={[0, 0.45, 0.17]} material={m('#e6caa6', 0.7)}>
        <boxGeometry args={[1.56, 0.04, 0.04]} />
      </mesh>
      {Array.from({ length: 11 }, (_, i) => (
        <RoundedBox
          key={i}
          args={[0.08, 0.28 + (i % 3) * 0.04, 0.24]}
          radius={0.015}
          position={[-0.7 + i * 0.1 + (i > 6 ? 0.2 : 0), 0.62 + (i % 3) * 0.02, 0.05]}
          rotation={[0, 0, i === 10 ? -0.3 : 0]}
          material={m(colors[i % colors.length], 0.8)}
          castShadow
        />
      ))}
      {/* 櫃頂裝飾 */}
      <mesh position={[0.5, 1.0, 0]} material={m('#ffc9d6', 0.4)} castShadow>
        <sphereGeometry args={[0.1, 20, 14]} />
      </mesh>
      <mesh position={[0.5, 1.13, 0]} material={m('#9fd39a', 0.8)}>
        <coneGeometry args={[0.04, 0.12, 8]} />
      </mesh>
      <group position={[-0.4, 0.9, 0]}>
        <RoundedBox args={[0.3, 0.3, 0.05]} radius={0.02} position={[0, 0.16, 0]} rotation={[-0.15, 0, 0]} material={m('#fffaf3', 0.5)} castShadow />
        <mesh position={[0, 0.17, 0.03]} rotation={[-0.15, 0, 0]}>
          <planeGeometry args={[0.22, 0.22]} />
          <meshStandardMaterial map={useMemo(() => artTexture(1), [])} />
        </mesh>
      </group>
    </group>
  )
}

function WallArt() {
  const a = useMemo(() => artTexture(0), [])
  const b = useMemo(() => artTexture(1), [])
  const frame = m('#f1dcc0', 0.5)
  return (
    <>
      {[
        { x: -2.5, tex: a, w: 0.8, h: 0.8 },
        { x: 2.4, tex: b, w: 0.65, h: 0.8 },
      ].map(({ x, tex, w, h }) => (
        <group key={x} position={[x, 1.85, -3.97]}>
          <RoundedBox args={[w + 0.1, h + 0.1, 0.04]} radius={0.02} material={frame} castShadow />
          <mesh position={[0, 0, 0.022]}>
            <planeGeometry args={[w, h]} />
            <meshStandardMaterial map={tex} roughness={0.9} />
          </mesh>
        </group>
      ))}
      {/* 右牆時鐘 */}
      <group position={[4.97, 2.1, 1.2]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={m('#fffaf3', 0.4)} castShadow>
          <cylinderGeometry args={[0.25, 0.25, 0.05, 32]} />
        </mesh>
        <mesh position={[0, 0, 0.02]} rotation={[Math.PI / 2, 0, 0]} material={m('#ffc9d6', 0.5)}>
          <torusGeometry args={[0.25, 0.025, 8, 32]} />
        </mesh>
        <ClockHands />
      </group>
    </>
  )
}

function ClockHands() {
  const h = useRef<THREE.Group>(null!)
  const mm = useRef<THREE.Group>(null!)
  useFrame(() => {
    const d = new Date()
    const min = d.getMinutes() + d.getSeconds() / 60
    const hr = (d.getHours() % 12) + min / 60
    mm.current.rotation.z = -(min / 60) * Math.PI * 2
    h.current.rotation.z = -(hr / 12) * Math.PI * 2
  })
  const dark = m('#6b5a5a', 0.5)
  return (
    <group position={[0, 0, 0.035]}>
      <group ref={h}>
        <mesh material={dark} position={[0, 0.06, 0]}>
          <boxGeometry args={[0.025, 0.13, 0.01]} />
        </mesh>
      </group>
      <group ref={mm} position={[0, 0, 0.005]}>
        <mesh material={dark} position={[0, 0.09, 0]}>
          <boxGeometry args={[0.018, 0.19, 0.01]} />
        </mesh>
      </group>
      <mesh material={dark}>
        <sphereGeometry args={[0.02, 10, 8]} />
      </mesh>
    </group>
  )
}

function PetBed({ pos }: { pos: [number, number, number] }) {
  const outer = m('#ffd0b0', 0.95)
  const inner = m('#fff1e0', 0.95)
  return (
    <group position={pos}>
      <RigidBody type="fixed" colliders={false}>
        <CylinderCollider args={[0.12, 0.68]} position={[0, 0.12, 0]} />
      </RigidBody>
      <mesh position={[0, 0.1, 0]} rotation={[Math.PI / 2, 0, 0]} material={outer} castShadow receiveShadow>
        <torusGeometry args={[0.56, 0.11, 14, 48]} />
      </mesh>
      <mesh position={[0, 0.05, 0]} material={inner} receiveShadow>
        <cylinderGeometry args={[0.58, 0.6, 0.08, 48]} />
      </mesh>
    </group>
  )
}

/** 圓形地毯 */
function Rug() {
  const tex = useMemo(() => rugTexture(), [])
  return (
    <mesh position={[0, 0.006, -0.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[2.3, 64]} />
      <meshStandardMaterial map={tex} roughness={1} />
    </mesh>
  )
}

/** 小抱枕／玩具球等散落小物 */
function SmallDecor() {
  return (
    <>
      <mesh position={[2.3, 0.09, 1.6]} castShadow material={m('#ffd38a', 0.6)}>
        <sphereGeometry args={[0.09, 20, 14]} />
      </mesh>
      <mesh position={[2.3, 0.09, 1.6]} rotation={[0.3, 0, 0.5]} material={m('#ff9fb0', 0.6)}>
        <torusGeometry args={[0.09, 0.012, 8, 24]} />
      </mesh>
      {/* 落地小凳 */}
      <group position={[-4.3, 0, 2.9]}>
        <RigidBody type="fixed" colliders={false}>
          <CylinderCollider args={[0.2, 0.3]} position={[0, 0.2, 0]} />
        </RigidBody>
        <mesh position={[0, 0.2, 0]} material={m('#cfe6dc', 0.85)} castShadow receiveShadow>
          <cylinderGeometry args={[0.3, 0.3, 0.4, 32]} />
        </mesh>
        <mesh position={[0, 0.4, 0]} rotation={[Math.PI / 2, 0, 0]} material={m('#cfe6dc', 0.85)}>
          <torusGeometry args={[0.3, 0.04, 8, 32]} />
        </mesh>
        <mesh position={[0, 0.5, 0]} material={m('#fffaf3', 0.4)} castShadow>
          <cylinderGeometry args={[0.06, 0.05, 0.14, 16]} />
        </mesh>
      </group>
    </>
  )
}

export function Furniture() {
  return (
    <group>
      <Rug />
      <TV />
      <CoffeeTable />
      <Cushion pos={[-1.25, -0.55]} color="#ffd6dc" rot={0.15} />
      <Cushion pos={[1.25, -0.6]} color="#cfe6dc" rot={-0.1} />
      <Cushion pos={[0, 0.75]} color="#ffe6bf" rot={0.05} size={0.8} />
      <Cushion pos={[-0.15, -1.95]} color="#dcd6f7" rot={-0.2} size={0.75} />
      <Plant pos={[-4.35, 0, -3.35]} scale={1.1} />
      <Plant pos={[4.4, 0, 3.4]} scale={0.85} />
      <FloorLamp pos={[3.95, 0, -3.3]} />
      <Bookshelf />
      <WallArt />
      <PetBed pos={[3.4, 0, 2.5]} />
      <SmallDecor />
    </group>
  )
}
