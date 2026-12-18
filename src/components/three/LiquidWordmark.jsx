import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Float } from '@react-three/drei'
import * as THREE from 'three'
import { attachLiquidShader, buildTextLiquidGeometry } from './liquidGeometry'
import { DEFAULT_PRESET } from './presets'

export function LiquidWordmark({
  text = 'LIQUID',
  pointerNdcRef,
  onBoundsChange,
  preset = DEFAULT_PRESET,
}) {
  const groupRef = useRef(null)
  const keyLightRef = useRef(null)
  const rimLightRef = useRef(null)
  const materialRef = useRef(null)
  const dropletMatsRef = useRef([])
  const hoverTargetRef = useRef(0)
  const transitionScaleRef = useRef(1)
  const localPointerTargetRef = useRef(new THREE.Vector3(0, 0, 0))

  const presetRef = useRef(preset)
  const targetColorRef = useRef(new THREE.Color(preset.material.color))
  const targetEmissiveRef = useRef(new THREE.Color(preset.material.emissive))
  const targetGlowLightRef = useRef(new THREE.Color(preset.glowColor))

  useEffect(() => {
    presetRef.current = preset
    targetColorRef.current.set(preset.material.color)
    targetEmissiveRef.current.set(preset.material.emissive)
    targetGlowLightRef.current.set(preset.glowColor)
  }, [preset])

  const uniformsRef = useRef({
    uTime: { value: 0 },
    uHover: { value: 0 },
    uPulse: { value: 0 },
    uExaggeration: { value: preset.exaggeration ?? 0 },
    uIsPixel: { value: preset.geometryMode === 'pixel' ? 1 : 0 },
    uPointer3D: { value: new THREE.Vector3(0, 0, 0) },
  })

  useEffect(() => {
    if (materialRef.current) {
      attachLiquidShader(materialRef.current, uniformsRef.current)
    }
  }, [preset.vertexColors])

  const { geometry: liquidGeometry, bounds, droplets } = useMemo(
    () => buildTextLiquidGeometry(text, preset),
    [text, preset]
  )

  useEffect(() => {
    if (onBoundsChange) {
      onBoundsChange(bounds)
    }
    uniformsRef.current.uPulse.value = 1
    transitionScaleRef.current = 0.93
  }, [bounds, onBoundsChange])

  useEffect(() => {
    return () => {
      if (liquidGeometry) liquidGeometry.dispose()
    }
  }, [liquidGeometry])

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime
    uniformsRef.current.uTime.value = t

    const active = presetRef.current
    const isPixel = active.geometryMode === 'pixel'
    const damp = 1 - Math.exp(-5.5 * delta)
    const matDamp = 1 - Math.exp(-7.0 * delta)

    uniformsRef.current.uHover.value = THREE.MathUtils.lerp(
      uniformsRef.current.uHover.value,
      hoverTargetRef.current,
      damp
    )
    uniformsRef.current.uPulse.value = THREE.MathUtils.lerp(
      uniformsRef.current.uPulse.value,
      0,
      1 - Math.exp(-6.0 * delta)
    )
    uniformsRef.current.uExaggeration.value = THREE.MathUtils.lerp(
      uniformsRef.current.uExaggeration.value,
      active.exaggeration ?? 0,
      matDamp
    )
    uniformsRef.current.uIsPixel.value = isPixel ? 1 : 0
    uniformsRef.current.uPointer3D.value.lerp(localPointerTargetRef.current, damp * 1.4)

    const mat = materialRef.current
    if (mat) {
      const m = active.material
      mat.color.lerp(targetColorRef.current, matDamp)
      mat.emissive.lerp(targetEmissiveRef.current, matDamp)
      mat.metalness = THREE.MathUtils.lerp(mat.metalness, m.metalness, matDamp)
      mat.roughness = THREE.MathUtils.lerp(mat.roughness, m.roughness, matDamp)
      mat.clearcoat = THREE.MathUtils.lerp(mat.clearcoat, m.clearcoat, matDamp)
      mat.clearcoatRoughness = THREE.MathUtils.lerp(
        mat.clearcoatRoughness,
        m.clearcoatRoughness,
        matDamp
      )
      mat.iridescence = THREE.MathUtils.lerp(mat.iridescence, m.iridescence, matDamp)
      mat.envMapIntensity = THREE.MathUtils.lerp(mat.envMapIntensity, m.envMapIntensity, matDamp)
      mat.emissiveIntensity = THREE.MathUtils.lerp(
        mat.emissiveIntensity,
        m.emissiveIntensity,
        matDamp
      )
    }

    const dropletColor = active.vertexColors ? targetGlowLightRef.current : targetColorRef.current
    for (const dMat of dropletMatsRef.current) {
      if (!dMat) continue
      dMat.color.lerp(dropletColor, matDamp)
      dMat.emissive.lerp(targetEmissiveRef.current, matDamp)
      dMat.metalness = THREE.MathUtils.lerp(dMat.metalness, active.material.metalness, matDamp)
      dMat.roughness = THREE.MathUtils.lerp(dMat.roughness, active.material.roughness, matDamp)
      dMat.envMapIntensity = THREE.MathUtils.lerp(
        dMat.envMapIntensity,
        active.material.envMapIntensity,
        matDamp
      )
      dMat.iridescence = THREE.MathUtils.lerp(
        dMat.iridescence,
        active.material.iridescence,
        matDamp
      )
    }

    transitionScaleRef.current = THREE.MathUtils.lerp(
      transitionScaleRef.current,
      1,
      1 - Math.exp(-9.0 * delta)
    )

    if (groupRef.current) {
      const floatSpeed = active.geometryMode === 'funny' ? 0.95 : 0.65
      const floatAmp = active.geometryMode === 'funny' ? 0.14 : 0.1
      const targetRotY = pointerNdcRef.current.x * 0.24 + Math.sin(t * 0.42) * 0.05
      const targetRotX = -pointerNdcRef.current.y * 0.16 + Math.cos(t * 0.34) * 0.035
      const targetPosY = 0.22 + Math.sin(t * floatSpeed) * floatAmp

      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetRotY, damp)
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetRotX, damp)
      groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, targetPosY, damp)
      groupRef.current.scale.setScalar(transitionScaleRef.current)
    }

    if (keyLightRef.current) {
      keyLightRef.current.position.x = THREE.MathUtils.lerp(
        keyLightRef.current.position.x,
        pointerNdcRef.current.x * 7.5,
        damp
      )
      keyLightRef.current.position.y = THREE.MathUtils.lerp(
        keyLightRef.current.position.y,
        3.5 + pointerNdcRef.current.y * 4.5,
        damp
      )
    }

    if (rimLightRef.current) {
      rimLightRef.current.color.lerp(targetGlowLightRef.current, matDamp)
    }
  })

  const updatePointerInteraction = (e) => {
    hoverTargetRef.current = 1
    if (groupRef.current) {
      const localPt = groupRef.current.worldToLocal(e.point.clone())
      localPointerTargetRef.current.copy(localPt)
    }
  }

  const releaseInteraction = () => {
    hoverTargetRef.current = 0
  }

  const hitWidth = Math.max(8, bounds.width + 2.4)
  const hitHeight = Math.max(3.6, bounds.height + 1.6)
  const isBoxParticle = preset.particleShape === 'box'

  return (
    <>
      <directionalLight
        ref={keyLightRef}
        position={[3, 4.5, 7]}
        intensity={2.45}
        color="#ffffff"
      />
      <pointLight
        ref={rimLightRef}
        position={[-6, -3, 5]}
        intensity={18}
        distance={24}
        color={preset.glowColor}
      />

      <group ref={groupRef} position={[0, 0.22, 0]}>
        <mesh
          position={[0, 0, 0.25]}
          onPointerEnter={updatePointerInteraction}
          onPointerDown={updatePointerInteraction}
          onPointerMove={updatePointerInteraction}
          onPointerUp={releaseInteraction}
          onPointerCancel={releaseInteraction}
          onPointerLeave={releaseInteraction}
        >
          <planeGeometry args={[hitWidth, hitHeight]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>

        {liquidGeometry && (
          <mesh geometry={liquidGeometry}>
            <meshPhysicalMaterial
              key={preset.vertexColors ? 'vc' : 'std'}
              ref={materialRef}
              vertexColors={preset.vertexColors}
              color={preset.material.color}
              metalness={preset.material.metalness}
              roughness={preset.material.roughness}
              clearcoat={preset.material.clearcoat}
              clearcoatRoughness={preset.material.clearcoatRoughness}
              iridescence={preset.material.iridescence}
              iridescenceIOR={preset.material.iridescenceIOR}
              iridescenceThicknessRange={[120, 440]}
              envMapIntensity={preset.material.envMapIntensity}
              emissive={preset.material.emissive}
              emissiveIntensity={preset.material.emissiveIntensity}
            />
          </mesh>
        )}

        {droplets.map((drop, idx) => (
          <Float
            key={idx}
            speed={drop.speed}
            rotationIntensity={isBoxParticle ? 0.8 : 0.3}
            floatIntensity={drop.floatIntensity}
          >
            <mesh position={drop.pos}>
              {isBoxParticle ? (
                <boxGeometry args={[drop.scale * 1.45, drop.scale * 1.45, drop.scale * 1.45]} />
              ) : (
                <sphereGeometry args={[drop.scale, 32, 32]} />
              )}
              <meshPhysicalMaterial
                ref={(m) => {
                  dropletMatsRef.current[idx] = m
                }}
                color={preset.vertexColors ? preset.glowColor : preset.material.color}
                metalness={preset.material.metalness}
                roughness={preset.material.roughness}
                clearcoat={preset.material.clearcoat}
                clearcoatRoughness={preset.material.clearcoatRoughness}
                iridescence={preset.material.iridescence}
                iridescenceIOR={preset.material.iridescenceIOR}
                envMapIntensity={preset.material.envMapIntensity}
                emissive={preset.material.emissive}
                emissiveIntensity={preset.material.emissiveIntensity}
              />
            </mesh>
          </Float>
        ))}
      </group>
    </>
  )
}
