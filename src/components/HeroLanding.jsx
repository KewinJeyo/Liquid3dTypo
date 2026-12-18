import { useEffect, useRef, useState } from 'react'
import { LiquidTypeScene } from './LiquidTypeScene'
import { PazhamporiModal } from './PazhamporiModal'
import { UnderwaterAtmosphere } from './UnderwaterAtmosphere'
import './HeroLanding.css'

export function HeroLanding({ onOpenStudio }) {
  const pointerNdcRef = useRef({ x: 0, y: 0 })
  const [creditsOpen, setCreditsOpen] = useState(false)
  const [pazhamporiOpen, setPazhamporiOpen] = useState(false)

  useEffect(() => {
    if (!creditsOpen) return
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setCreditsOpen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [creditsOpen])

  const handleStagePointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1
    const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1)
    pointerNdcRef.current.x = Math.max(-1, Math.min(1, nx))
    pointerNdcRef.current.y = Math.max(-1, Math.min(1, ny))
  }

  const handleStagePointerLeave = () => {
    pointerNdcRef.current.x = 0
    pointerNdcRef.current.y = 0
  }

  return (
    <main
      className="hero-stage"
      onPointerDown={handleStagePointerMove}
      onPointerMove={handleStagePointerMove}
      onPointerUp={handleStagePointerLeave}
      onPointerCancel={handleStagePointerLeave}
      onPointerLeave={handleStagePointerLeave}
      onClick={() => {
        if (creditsOpen) setCreditsOpen(false)
      }}
    >
      <UnderwaterAtmosphere />

      <LiquidTypeScene text="LEVEL UP" pointerNdcRef={pointerNdcRef} />

      <div className="hero-hud">
        <header>
        </header>

        <div className="hero-hud__bottom">
          <div className="hero-center-stack">
            <h1 className="hero-title hero-enter hero-enter--2">
              Creativity has NO limits.
            </h1>
            <button
              type="button"
              className="btn-coral hero-enter hero-enter--3"
              onClick={onOpenStudio}
            >
              Create Your Type
            </button>
          </div>

          <div
            className="hero-credits-wrap hero-enter hero-enter--3"
            onClick={(e) => e.stopPropagation()}
          >
            {creditsOpen && (
              <div
                className="hero-credits-panel"
                role="dialog"
                aria-label="Project credits"
              >
                <div className="hero-credits-panel__head">
                  <span>Credits</span>
                  <button
                    type="button"
                    className="hero-credits-panel__close"
                    aria-label="Close credits"
                    onClick={() => setCreditsOpen(false)}
                  >
                    Close
                  </button>
                </div>

                <p className="hero-credits-panel__note">
                  Thanks for visiting. Yes, I made this instead of studying 😁.
                </p>

                <p className="hero-credits-panel__author">
                  Crafted by Kewin Jeyo &copy; 2026
                </p>

                <div className="hero-credits-panel__links">
                  <a
                    href="https://www.linkedin.com/in/kevin-k-jeyo"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Let&apos;s connect
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setCreditsOpen(false)
                      setPazhamporiOpen(true)
                    }}
                  >
                    Buy me a pazhampori ☕
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              className="hero-credits-link"
              aria-expanded={creditsOpen}
              onClick={() => setCreditsOpen((prev) => !prev)}
            >
              CREDITS
            </button>
          </div>
        </div>
      </div>

      {pazhamporiOpen && (
        <PazhamporiModal source="home" onClose={() => setPazhamporiOpen(false)} />
      )}
    </main>
  )
}
