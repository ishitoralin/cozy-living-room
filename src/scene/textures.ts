import * as THREE from 'three'

/**
 * 以 Canvas 在瀏覽器端產生的靜態貼圖（不需下載任何外部資源）。
 * 解析度刻意控制在 512 以內以節省記憶體。
 */
function canvasTexture(size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void, repeat?: [number, number]) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')!
  draw(ctx, size)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(...repeat)
  }
  return t
}

// 簡易可重現亂數
function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
}

export function woodFloorTexture() {
  return canvasTexture(
    512,
    (ctx, s) => {
      const r = rng(7)
      const rows = 8
      const h = s / rows
      for (let i = 0; i < rows; i++) {
        let x = -r() * s * 0.5
        while (x < s) {
          const w = s * (0.35 + r() * 0.4)
          const l = 80 + r() * 8
          ctx.fillStyle = `hsl(${30 + r() * 6}, ${42 + r() * 10}%, ${l - 4}%)`
          ctx.fillRect(x, i * h, w, h)
          // 木紋
          ctx.strokeStyle = `hsla(28, 40%, 55%, ${0.08 + r() * 0.06})`
          ctx.lineWidth = 1
          for (let g = 0; g < 4; g++) {
            const y = i * h + 4 + r() * (h - 8)
            ctx.beginPath()
            ctx.moveTo(x, y)
            ctx.bezierCurveTo(x + w * 0.3, y + (r() - 0.5) * 6, x + w * 0.6, y + (r() - 0.5) * 6, x + w, y)
            ctx.stroke()
          }
          ctx.fillStyle = 'rgba(120, 80, 50, 0.18)'
          ctx.fillRect(x, i * h, 2, h)
          x += w
        }
        ctx.fillStyle = 'rgba(120, 80, 50, 0.22)'
        ctx.fillRect(0, i * h, s, 2)
      }
    },
    [3, 3],
  )
}

export function rugTexture() {
  return canvasTexture(512, (ctx, s) => {
    const c = s / 2
    const rings = ['#f7c8c8', '#fbe3d0', '#f7c8c8', '#fff2e6', '#cfe6dc', '#fff2e6', '#f9d7d7']
    rings.forEach((col, i) => {
      ctx.fillStyle = col
      ctx.beginPath()
      ctx.arc(c, c, c * (1 - i * 0.13), 0, Math.PI * 2)
      ctx.fill()
    })
    // 小圓點花紋
    ctx.fillStyle = 'rgba(255,255,255,0.7)'
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2
      ctx.beginPath()
      ctx.arc(c + Math.cos(a) * c * 0.8, c + Math.sin(a) * c * 0.8, 6, 0, Math.PI * 2)
      ctx.fill()
    }
  })
}

export function tvScreenTexture() {
  return canvasTexture(512, (ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, 0, s)
    g.addColorStop(0, '#a8d8f0')
    g.addColorStop(0.65, '#dff1f7')
    g.addColorStop(0.66, '#bfe5b9')
    g.addColorStop(1, '#9fd39a')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, s, s)
    // 太陽
    ctx.fillStyle = '#fff3b0'
    ctx.beginPath()
    ctx.arc(s * 0.78, s * 0.22, s * 0.08, 0, Math.PI * 2)
    ctx.fill()
    // 雲
    ctx.fillStyle = '#ffffff'
    const cloud = (x: number, y: number, k: number) => {
      for (const [dx, dy, r] of [
        [0, 0, 1],
        [0.9, -0.3, 1.2],
        [1.9, 0, 0.9],
      ])
        ctx.beginPath(), ctx.arc(x + dx * 30 * k, y + dy * 30 * k, r * 30 * k, 0, Math.PI * 2), ctx.fill()
    }
    cloud(s * 0.15, s * 0.25, 1)
    cloud(s * 0.45, s * 0.4, 0.7)
    // 小山丘
    ctx.fillStyle = '#86c487'
    ctx.beginPath()
    ctx.ellipse(s * 0.3, s * 0.72, s * 0.4, s * 0.12, 0, Math.PI, 0)
    ctx.fill()
  })
}

/** 牆上掛畫（原創的簡單幾何插畫） */
export function artTexture(kind: 0 | 1) {
  return canvasTexture(256, (ctx, s) => {
    ctx.fillStyle = kind === 0 ? '#fff4e8' : '#eef6ff'
    ctx.fillRect(0, 0, s, s)
    if (kind === 0) {
      // 山與月亮
      ctx.fillStyle = '#ffd38a'
      ctx.beginPath()
      ctx.arc(s * 0.7, s * 0.3, s * 0.12, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#a7d7c5'
      ctx.beginPath()
      ctx.moveTo(0, s)
      ctx.lineTo(s * 0.35, s * 0.45)
      ctx.lineTo(s * 0.7, s)
      ctx.fill()
      ctx.fillStyle = '#f6b3b3'
      ctx.beginPath()
      ctx.moveTo(s * 0.35, s)
      ctx.lineTo(s * 0.7, s * 0.55)
      ctx.lineTo(s, s)
      ctx.fill()
    } else {
      // 圓圓的花
      const petals = ['#ffc2d1', '#ffd9a0', '#bfe3ff']
      petals.forEach((c, j) => {
        const cx = s * (0.3 + j * 0.2)
        const cy = s * (0.4 + (j % 2) * 0.15)
        ctx.strokeStyle = '#8cc9a0'
        ctx.lineWidth = 5
        ctx.beginPath()
        ctx.moveTo(cx, cy)
        ctx.lineTo(cx, s)
        ctx.stroke()
        ctx.fillStyle = c
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2
          ctx.beginPath()
          ctx.arc(cx + Math.cos(a) * 16, cy + Math.sin(a) * 16, 12, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.fillStyle = '#fff3a8'
        ctx.beginPath()
        ctx.arc(cx, cy, 10, 0, Math.PI * 2)
        ctx.fill()
      })
    }
  })
}

export function windowSkyTexture() {
  return canvasTexture(256, (ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, 0, s)
    g.addColorStop(0, '#bfe4ff')
    g.addColorStop(1, '#fff6e6')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, s, s)
    ctx.fillStyle = 'rgba(255,255,255,0.85)'
    for (const [x, y, r] of [
      [0.25, 0.3, 0.09],
      [0.35, 0.27, 0.11],
      [0.45, 0.31, 0.08],
      [0.7, 0.55, 0.07],
      [0.78, 0.52, 0.09],
    ]) {
      ctx.beginPath()
      ctx.arc(x * s, y * s, r * s, 0, Math.PI * 2)
      ctx.fill()
    }
  })
}
