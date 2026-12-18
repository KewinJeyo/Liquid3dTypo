import * as THREE from 'three'
import { attachLiquidShader, buildTextLiquidGeometry } from '../components/three/liquidGeometry.js'
import { DEFAULT_PRESET } from '../components/three/presets.js'

function createStudioEnvironmentTexture(renderer) {
  const envScene = new THREE.Scene()
  envScene.background = new THREE.Color('#050507')

  const addPanel = ({ color, intensity, position, rotation, scale, isRing = false }) => {
    const matColor = new THREE.Color(color).multiplyScalar(intensity)
    const mat = new THREE.MeshBasicMaterial({
      color: matColor,
      side: THREE.DoubleSide,
      toneMapped: false,
    })
    const geo = isRing ? new THREE.RingGeometry(0.25, 0.5, 64) : new THREE.PlaneGeometry(1, 1)
    const mesh = new THREE.Mesh(geo, mat)
    mesh.position.set(...position)
    if (rotation) mesh.rotation.set(...rotation)
    mesh.scale.set(scale[0], scale[1], scale[2] ?? 1)
    envScene.add(mesh)
  }

  addPanel({
    color: '#ffffff',
    intensity: 6.0,
    position: [0, 5.5, 2.5],
    rotation: [Math.PI / 2.5, 0, 0],
    scale: [18, 2.4, 1],
  })
  addPanel({
    color: '#c7d6f2',
    intensity: 4.2,
    position: [-8.5, 1.4, 2.2],
    rotation: [0, Math.PI / 2.3, 0],
    scale: [11, 3.6, 1],
  })
  addPanel({
    color: '#f6efe8',
    intensity: 3.5,
    position: [8.5, -0.6, 2.4],
    rotation: [0, -Math.PI / 2.3, 0],
    scale: [11, 3.2, 1],
  })
  addPanel({
    color: '#8c95a8',
    intensity: 1.7,
    position: [0, -5.2, 1.5],
    rotation: [-Math.PI / 2.2, 0, 0],
    scale: [18, 4.2, 1],
  })
  addPanel({
    color: '#ffffff',
    intensity: 2.6,
    position: [0, 0.4, -5.5],
    scale: [11, 11, 1],
    isRing: true,
  })

  const pmrem = new THREE.PMREMGenerator(renderer)
  pmrem.compileEquirectangularShader()
  const renderTarget = pmrem.fromScene(envScene, 0.02)

  envScene.traverse((obj) => {
    if (obj.isMesh) {
      obj.geometry.dispose()
      obj.material.dispose()
    }
  })
  pmrem.dispose()

  return renderTarget
}

