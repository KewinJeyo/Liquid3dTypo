import { useEffect, useRef } from 'react'
import './UnderwaterAtmosphere.css'

export function UnderwaterAtmosphere() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const w = 260
    const h = 150
    canvas.width = w
    canvas.height = h

    const particles = Array.from({ length: 16 }, (_, idx) => ({
      x: ((idx * 37 + 11) % 100) / 100,
      y: ((idx * 61 + 7) % 100) / 100,
      r: idx % 5 === 0 ? 1.55 : 0.65 + (idx % 3) * 0.35,
      speed: 0.007 + (idx % 4) * 0.0035,
      drift: 0.35 + (idx % 5) * 0.2,
      alpha: idx % 5 === 0 ? 0.24 : 0.12 + (idx % 3) * 0.05,
      isBubble: idx % 5 === 0,
    }))

    const causticPools = Array.from({ length: 7 }, (_, idx) => ({
      cx: 0.14 + (idx / 6) * 0.72,
      cy: 0.22 + ((idx * 29) % 45) / 100,
      rx: 26 + (idx % 3) * 12,
      ry: 10 + (idx % 2) * 7,
      speed: 0.24 + (idx % 4) * 0.07,
      phase: idx * 1.15,
      isAqua: idx % 2 === 0,
    }))

    let rafId = 0
    const startTime = performance.now()

    const drawFrame = (now) => {
      const t = (now - startTime) * 0.001

      ctx.clearRect(0, 0, w, h)

      // Dark abyssal foundation with subtle teal & ocean-green depth
      const bg = ctx.createLinearGradient(0, 0, 0, h)
      bg.addColorStop(0, '#05090a')
      bg.addColorStop(0.38, '#071416')
      bg.addColorStop(0.72, '#071311')
      bg.addColorStop(1, '#050608')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, w, h)

      ctx.save()
      ctx.globalCompositeOperation = 'screen'

      // Soft descending water-surface refraction beams
      for (let ray = 0; ray < 4; ray++) {
        const sway = Math.sin(t * 0.19 + ray * 1.7) * 16
        const rx = w * (0.18 + ray * 0.21) + sway
        const rayGrad = ctx.createLinearGradient(rx - 14, 0, rx + 24, h * 0.86)
        rayGrad.addColorStop(0, 'rgba(122, 184, 176, 0.085)')
        rayGrad.addColorStop(0.45, 'rgba(32, 98, 92, 0.04)')
        rayGrad.addColorStop(1, 'rgba(5, 6, 8, 0)')

        ctx.fillStyle = rayGrad
        ctx.beginPath()
        ctx.moveTo(rx - 8, 0)
        ctx.lineTo(rx + 12, 0)
        ctx.lineTo(rx + 48, h * 0.88)
        ctx.lineTo(rx - 2, h * 0.88)
        ctx.closePath()
        ctx.fill()
      }

      // Organic caustic wave ribbons
      for (let band = 0; band < 5; band++) {
        const phase = t * (0.24 + band * 0.045) + band * 1.3
        const baseY = h * (0.16 + band * 0.15)
        ctx.beginPath()
        ctx.moveTo(0, baseY)

        for (let x = 0; x <= w; x += 10) {
          const nx = x / w
          const y =
            baseY +
            Math.sin(nx * 5.6 + phase) * 9.5 +
            Math.cos(nx * 10.2 - phase * 0.85) * 4.2
          ctx.lineTo(x, y)
        }

        ctx.strokeStyle =
          band % 2 === 0
            ? 'rgba(84, 154, 148, 0.095)'
            : 'rgba(34, 96, 88, 0.085)'
        ctx.lineWidth = 13 + band * 2.5
        ctx.lineCap = 'round'
        ctx.stroke()
      }

      // Dappled caustic light reflections drifting organically
      for (const pool of causticPools) {
        const px = pool.cx * w + Math.sin(t * pool.speed + pool.phase) * 18
        const py = pool.cy * h + Math.cos(t * pool.speed * 0.8 + pool.phase) * 9
        const angle = Math.sin(t * 0.25 + pool.phase) * 0.35

        ctx.save()
        ctx.translate(px, py)
        ctx.rotate(angle)
        const g = ctx.createRadialGradient(0, 0, 1, 0, 0, pool.rx)
        g.addColorStop(
          0,
          pool.isAqua ? 'rgba(130, 194, 186, 0.08)' : 'rgba(54, 126, 118, 0.075)'
        )
        g.addColorStop(1, 'rgba(5, 6, 8, 0)')
        ctx.fillStyle = g
        ctx.scale(1, pool.ry / pool.rx)
        ctx.beginPath()
        ctx.arc(0, 0, pool.rx, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }

      // Restrained suspended particles & micro-bubbles
      for (const p of particles) {
        const py = ((p.y - t * p.speed) % 1 + 1) % 1
        const px = p.x + Math.sin(t * p.drift + p.y * 6) * 0.016
        const xPos = px * w
        const yPos = py * h

        if (p.isBubble) {
          ctx.strokeStyle = `rgba(176, 218, 212, ${p.alpha})`
          ctx.lineWidth = 0.55
          ctx.beginPath()
          ctx.arc(xPos, yPos, p.r, 0, Math.PI * 2)
          ctx.stroke()
        } else {
          ctx.fillStyle = `rgba(148, 196, 190, ${p.alpha})`
          ctx.beginPath()
          ctx.arc(xPos, yPos, p.r, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      ctx.restore()

      if (!prefersReduced) {
        rafId = requestAnimationFrame(drawFrame)
      }
    }

    rafId = requestAnimationFrame(drawFrame)
    return () => cancelAnimationFrame(rafId)
  }, [])

  return (
    <div className="underwater-bg" aria-hidden="true">
      <canvas ref={canvasRef} className="underwater-bg__canvas" />
      <div className="underwater-bg__caustic-sheen" />
      <div className="underwater-bg__vignette" />
    </div>
  )
}
