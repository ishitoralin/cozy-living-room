import * as THREE from 'three'
import { createPose, type AnimalPose } from './types'
import { INTERACTION } from '../game/config'

/**
 * 動物行為／動畫狀態機。
 *
 * 狀態：idle → pet → idle
 *       idle → feed(期待 → 靠近 → 咀嚼 → 滿足) → idle
 *
 * 每個狀態只提供「目標姿勢」，實際姿勢用阻尼平滑逼近，
 * 再加上各層權重（idle / pet / eat）的淡入淡出，讓動作過渡自然而不是瞬間切換。
 */

type Mode = 'idle' | 'pet' | 'feed'
export type FeedPhase = 'anticipate' | 'approach' | 'chew' | 'content'

const damp = THREE.MathUtils.damp
const clamp = THREE.MathUtils.clamp

/** 以最短路徑把角度 a 平滑到 b */
function dampAngle(a: number, b: number, lambda: number, dt: number) {
  let d = b - a
  d = Math.atan2(Math.sin(d), Math.cos(d))
  return a + d * (1 - Math.exp(-lambda * dt))
}

export interface FoodState {
  active: boolean
  /** 0..1 從玩家手上飛到動物前方的進度 */
  arrive: number
  /** 1 = 完整，0 = 吃完 */
  remaining: number
  /** 0..1，碗的顯示比例（用於淡出） */
  visible: number
  from: THREE.Vector3
  to: THREE.Vector3
}

export class AnimalBrain {
  readonly pose: AnimalPose = createPose()
  mode: Mode = 'idle'
  feedPhase: FeedPhase = 'anticipate'
  modeTime = 0
  /** 撫摸期間每隔一段時間會觸發一次，用來產生愛心粒子 */
  heartPulse = false

  readonly food: FoodState = {
    active: false,
    arrive: 0,
    remaining: 1,
    visible: 0,
    from: new THREE.Vector3(),
    to: new THREE.Vector3(),
  }

  private time = Math.random() * 100
  private petHeld = false
  private blinkTimer = 1 + Math.random() * 3
  private blinkT = -1
  private lookTimer = 0
  private lookYaw = 0
  private lookPitch = 0
  private wiggleTimer = 4 + Math.random() * 6
  private wiggleT = -1
  private heartTimer = 0
  private targetTurn = 0
  private w = { pet: 0, eat: 0 }
  private eyeBase = 1

  /** 動物所在位置與基礎朝向（由 Animal 元件設定） */
  readonly origin = new THREE.Vector3()
  baseRotation = 0
  /** 個性：0..1 */
  energy = 0.5

  get busy() {
    return this.mode !== 'idle'
  }

  startPet() {
    if (this.mode === 'feed') return false
    if (this.mode !== 'pet') {
      this.mode = 'pet'
      this.modeTime = 0
      this.heartTimer = 0.25
    }
    this.petHeld = true
    return true
  }

  stopPet() {
    this.petHeld = false
  }

  /** 開始餵食。from = 玩家手部位置，to = 食物放置位置 */
  feed(from: THREE.Vector3, to: THREE.Vector3) {
    if (this.mode === 'feed') return false
    this.mode = 'feed'
    this.feedPhase = 'anticipate'
    this.modeTime = 0
    this.petHeld = false
    this.food.active = true
    this.food.arrive = 0
    this.food.remaining = 1
    this.food.visible = 1
    this.food.from.copy(from)
    this.food.to.copy(to)
    return true
  }

