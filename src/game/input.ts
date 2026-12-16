/**
 * 輕量的輸入狀態（非 React state，避免重複渲染）。
 * 由 InputManager 綁定 DOM 事件，遊戲迴圈每幀讀取。
 */
export type MouseButtonEvent = { button: 0 | 2; down: boolean; x: number; y: number }

export const input = {
  keys: new Set<string>(),
  mouseDX: 0,
  mouseDY: 0,
  /** 指標在畫布中的 NDC 座標（未鎖定游標時用來瞄準） */
  ndcX: 0,
  ndcY: 0,
  locked: false,
  /** 待處理的滑鼠按鍵事件佇列 */
  buttonEvents: [] as MouseButtonEvent[],
  leftHeld: false,
}

export function consumeMouseDelta() {
  const d = { x: input.mouseDX, y: input.mouseDY }
  input.mouseDX = 0
  input.mouseDY = 0
  return d
}

export function axis() {
  const k = input.keys
  const f = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0)
  const r = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0)
  return { forward: f, right: r }
}
