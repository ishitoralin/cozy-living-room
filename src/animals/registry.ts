import type { AnimalDefinition } from './types'

/**
 * 場景中的動物清單。
 *
 * 想替換成 GLB 模型時，把檔案放到 public/models/，再加上 modelUrl，例如：
 *   modelUrl: 'models/mochi.glb'
 * 行為、互動、動畫邏輯都不需要修改。
 */
export const ANIMALS: (AnimalDefinition & { foodDistance: number })[] = [
  {
    // 藍色圓潤角色（原創暫代模型，日後可換成正式授權的角色 GLB）
    id: 'mochi',
    variant: 'mochi',
    position: [-1.25, 0.2, -0.55],
    rotationY: 1.2,
    colliderRadius: 0.4,
    ownCollider: false, // 坐在坐墊上，由坐墊阻擋
    energy: 0.55,
    foodDistance: 0.47,
  },
  {
    id: 'cat',
    variant: 'cat',
    position: [1.25, 0.2, -0.6],
    rotationY: -1.3,
    colliderRadius: 0.35,
    ownCollider: false,
    energy: 0.35,
    foodDistance: 0.4,
  },
  {
    id: 'bunny',
    variant: 'bunny',
    position: [-3.3, 0, -2.5],
    rotationY: 0.6,
    colliderRadius: 0.3,
    ownCollider: true,
    energy: 0.8,
    foodDistance: 0.4,
  },
  {
    id: 'puppy',
    variant: 'puppy',
    position: [3.4, 0.08, 2.5],
    rotationY: -2.4,
    colliderRadius: 0.35,
    ownCollider: false, // 在寵物床上，由寵物床阻擋
    energy: 0.9,
    foodDistance: 0.36,
  },
]

export const ANIMAL_BY_ID = new Map(ANIMALS.map((a) => [a.id, a]))
