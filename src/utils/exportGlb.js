import * as THREE from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { buildTextLiquidGeometry } from '../components/three/liquidGeometry.js'
import { DEFAULT_PRESET } from '../components/three/presets.js'

export async function generateGlbBlob(text, preset = DEFAULT_PRESET) {
  if (!text || !text.trim()) {
    throw new Error('Enter text before exporting a 3D model.')
  }

  const { geometry: liquidGeometry, droplets } = buildTextLiquidGeometry(text, preset)
  if (!liquidGeometry) {
    throw new Error('Enter at least one supported character before exporting GLB.')
  }

  const disposables = [liquidGeometry]

  try {
    const exportGroup = new THREE.Group()
    exportGroup.name = 'LiquidType_Wordmark'
    // Scale world units cleanly into meters (~1.8m wide for typical wordmark in Blender/viewers)
    exportGroup.scale.setScalar(0.15)

    const wordMaterial = new THREE.MeshPhysicalMaterial({
      name: `LiquidType_${preset.id}`,
      vertexColors: Boolean(preset.vertexColors),
      color: new THREE.Color(preset.material.color),
      metalness: preset.material.metalness,
      roughness: preset.material.roughness,
      clearcoat: preset.material.clearcoat,
      clearcoatRoughness: preset.material.clearcoatRoughness,
      iridescence: preset.material.iridescence,
      iridescenceIOR: preset.material.iridescenceIOR,
      emissive: new THREE.Color(preset.material.emissive),
      emissiveIntensity: preset.material.emissiveIntensity,
    })
    disposables.push(wordMaterial)

    const wordMesh = new THREE.Mesh(liquidGeometry, wordMaterial)
    wordMesh.name = 'Typography_Mesh'
    exportGroup.add(wordMesh)

    const isBoxParticle = preset.particleShape === 'box'
    const dropletMaterial = new THREE.MeshPhysicalMaterial({
      name: `LiquidType_${preset.id}_Droplets`,
      color: new THREE.Color(preset.vertexColors ? preset.glowColor : preset.material.color),
      metalness: preset.material.metalness,
      roughness: preset.material.roughness,
      clearcoat: preset.material.clearcoat,
      clearcoatRoughness: preset.material.clearcoatRoughness,
      iridescence: preset.material.iridescence,
      iridescenceIOR: preset.material.iridescenceIOR,
      emissive: new THREE.Color(preset.material.emissive),
      emissiveIntensity: preset.material.emissiveIntensity,
    })
    disposables.push(dropletMaterial)

    droplets.forEach((drop, idx) => {
      const geo = isBoxParticle
        ? new THREE.BoxGeometry(drop.scale * 1.45, drop.scale * 1.45, drop.scale * 1.45)
        : new THREE.SphereGeometry(drop.scale, 24, 24)
      disposables.push(geo)
      const mesh = new THREE.Mesh(geo, dropletMaterial)
      mesh.name = `Accent_${idx + 1}`
      mesh.position.set(...drop.pos)
      exportGroup.add(mesh)
    })

    const exporter = new GLTFExporter()
    const arrayBuffer = await exporter.parseAsync(exportGroup, {
      binary: true,
      onlyVisible: true,
    })

    if (!(arrayBuffer instanceof ArrayBuffer)) {
      throw new Error('GLTFExporter did not produce a binary GLB buffer.')
    }

    return new Blob([arrayBuffer], { type: 'model/gltf-binary' })
  } finally {
    disposables.forEach((d) => d.dispose())
  }
}
