import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { input } from './input'

/**
 * 綁定鍵盤與滑鼠事件。
 * - 點擊畫面會嘗試鎖定游標（Pointer Lock），鎖定後滑鼠移動直接控制鏡頭，以畫面中心瞄準。
 * - 若瀏覽器不允許鎖定（例如嵌入在 iframe 內），則退回「移動滑鼠即轉動鏡頭、以游標位置瞄準」。
 */
export function InputManager() {
  const gl = useThree((s) => s.gl)

  useEffect(() => {
    const el = gl.domElement
    let lockFailed = false

    const onKeyDown = (e: KeyboardEvent) => {
      input.keys.add(e.code)
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault()
    }
    const onKeyUp = (e: KeyboardEvent) => input.keys.delete(e.code)
    const onBlur = () => {
      input.keys.clear()
      if (input.leftHeld) {
        input.leftHeld = false
        input.buttonEvents.push({ button: 0, down: false, x: input.ndcX, y: input.ndcY })
      }
    }

    const updateNdc = (e: MouseEvent) => {
      const r = el.getBoundingClientRect()
      input.ndcX = ((e.clientX - r.left) / r.width) * 2 - 1
      input.ndcY = -((e.clientY - r.top) / r.height) * 2 + 1
    }

    let lastX: number | null = null
    let lastY: number | null = null
    const onMouseMove = (e: MouseEvent) => {
      if (input.locked) {
        input.mouseDX += e.movementX
        input.mouseDY += e.movementY
      } else {
        updateNdc(e)
        // 未鎖定時：以游標位移轉動鏡頭（靈敏度較低，方便同時指向動物）
        if (lastX !== null && lastY !== null) {
          input.mouseDX += (e.clientX - lastX) * 0.6
          input.mouseDY += (e.clientY - lastY) * 0.6
        }
        lastX = e.clientX
        lastY = e.clientY
      }
    }
    const onMouseLeave = () => {
      lastX = null
      lastY = null
    }

    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0 && e.button !== 2) return
      if (!input.locked && !lockFailed && document.pointerLockElement !== el) {
        // 第一次點擊只用來鎖定游標，不觸發互動
        try {
          const p = el.requestPointerLock() as unknown
          if (p && typeof (p as Promise<void>).catch === 'function') {
            ;(p as Promise<void>).catch(() => {
              lockFailed = true
            })
          }
        } catch {
          lockFailed = true
        }
        if (!lockFailed) return
      }
      if (!input.locked) updateNdc(e)
      if (e.button === 0) input.leftHeld = true
      input.buttonEvents.push({ button: e.button as 0 | 2, down: true, x: input.ndcX, y: input.ndcY })
    }
    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 0 && input.leftHeld) {
        input.leftHeld = false
        input.buttonEvents.push({ button: 0, down: false, x: input.ndcX, y: input.ndcY })
      }
    }
    const onContextMenu = (e: Event) => e.preventDefault()
    const onLockChange = () => {
      input.locked = document.pointerLockElement === el
      lastX = null
      lastY = null
    }
    const onLockError = () => {
      lockFailed = true
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
    el.addEventListener('mousedown', onMouseDown)
    el.addEventListener('mouseleave', onMouseLeave)
    el.addEventListener('contextmenu', onContextMenu)
    document.addEventListener('pointerlockchange', onLockChange)
    document.addEventListener('pointerlockerror', onLockError)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
      el.removeEventListener('mousedown', onMouseDown)
      el.removeEventListener('mouseleave', onMouseLeave)
      el.removeEventListener('contextmenu', onContextMenu)
      document.removeEventListener('pointerlockchange', onLockChange)
      document.removeEventListener('pointerlockerror', onLockError)
    }
  }, [gl])

  return null
}