export async function renderExportRaster({
  text,
  preset = DEFAULT_PRESET,
  scaleFactor = 2,
  format = 'png',
  backgroundColor = '#050608',
}) {
  if (!text || !text.trim()) {
    throw new Error('Enter text before exporting an image.')
  }

  const isPng = format === 'png'
  const baseWidth = 1200
  const baseHeight = 675

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    premultipliedAlpha: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  })

  const disposables = []
  let envRT = null

  try {
    const maxDim = Math.min(
      renderer.capabilities.maxRenderbufferSize || 4096,
      renderer.capabilities.maxTextureSize || 4096
    )
    const targetW = baseWidth * scaleFactor
    const targetH = baseHeight * scaleFactor
    const clampRatio = targetW > maxDim ? maxDim / targetW : 1
    const width = Math.round(targetW * clampRatio)
    const height = Math.round(targetH * clampRatio)

    renderer.setPixelRatio(1)
    renderer.setSize(width, height, false)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.18
    renderer.outputColorSpace = THREE.SRGBColorSpace

    const scene = new THREE.Scene()
    if (isPng) {
      scene.background = null
      renderer.setClearColor(0x000000, 0)
    } else {
      const bg = new THREE.Color(backgroundColor || '#050608')
      scene.background = bg
      renderer.setClearColor(bg, 1)
    }

    envRT = createStudioEnvironmentTexture(renderer)
    scene.environment = envRT.texture

    scene.add(new THREE.AmbientLight('#ffffff', 0.22))
    const keyLight = new THREE.DirectionalLight('#ffffff', 2.45)
    keyLight.position.set(3, 4.5, 7)
    scene.add(keyLight)

    const rimLight = new THREE.PointLight(preset.glowColor, 18, 24)
    rimLight.position.set(-6, -3, 5)
    scene.add(rimLight)

    const { geometry: liquidGeometry, bounds, droplets } = buildTextLiquidGeometry(text, preset)
    if (!liquidGeometry) {
      throw new Error('Enter at least one supported character before exporting.')
    }
    disposables.push(liquidGeometry)

    const uniforms = {
      uTime: { value: 0.4 },
      uHover: { value: 0 },
      uPulse: { value: 0 },
      uExaggeration: { value: preset.exaggeration ?? 0 },
      uIsPixel: { value: preset.geometryMode === 'pixel' ? 1 : 0 },
      uPointer3D: { value: new THREE.Vector3(0, 0, 0) },
    }

    const mainMat = new THREE.MeshPhysicalMaterial({
      vertexColors: Boolean(preset.vertexColors),
      color: preset.material.color,
      metalness: preset.material.metalness,
      roughness: preset.material.roughness,
      clearcoat: preset.material.clearcoat,
      clearcoatRoughness: preset.material.clearcoatRoughness,
      iridescence: preset.material.iridescence,
      iridescenceIOR: preset.material.iridescenceIOR,
      iridescenceThicknessRange: [120, 440],
      envMapIntensity: preset.material.envMapIntensity,
      emissive: preset.material.emissive,
      emissiveIntensity: preset.material.emissiveIntensity,
    })
    attachLiquidShader(mainMat, uniforms)
    disposables.push(mainMat)

    const group = new THREE.Group()
    group.add(new THREE.Mesh(liquidGeometry, mainMat))

    const isBoxParticle = preset.particleShape === 'box'
    const dropletMat = new THREE.MeshPhysicalMaterial({
      color: preset.vertexColors ? preset.glowColor : preset.material.color,
      metalness: preset.material.metalness,
      roughness: preset.material.roughness,
      clearcoat: preset.material.clearcoat,
      clearcoatRoughness: preset.material.clearcoatRoughness,
      iridescence: preset.material.iridescence,
      iridescenceIOR: preset.material.iridescenceIOR,
      envMapIntensity: preset.material.envMapIntensity,
      emissive: preset.material.emissive,
      emissiveIntensity: preset.material.emissiveIntensity,
    })
    disposables.push(dropletMat)

    for (const drop of droplets) {
      const geo = isBoxParticle
        ? new THREE.BoxGeometry(drop.scale * 1.45, drop.scale * 1.45, drop.scale * 1.45)
        : new THREE.SphereGeometry(drop.scale, 32, 32)
      disposables.push(geo)
      const mesh = new THREE.Mesh(geo, dropletMat)
      mesh.position.set(...drop.pos)
      if (isBoxParticle) {
        mesh.rotation.set(0.35, 0.45, 0.15)
      }
      group.add(mesh)
    }

    // Subtle heroic angle so 3D depth faces & highlights read clearly
    group.rotation.set(0.05, -0.06, 0)
    scene.add(group)

    const aspect = width / height
    const camera = new THREE.PerspectiveCamera(38, aspect, 0.1, 150)
    const fovRad = THREE.MathUtils.degToRad(camera.fov / 2)
    const halfSpanX = Math.max(4.6, bounds.width * 0.5 + 1.35)
    const halfSpanY = Math.max(2.35, bounds.height * 0.5 + 1.25)
    const distForX = halfSpanX / (Math.tan(fovRad) * aspect)
    const distForY = halfSpanY / Math.tan(fovRad)
    camera.position.set(0, 0.04, Math.max(7.6, distForX, distForY))
    camera.lookAt(0, 0, 0)
    camera.updateProjectionMatrix()

    renderer.render(scene, camera)

    const mimeType = isPng ? 'image/png' : 'image/jpeg'
    const quality = isPng ? undefined : 0.94

    const blob = await new Promise((resolve, reject) => {
      renderer.domElement.toBlob(
        (result) => {
          if (result) resolve(result)
          else reject(new Error(`Failed to encode ${format.toUpperCase()} image.`))
        },
        mimeType,
        quality
      )
    })

    return blob
  } finally {
    disposables.forEach((d) => d.dispose())
    if (envRT) envRT.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
  }
}
