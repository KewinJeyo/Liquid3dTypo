import { useEffect, useRef, useState } from 'react'
import { LiquidTypeScene } from './LiquidTypeScene'
import { PazhamporiModal } from './PazhamporiModal'
import { UnderwaterAtmosphere } from './UnderwaterAtmosphere'
import { DEFAULT_PRESET, PRESETS } from './three/presets'
import { getExportFilename } from '../utils/exportFilename'
import { exportStudioArtwork } from '../utils/exportStudio'
import './StudioPage.css'

const DEFAULT_TEXT = 'LIQUID'
const MAX_CHARS = 16

const EXPORT_FORMATS = [
  { id: 'png', label: 'PNG' },
  { id: 'jpg', label: 'JPG' },
  { id: 'glb', label: 'GLB' },
]

const JPG_BG_SWATCHES = ['#050608', '#09181a', '#f4f5f8']

export function StudioPage({ onBackHome }) {
  const [text, setText] = useState(DEFAULT_TEXT)
  const [activePresetId, setActivePresetId] = useState(DEFAULT_PRESET.id)
  const [exportOpen, setExportOpen] = useState(false)
  const [exportFormat, setExportFormat] = useState('png')
  const [rasterScale, setRasterScale] = useState(2)
  const [jpgBackground, setJpgBackground] = useState('#050608')
  const [isExporting, setIsExporting] = useState(false)
  const [exportError, setExportError] = useState('')
  const [supportModalOpen, setSupportModalOpen] = useState(false)

  const pointerNdcRef = useRef({ x: 0, y: 0 })

  const activePreset = PRESETS.find((p) => p.id === activePresetId) ?? DEFAULT_PRESET

  useEffect(() => {
    if (!exportOpen) return
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isExporting) {
        setExportOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [exportOpen, isExporting])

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

  const handleTextChange = (e) => {
    setText(e.target.value.slice(0, MAX_CHARS))
  }

  const handleExport = async () => {
    if (isExporting) return
    setExportError('')
    setIsExporting(true)

    try {
      await exportStudioArtwork({
        text,
        preset: activePreset,
        format: exportFormat,
        scaleFactor: rasterScale,
        jpgBackground,
      })
      setExportOpen(false)
      setSupportModalOpen(true)
    } catch (err) {
      setExportError(err?.message || 'Export failed. Please try again.')
    } finally {
      setIsExporting(false)
    }
  }

  const isEmpty = text.trim().length === 0
  const previewFilename = getExportFilename(text, exportFormat)

  return (
    <main
      className="studio-stage"
      onPointerDown={handleStagePointerMove}
      onPointerMove={handleStagePointerMove}
      onPointerUp={handleStagePointerLeave}
      onPointerCancel={handleStagePointerLeave}
      onPointerLeave={handleStagePointerLeave}
      onClick={() => {
        if (exportOpen && !isExporting) {
          setExportOpen(false)
        }
      }}
    >
      <UnderwaterAtmosphere />

      <div
        className="studio-stage__ambient"
        aria-hidden="true"
        style={{
          background: `radial-gradient(ellipse 56% 42% at 50% 45%, ${activePreset.ambientGlow} 0%, rgba(28, 76, 74, 0.08) 42%, transparent 74%)`,
        }}
      />

      <LiquidTypeScene
        text={text}
        pointerNdcRef={pointerNdcRef}
        preset={activePreset}
      />

      {isEmpty && (
        <div className="studio-empty-hint" aria-live="polite">
          Type below to sculpt
        </div>
      )}

      <div className="studio-hud">
        <header className="studio-hud__top">
          <button
            type="button"
            className="studio-back-link"
            onClick={onBackHome}
          >
            Back to Home
          </button>

          <div
            className="studio-top-actions studio-enter studio-enter--1"
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="studio-export-wrap">
              <button
                type="button"
                className="studio-export-trigger"
                aria-expanded={exportOpen}
                onClick={() => {
                  setExportError('')
                  setExportOpen((prev) => !prev)
                }}
              >
                Export
              </button>

              {exportOpen && (
                <div
                  className="studio-export-menu"
                  role="dialog"
                  aria-label="Export artwork"
                >
                  <div className="studio-export-field">
                    <span className="studio-export-label">Format</span>
                    <div
                      className="studio-export-segmented"
                      role="tablist"
                      aria-label="Export format"
                    >
                      {EXPORT_FORMATS.map((fmt) => {
                        const active = fmt.id === exportFormat
                        return (
                          <button
                            key={fmt.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            disabled={isExporting}
                            className={`studio-export-seg-btn ${active ? 'is-active' : ''}`}
                            onClick={() => {
                              setExportFormat(fmt.id)
                              setExportError('')
                            }}
                          >
                            {fmt.label}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {(exportFormat === 'png' || exportFormat === 'jpg') && (
                    <div className="studio-export-field">
                      <span className="studio-export-label">Scale</span>
                      <div className="studio-export-segmented">
                        {[2, 4].map((scale) => (
                          <button
                            key={scale}
                            type="button"
                            disabled={isExporting}
                            className={`studio-export-seg-btn ${
                              rasterScale === scale ? 'is-active' : ''
                            }`}
                            onClick={() => setRasterScale(scale)}
                          >
                            {scale}x
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {exportFormat === 'jpg' && (
                    <div className="studio-export-field">
                      <span className="studio-export-label">Background</span>
                      <div className="studio-export-bg-controls">
                        {JPG_BG_SWATCHES.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            disabled={isExporting}
                            aria-label={`Set background ${hex}`}
                            className={`studio-export-swatch ${
                              jpgBackground.toLowerCase() === hex ? 'is-active' : ''
                            }`}
                            style={{ backgroundColor: hex }}
                            onClick={() => setJpgBackground(hex)}
                          />
                        ))}
                        <label
                          className="studio-export-picker"
                          style={{ backgroundColor: jpgBackground }}
                          title="Choose custom background colour"
                        >
                          <input
                            type="color"
                            value={jpgBackground}
                            disabled={isExporting}
                            onChange={(e) => setJpgBackground(e.target.value)}
                            aria-label="Custom JPG background colour"
                          />
                        </label>
                      </div>
                    </div>
                  )}

                  {exportError && (
                    <p className="studio-export-error" role="alert">
                      {exportError}
                    </p>
                  )}

                  <button
                    type="button"
                    className="studio-download-btn"
                    disabled={isExporting || isEmpty}
                    onClick={handleExport}
                  >
                    {isExporting
                      ? `Downloading...`
                      : `Download ${previewFilename}`}
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="studio-hud__bottom studio-enter studio-enter--2">
          <div
            className="studio-input-shell"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <input
              type="text"
              className="studio-input"
              value={text}
              onChange={handleTextChange}
              maxLength={MAX_CHARS}
              placeholder="Enter words..."
              aria-label="Enter text for 3D liquid typography"
              spellCheck={false}
              autoComplete="off"
            />

            <div className="studio-input-meta">
              {text !== DEFAULT_TEXT && (
                <button
                  type="button"
                  className="studio-reset-btn"
                  onClick={() => setText(DEFAULT_TEXT)}
                  title="Reset to LIQUID"
                >
                  ⟳
                </button>
              )}
              <span className="studio-char-count" aria-live="polite">
                {text.length}/{MAX_CHARS}
              </span>
            </div>
          </div>

          <div
            className="studio-presets"
            role="radiogroup"
            aria-label="3D Typography Style Presets"
            onPointerDown={(e) => e.stopPropagation()}
          >
            {PRESETS.map((preset) => {
              const isSelected = preset.id === activePresetId
              return (
                <button
                  key={preset.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  className={`studio-preset-btn ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => setActivePresetId(preset.id)}
                >
                  <span
                    className={`studio-preset-swatch ${
                      preset.geometryMode === 'pixel' ? 'is-pixel' : ''
                    }`}
                    style={{ background: preset.swatch }}
                    aria-hidden="true"
                  />
                  <span>{preset.name}</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {supportModalOpen && (
        <PazhamporiModal onClose={() => setSupportModalOpen(false)} />
      )}
    </main>
  )
}
