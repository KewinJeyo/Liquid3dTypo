import { Component, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { LiquidWordmark } from './three/LiquidWordmark'
import { StudioLighting } from './three/StudioLighting'
import { DEFAULT_PRESET } from './three/presets'

class WebGLErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#9a9ea9',
            fontFamily: 'var(--font-mono)',
            fontSize: '0.75rem',
            letterSpacing: '0.12em',
            padding: '24px',
            textAlign: 'center',
          }}
        >
          WEBGL RENDERER UNAVAILABLE
        </div>
      )
    }
    return this.props.children
  }
}

function ResponsiveCamera({ boundsRef }) {
  const size = useThree((state) => state.size)

  useFrame((state, delta) => {
    const { camera } = state
    const aspect = size.width / Math.max(1, size.height)
    const fovRad = THREE.MathUtils.degToRad(camera.fov / 2)

    const width = boundsRef.current.width || 11.4
    const height = boundsRef.current.height || 2.8

    // Keep short words sculptural and long phrases completely inside the frame
    const halfSpanX = Math.max(aspect < 1 ? 4.4 : 4.8, width * 0.5 + (aspect < 1 ? 0.95 : 1.35))
    const halfSpanY = Math.max(2.45, height * 0.5 + 1.35)

    const distForX = halfSpanX / (Math.tan(fovRad) * Math.max(0.42, aspect))
    const distForY = halfSpanY / Math.tan(fovRad)
    const targetZ = Math.max(7.8, distForX, distForY)

    const damp = 1 - Math.exp(-6.5 * delta)
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, damp)
    camera.position.x = 0
    camera.position.y = -0.1
  })

  return null
}

export function LiquidTypeScene({
  text = 'LIQUID',
  pointerNdcRef,
  onReady,
  preset = DEFAULT_PRESET,
}) {
  const [ready, setReady] = useState(false)
  const boundsRef = useRef({ width: 11.4, height: 2.8 })

  const handleBoundsChange = (nextBounds) => {
    boundsRef.current = nextBounds
  }

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 1,
        touchAction: 'none',
        opacity: ready ? 1 : 0,
        transition: 'opacity 1.1s cubic-bezier(0.16, 1, 0.3, 1)',
      }}
      aria-label={`Interactive 3D typography displaying ${text || 'empty text'}`}
      role="img"
    >
      <WebGLErrorBoundary>
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, -0.1, 8.6], fov: 38, near: 0.1, far: 150 }}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.18,
          }}
          onCreated={() => {
            setReady(true)
            if (onReady) onReady()
          }}
        >
          <ResponsiveCamera boundsRef={boundsRef} />
          <StudioLighting />
          <LiquidWordmark
            text={text}
            pointerNdcRef={pointerNdcRef}
            onBoundsChange={handleBoundsChange}
            preset={preset}
          />
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  )
}
