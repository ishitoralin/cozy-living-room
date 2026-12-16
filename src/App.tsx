import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { Physics } from '@react-three/rapier'
import * as THREE from 'three'
import { LivingRoom } from './scene/LivingRoom'
import { Furniture } from './scene/Furniture'
import { Lighting } from './scene/Lighting'
import { Player } from './player/Player'
import { ThirdPersonCamera } from './player/ThirdPersonCamera'
import { Animal } from './animals/Animal'
import { ANIMALS } from './animals/registry'
import { InputManager } from './game/InputManager'
import { InteractionSystem } from './game/InteractionSystem'

export default function App() {
  return (
    <Canvas
      shadows={{ type: THREE.PCFSoftShadowMap }}
      dpr={[1, 1.75]}
      camera={{ fov: 55, near: 0.05, far: 60, position: [0, 2.5, 6] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 1.05
      }}
    >
      <color attach="background" args={['#f3e6da']} />
      <Suspense fallback={null}>
        <Lighting />
        <Physics gravity={[0, 0, 0]} timeStep="vary">
          <LivingRoom />
          <Furniture />
          {ANIMALS.map((def) => (
            <Animal key={def.id} def={def} />
          ))}
          <Player />
        </Physics>
      </Suspense>
      <ThirdPersonCamera />
      <InteractionSystem />
      <InputManager />
    </Canvas>
  )
}
