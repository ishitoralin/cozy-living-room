import type { MutableRefObject } from 'react'

/**
 * 動物的「姿勢參數」。
 * AnimalBrain 每幀計算這組數值，模型元件（程序化模型或 GLB 模型）只負責把它套用到骨架／節點上。
 * 這樣替換模型時不需要改動行為邏輯。
 */
export interface AnimalPose {
  /** 整體朝向（弧度，相對於擺放時的初始方向） */
  turn: number
  /** 沿面向方向前進的位移（公尺），例如靠近食物 */
  forward: number
  /** 身體上下彈跳（公尺） */
  bounce: number
  /** 呼吸縮放（約 1 ± 0.03） */
  breath: number
  /** 擠壓（正值 = 壓扁，負值 = 拉長） */
  squash: number
  /** 身體前傾（弧度） */
  lean: number
  /** 身體左右搖晃（弧度） */
  sway: number
  headYaw: number
  headPitch: number
  headRoll: number
  /** 0 = 閉眼，1 = 張眼 */
  eyeOpen: number
  /** 0..1，開心瞇眼（^ ^） */
  happyEyes: number
  /** 0..1，嘴巴張開程度 */
  mouthOpen: number
  /** 尾巴擺動角度（弧度） */
  tailWag: number
  /** 耳朵擺動角度（弧度） */
  earWiggle: number
  /** 0..1，臉紅程度 */
  blush: number
  /** 各動作層的權重（GLB 模型可用來混合動畫片段） */
  weights: { idle: number; pet: number; eat: number }
}

export const createPose = (): AnimalPose => ({
  turn: 0,
  forward: 0,
  bounce: 0,
  breath: 1,
  squash: 0,
  lean: 0,
  sway: 0,
  headYaw: 0,
  headPitch: 0,
  headRoll: 0,
  eyeOpen: 1,
  happyEyes: 0,
  mouthOpen: 0,
  tailWag: 0,
  earWiggle: 0,
  blush: 0,
  weights: { idle: 1, pet: 0, eat: 0 },
})

/** 所有動物模型元件的共同介面 */
export interface AnimalModelProps {
  pose: MutableRefObject<AnimalPose>
}

export type CritterVariant = 'mochi' | 'cat' | 'bunny' | 'puppy'

export interface AnimalDefinition {
  id: string
  /** 程序化模型的造型 */
  variant: CritterVariant
  /**
   * 選填：GLB 模型路徑（相對於 public/，例如 'models/mochi.glb'）。
   * 設定後會改用 GLB 模型，行為與動畫邏輯不變。
   */
  modelUrl?: string
  /** 腳底在世界中的位置 */
  position: [number, number, number]
  /** 初始朝向（弧度） */
  rotationY: number
  scale?: number
  /** 物理碰撞圓柱半徑 */
  colliderRadius: number
  /** 是否需要自己的碰撞體（坐在家具上時可省略，由家具負責阻擋） */
  ownCollider?: boolean
  /** 個性參數：0..1，影響待機動作的活潑程度 */
  energy: number
}
