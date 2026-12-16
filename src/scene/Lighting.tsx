import { Environment, Lightformer } from '@react-three/drei'

/**
 * 柔和室內光：
 * - 半球光提供暖色環境光
 * - 一盞從窗戶方向射入的方向光負責主要陰影（單一陰影貼圖，效能友善）
 * - 落地燈的暖色點光源在 Furniture 中
 * - 以 Lightformer 產生的小型環境貼圖提供柔和反光（不需下載 HDR）
 */
export function Lighting() {
  return (
    <>
      <hemisphereLight args={['#fff3e3', '#e9cdb8', 1.05]} />
      <ambientLight intensity={0.25} color="#ffe9dc" />
      <directionalLight
        position={[-6, 7.5, 2.5]}
        intensity={1.9}
        color="#fff1dc"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-camera-near={1}
        shadow-camera-far={20}
      />
      {/* 電視的微弱藍光 */}
      <pointLight position={[0, 1.2, -3.0]} color="#bfe2ff" intensity={0.9} distance={3.5} decay={2} />
      <Environment resolution={64} frames={1}>
        <Lightformer intensity={1.2} color="#fff1e0" position={[0, 5, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[10, 10, 1]} />
        <Lightformer intensity={0.8} color="#ffd9e0" position={[-5, 2, 0]} rotation={[0, Math.PI / 2, 0]} scale={[6, 3, 1]} />
        <Lightformer intensity={0.6} color="#d8f0ff" position={[5, 2, 0]} rotation={[0, -Math.PI / 2, 0]} scale={[6, 3, 1]} />
      </Environment>
    </>
  )
}