  /**
   * @param dt 秒
   * @param playerPos 玩家位置（世界座標）
   * @param aimed 是否正被玩家瞄準（會引起注意）
   */
  update(dt: number, playerPos: THREE.Vector3, aimed: boolean) {
    dt = Math.min(dt, 0.05)
    this.time += dt
    this.modeTime += dt
    const t = this.time
    const p = this.pose
    const e = this.energy

    // ---------- 朝向玩家的角度（本地座標） ----------
    const dx = playerPos.x - this.origin.x
    const dz = playerPos.z - this.origin.z
    const distToPlayer = Math.hypot(dx, dz)
    const worldAngle = Math.atan2(dx, dz)
    let toPlayer = worldAngle - this.baseRotation
    toPlayer = Math.atan2(Math.sin(toPlayer), Math.cos(toPlayer))

    // ---------- 狀態轉換 ----------
    if (this.mode === 'pet' && !this.petHeld && this.modeTime > INTERACTION.petMinDuration) {
      this.mode = 'idle'
      this.modeTime = 0
    }
    if (this.mode === 'feed') {
      const ft = this.modeTime
      if (ft < 0.9) this.feedPhase = 'anticipate'
      else if (ft < 1.6) this.feedPhase = 'approach'
      else if (ft < 4.3) this.feedPhase = 'chew'
      else if (ft < INTERACTION.feedDuration) this.feedPhase = 'content'
      else {
        this.mode = 'idle'
        this.modeTime = 0
      }
    }

    // ---------- 權重淡入淡出 ----------
    this.w.pet = damp(this.w.pet, this.mode === 'pet' ? 1 : 0, this.mode === 'pet' ? 6 : 2.5, dt)
    this.w.eat = damp(this.w.eat, this.mode === 'feed' ? 1 : 0, this.mode === 'feed' ? 5 : 2.2, dt)
    const wp = this.w.pet
    const we = this.w.eat
    const wi = clamp(1 - wp - we, 0, 1)
    p.weights.idle = wi
    p.weights.pet = wp
    p.weights.eat = we

    // ---------- 待機層：呼吸、張望、眨眼、偶爾的小動作 ----------
    const breathRate = 1.4 + e * 0.6
    const breath = Math.sin(t * breathRate * Math.PI * 0.75)
    let tBreath = 1 + breath * 0.028
    let tBounce = 0
    let tSquash = -breath * 0.015
    let tLean = 0.03 * Math.sin(t * 0.5)
    let tSway = 0.035 * Math.sin(t * 0.7 + 1.3)
    let tTail = Math.sin(t * (1.2 + e)) * 0.25
    let tEar = 0
    let tEyeOpen = 1
    let tHappy = 0
    let tMouth = 0
    let tBlush = 0.15
    let tForward = 0

    // 隨機張望
    this.lookTimer -= dt
    if (this.lookTimer <= 0) {
      this.lookTimer = 2 + Math.random() * 3.5
      this.lookYaw = (Math.random() - 0.5) * 1.3
      this.lookPitch = (Math.random() - 0.5) * 0.35
    }
    let tHeadYaw = this.lookYaw
    let tHeadPitch = this.lookPitch + Math.sin(t * 0.9) * 0.04
    let tHeadRoll = Math.sin(t * 0.6) * 0.06

    // 玩家靠近時，轉頭看玩家；被瞄準時更專注
    const interest = aimed ? 1 : clamp((3.6 - distToPlayer) / 2, 0, 1)
    if (interest > 0) {
      const relHead = clamp(toPlayer - this.pose.turn, -1.1, 1.1)
      tHeadYaw = THREE.MathUtils.lerp(tHeadYaw, relHead, interest)
      tHeadPitch = THREE.MathUtils.lerp(tHeadPitch, -0.12, interest)
      if (aimed) {
        tHeadRoll = 0.18 * Math.sin(t * 1.5) // 好奇地歪頭
        tTail = Math.sin(t * 6) * 0.45
      }
    }
    // 身體慢慢轉向玩家（只在玩家很近時）
    this.targetTurn = interest > 0.6 ? clamp(toPlayer, -1.2, 1.2) * 0.5 : this.targetTurn * 0.995

    // 偶爾的小動作：抖抖身體 / 小跳
    this.wiggleTimer -= dt
    if (this.wiggleTimer <= 0 && this.mode === 'idle') {
      this.wiggleTimer = 5 + Math.random() * 8 * (1.3 - e)
      this.wiggleT = 0
    }
    if (this.wiggleT >= 0) {
      this.wiggleT += dt
      const k = this.wiggleT / 0.9
      if (k >= 1) this.wiggleT = -1
      else {
        const env = Math.sin(k * Math.PI)
        tSway += Math.sin(k * Math.PI * 6) * 0.12 * env
        tBounce += Math.max(0, Math.sin(k * Math.PI * 2)) * 0.04 * env * (0.5 + e)
        tEar += Math.sin(k * Math.PI * 8) * 0.3 * env
      }
    }

    // ---------- 撫摸層 ----------
    if (wp > 0.001) {
      const s = Math.sin(t * 4.2)
      tHappy = THREE.MathUtils.lerp(tHappy, 1, wp)
      tEyeOpen = THREE.MathUtils.lerp(tEyeOpen, 0.2, wp)
      tSway = THREE.MathUtils.lerp(tSway, s * 0.14, wp)
      tBounce = THREE.MathUtils.lerp(tBounce, Math.abs(Math.sin(t * 4.2)) * 0.025, wp)
      tSquash = THREE.MathUtils.lerp(tSquash, 0.05 + Math.sin(t * 8.4) * 0.025, wp)
      // 蹭手：頭往玩家方向傾、左右磨蹭
      tHeadYaw = THREE.MathUtils.lerp(tHeadYaw, clamp(toPlayer - this.pose.turn, -0.8, 0.8) * 0.6, wp)
      tHeadRoll = THREE.MathUtils.lerp(tHeadRoll, 0.3 * Math.sin(t * 2.1), wp)
      tHeadPitch = THREE.MathUtils.lerp(tHeadPitch, -0.22 + Math.sin(t * 4.2) * 0.06, wp)
      tLean = THREE.MathUtils.lerp(tLean, 0.1, wp)
      tTail = THREE.MathUtils.lerp(tTail, Math.sin(t * 13) * 0.7, wp)
      tEar = THREE.MathUtils.lerp(tEar, -0.25 + Math.sin(t * 4.2) * 0.08, wp)
      tBlush = THREE.MathUtils.lerp(tBlush, 1, wp)
      tBreath = THREE.MathUtils.lerp(tBreath, 1 + Math.sin(t * 2.2) * 0.035, wp)
      if (this.mode === 'pet') this.targetTurn = clamp(toPlayer, -1.4, 1.4) * 0.7
    }

    // ---------- 進食層 ----------
    this.heartPulse = false
    if (this.mode === 'feed') {
      const ft = this.modeTime
      this.food.arrive = clamp(ft / 0.65, 0, 1)
      // 食物方向（本地）
      const fx = this.food.to.x - this.origin.x
      const fz = this.food.to.z - this.origin.z
      let toFood = Math.atan2(fx, fz) - this.baseRotation
      toFood = Math.atan2(Math.sin(toFood), Math.cos(toFood))
      this.targetTurn = toFood

      if (this.feedPhase === 'anticipate') {
        // 期待：眼睛張大、興奮彈跳、尾巴狂搖、抬頭盯著食物
        tEyeOpen = 1.15
        tBounce = Math.max(0, Math.sin(ft * 14)) * 0.05
        tSquash = Math.sin(ft * 14) * 0.05
        tTail = Math.sin(t * 16) * 0.8
        tHeadPitch = -0.25 + Math.sin(ft * 3) * 0.05
        tHeadYaw = 0
        tEar = 0.2
        tMouth = 0.25
      } else if (this.feedPhase === 'approach') {
        // 靠近：往前移、前傾、低頭聞
        const k = (ft - 0.9) / 0.7
        tForward = 0.12 * Math.min(1, k * 1.5)
        tLean = 0.32
        tHeadPitch = 0.42
        tHeadYaw = Math.sin(ft * 9) * 0.06
        tEyeOpen = 1
        tTail = Math.sin(t * 12) * 0.6
        tMouth = 0.15
      } else if (this.feedPhase === 'chew') {
        // 咀嚼：低頭、嘴巴開合、頭上下點、食物逐口變少
        const ct = ft - 1.6
        const chew = Math.max(0, Math.sin(ct * 11))
        tForward = 0.12
        tLean = 0.26 + chew * 0.04
        tHeadPitch = 0.34 + chew * 0.12
        tHeadRoll = Math.sin(ct * 2.4) * 0.08
        tMouth = chew * 0.9
        tSquash = chew * 0.03
        tEyeOpen = 0.55
        tHappy = 0.55
        tTail = Math.sin(t * 9) * 0.45
        tBlush = 0.6
        const bites = Math.min(4, Math.floor(ct / 0.62) + 1)
        this.food.remaining = damp(this.food.remaining, 1 - bites / 4, 10, dt)
      } else {
        // 滿足：抬頭、瞇眼、開心地晃一晃、碗淡出
        const st = ft - 4.3
        const fade = clamp(st / 0.6, 0, 1)
        this.food.remaining = 0
        this.food.visible = 1 - fade
        tForward = 0.12 * (1 - clamp(st / 1.4, 0, 1))
        tLean = -0.08
        tHeadPitch = -0.3 + Math.sin(st * 3) * 0.04
        tHeadRoll = Math.sin(st * 3.2) * 0.14
        tHappy = 1
        tEyeOpen = 0
        tSway = Math.sin(st * 4) * 0.1
        tBounce = st < 0.8 ? Math.max(0, Math.sin(st * Math.PI * 2.5)) * 0.06 : 0
        tSquash = st < 0.8 ? -Math.sin(st * Math.PI * 2.5) * 0.06 : 0.03
        tBlush = 1
        tTail = Math.sin(t * 7) * 0.5
        tMouth = 0.1 + Math.max(0, Math.sin(st * 6)) * 0.15 // 舔舔嘴
        if (st > 0.2 && st < 0.3) this.heartPulse = true
      }
      // 混入權重，讓開始／結束有自然的過渡
      tForward *= we
    } else if (this.food.active) {
      this.food.visible = damp(this.food.visible, 0, 6, dt)
      if (this.food.visible < 0.01) this.food.active = false
    }

    // 撫摸期間定時冒愛心
    if (this.mode === 'pet') {
      this.heartTimer -= dt
      if (this.heartTimer <= 0) {
        this.heartTimer = 0.55
        this.heartPulse = true
      }
    }

    // ---------- 眨眼（疊加在所有層上） ----------
    this.blinkTimer -= dt
    if (this.blinkTimer <= 0 && this.blinkT < 0) {
      this.blinkT = 0
      this.blinkTimer = 2 + Math.random() * 4
      if (Math.random() < 0.2) this.blinkTimer = 0.25 // 偶爾連續眨兩下
    }
    let blink = 1
    if (this.blinkT >= 0) {
      this.blinkT += dt
      const k = this.blinkT / 0.16
      if (k >= 1) this.blinkT = -1
      else blink = 1 - Math.sin(k * Math.PI)
    }

    // ---------- 平滑套用 ----------
    const r = 9
    p.turn = dampAngle(p.turn, this.targetTurn, this.mode === 'idle' ? 1.8 : 4, dt)
    p.forward = damp(p.forward, tForward, 4, dt)
    p.bounce = damp(p.bounce, tBounce, 16, dt)
    p.breath = damp(p.breath, tBreath, r, dt)
    p.squash = damp(p.squash, tSquash, 14, dt)
    p.lean = damp(p.lean, tLean, 6, dt)
    p.sway = damp(p.sway, tSway, 8, dt)
    p.headYaw = damp(p.headYaw, tHeadYaw, 4.5, dt)
    p.headPitch = damp(p.headPitch, tHeadPitch, 6, dt)
    p.headRoll = damp(p.headRoll, tHeadRoll, 5, dt)
    this.eyeBase = damp(this.eyeBase, tEyeOpen, 10, dt)
    p.eyeOpen = this.eyeBase * blink
    p.happyEyes = damp(p.happyEyes, tHappy, 8, dt)
    p.mouthOpen = damp(p.mouthOpen, tMouth, 20, dt)
    p.tailWag = damp(p.tailWag, tTail, 12, dt)
    p.earWiggle = damp(p.earWiggle, tEar, 10, dt)
    p.blush = damp(p.blush, tBlush, 3, dt)
  }
}
