import * as THREE from 'three'
import type { AnimalBrain } from '../animals/AnimalBrain'

/** 玩家的動作狀態，供玩家模型播放對應手部動畫 */
export type PlayerAction =
  | { type: 'none' }
  | { type: 'pet'; animalId: string; time: number }
  | { type: 'feed'; animalId: string; time: number }

export interface AnimalHandle {
  id: string
  brain: AnimalBrain
  /** 動物在世界中的位置（腳底） */
  position: THREE.Vector3
  /** 用於滑鼠射線檢測的隱形球體 */
  hitTarget: THREE.Object3D | null
  /** 動物身體中心高度（用於瞄準角度計算） */
  centerHeight: number
}

/** 跨元件共享、每幀更新的遊戲狀態（不經過 React state） */
export const game = {
  player: {
    position: new THREE.Vector3(0, 0, 2.4),
    velocity: new THREE.Vector3(),
    /** 角色面向角度 */
    facing: Math.PI,
    action: { type: 'none' } as PlayerAction,
    /** 手要伸向的世界座標 */
    reachTarget: new THREE.Vector3(),
  },
  camera: {
    yaw: 0,
    pitch: 0.42,
    /** 0..1，鏡頭因為靠牆而被拉近的程度 */
    closeness: 0,
  },
  animals: new Map<string, AnimalHandle>(),
  /** 目前被瞄準且在範圍內的動物 */
  aimedAnimalId: null as string | null,
}
