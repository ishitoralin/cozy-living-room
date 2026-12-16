/** 全域可調參數。所有長度單位為公尺。 */
export const ROOM = {
  width: 10, // X 方向
  depth: 8, // Z 方向
  height: 3.2,
  wallThickness: 0.3,
  /** 是否顯示天花板（預設隱藏，方便觀察場景） */
  showCeiling: false,
} as const

export const PLAYER = {
  radius: 0.28,
  halfHeight: 0.32,
  speed: 2.4,
  acceleration: 10,
  turnSpeed: 10,
  /** 鏡頭注視點相對於玩家腳底的高度 */
  eyeHeight: 1.05,
} as const

export const CAMERA = {
  distance: 3.3,
  minPitch: -0.25,
  maxPitch: 1.05,
  sensitivity: 0.0024,
  /** 越大越跟手 */
  rotationSmoothing: 18,
  followSmoothing: 12,
  /** 鏡頭與牆壁保持的距離 */
  wallPadding: 0.25,
  /** 越肩偏移（公尺，正值 = 角色右側） */
  shoulderOffset: 0.5,
} as const

export const INTERACTION = {
  /** 玩家與動物的最大互動距離（水平距離） */
  maxDistance: 2.0,
  /** 沒有直接點中動物時，容許的瞄準角度誤差（弧度） */
  aimTolerance: 0.2,
  petMinDuration: 1.6,
  feedDuration: 6.2,
} as const
