import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { GLYPHS } from './glyphs.js'
import { PIXEL_GLYPHS } from './pixelFont.js'
import { DEFAULT_PRESET } from './presets.js'

const FUNNY_PALETTE = [
  '#ff5e7e',
  '#ffd23f',
  '#3ce6b5',
  '#4ea8ff',
  '#b37bff',
  '#ff8c42',
]

export function createEllipsePoints(cx, cy, rx, ry, segments = 24, zDepth = 0.16) {
  const pts = []
  for (let i = 0; i < segments; i++) {
    const angle = (i / segments) * Math.PI * 2
    pts.push([
      cx + Math.cos(angle) * rx,
      cy + Math.sin(angle) * ry,
      Math.sin(angle * 2) * zDepth,
    ])
  }
  return pts
}

export const LIQUID_WORDMARK_STROKES = [
  // L
  {
    points: [
      [-5.48, 1.08, 0.08],
      [-5.48, 0.05, 0.18],
      [-5.46, -0.62, 0.15],
      [-5.36, -0.94, 0.1],
      [-5.08, -1.08, 0.05],
      [-4.34, -1.08, -0.06],
    ],
    radius: 0.35,
    swell: 0.18,
  },
  // I (1)
  {
    points: [
      [-3.34, 1.08, 0.08],
      [-3.34, 0.0, 0.28],
      [-3.34, -1.08, -0.04],
    ],
    radius: 0.35,
    swell: 0.22,
  },
  // Q oval
  {
    points: createEllipsePoints(-1.46, 0.02, 0.94, 1.08, 26, 0.16),
    radius: 0.34,
    closed: true,
    swell: 0.14,
    tubularSegments: 120,
  },
  // Q fluid tail
  {
    points: [
      [-1.06, -0.48, 0.32],
      [-0.72, -0.92, 0.38],
      [-0.28, -1.32, 0.24],
    ],
    radius: 0.29,
    swell: 0.2,
  },
  // U
  {
    points: [
      [0.42, 1.08, 0.06],
      [0.44, -0.44, 0.16],
      [0.68, -0.95, 0.2],
      [1.2, -1.08, 0.18],
      [1.72, -0.95, 0.08],
      [1.96, -0.44, 0.02],
      [1.98, 1.08, -0.06],
    ],
    radius: 0.345,
    swell: 0.18,
    tubularSegments: 118,
  },
  // I (2)
  {
    points: [
      [2.98, 1.08, -0.04],
      [2.98, 0.0, 0.26],
      [2.98, -1.08, 0.08],
    ],
    radius: 0.35,
    swell: 0.22,
  },
  // D closed loop
  {
    points: [
      [4.04, -0.72, 0.02],
      [4.04, 0.0, 0.1],
      [4.04, 0.72, 0.06],
      [4.22, 1.05, 0.09],
      [4.78, 1.06, 0.18],
      [5.36, 0.62, 0.24],
      [5.52, 0.0, 0.26],
      [5.36, -0.62, 0.18],
      [4.78, -1.06, 0.07],
      [4.22, -1.05, 0.02],
    ],
    radius: 0.34,
    closed: true,
    swell: 0.14,
    tubularSegments: 124,
  },
]

export const LIQUID_DROPLETS = [
  { pos: [-6.2, 1.15, 0.5], scale: 0.22, speed: 1.4, floatIntensity: 0.42 },
  { pos: [-4.0, 1.62, -0.25], scale: 0.13, speed: 1.8, floatIntensity: 0.55 },
  { pos: [-2.4, -1.55, 0.52], scale: 0.16, speed: 1.35, floatIntensity: 0.4 },
  { pos: [0.02, 1.65, 0.42], scale: 0.19, speed: 1.55, floatIntensity: 0.48 },
  { pos: [2.42, -1.5, 0.54], scale: 0.13, speed: 1.9, floatIntensity: 0.56 },
  { pos: [6.28, 0.9, 0.4], scale: 0.23, speed: 1.45, floatIntensity: 0.46 },
]

export function createInflatedStroke(
  points,
  { radius = 0.24, closed = false, swell = 0.16, tubularSegments = 76, radialSegments = 36 } = {}
) {
  const vectors = points.map((p) => new THREE.Vector3(p[0], p[1], p[2]))
  const curve = new THREE.CatmullRomCurve3(vectors, closed, 'centripetal', 0.5)
  const tubeGeo = new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, closed)

  const pos = tubeGeo.attributes.position
  const v = new THREE.Vector3()
  const center = new THREE.Vector3()
  const offset = new THREE.Vector3()
  const stride = radialSegments + 1

  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments
    curve.getPointAt(u, center)

    const inflation = closed
      ? 1 + swell * 0.5 * Math.sin(u * Math.PI * 4)
      : 1 + swell * Math.sin(u * Math.PI)

    for (let j = 0; j < stride; j++) {
      const idx = i * stride + j
      v.fromBufferAttribute(pos, idx)
      offset.subVectors(v, center).multiplyScalar(inflation)
      v.copy(center).add(offset)
      pos.setXYZ(idx, v.x, v.y, v.z)
    }
  }

  pos.needsUpdate = true
  tubeGeo.computeVertexNormals()

  const capGeos = closed
    ? []
    : [vectors[0], vectors[vectors.length - 1]].map((endPos) => {
        const cap = new THREE.SphereGeometry(radius, 28, 28)
        cap.translate(endPos.x, endPos.y, endPos.z)
        return cap
      })

  return [tubeGeo, ...capGeos]
}

function applyVertexColor(geometry, hexColor) {
  const color = new THREE.Color(hexColor)
  const count = geometry.attributes.position.count
  const colors = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    colors[i * 3] = color.r
    colors[i * 3 + 1] = color.g
    colors[i * 3 + 2] = color.b
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
}

function buildAdaptiveDroplets(width) {
  const halfW = Math.max(2.6, width / 2)
  return [
    { pos: [-halfW - 0.72, 1.08, 0.45], scale: 0.2, speed: 1.4, floatIntensity: 0.4 },
    { pos: [-halfW * 0.45, 1.54, -0.22], scale: 0.13, speed: 1.8, floatIntensity: 0.5 },
    { pos: [-halfW * 0.2, -1.46, 0.48], scale: 0.15, speed: 1.35, floatIntensity: 0.38 },
    { pos: [halfW * 0.32, 1.56, 0.38], scale: 0.17, speed: 1.55, floatIntensity: 0.45 },
    { pos: [halfW + 0.72, 0.82, 0.36], scale: 0.21, speed: 1.45, floatIntensity: 0.42 },
  ]
}

function buildPixel3DGeometry(rawText) {
  const chars = Array.from(typeof rawText === 'string' ? rawText : '')
  const bitmaps = []

  for (const ch of chars) {
    const bmp = PIXEL_GLYPHS[ch] ?? PIXEL_GLYPHS[ch.toUpperCase()] ?? null
    if (bmp) bitmaps.push(bmp)
  }

  if (bitmaps.length === 0) {
    return {
      geometry: null,
      bounds: { width: 6, height: 2.2 },
      droplets: LIQUID_DROPLETS,
    }
  }

  const cellPitch = 0.31
  const cubeXY = 0.278
  const cubeDepth = 0.82
  const charGap = cellPitch * 1.15

  const totalWidth =
    bitmaps.reduce((sum, bmp) => sum + bmp[0].length * cellPitch, 0) +
    charGap * Math.max(0, bitmaps.length - 1)

  const parts = []
  let cursorX = -totalWidth / 2
  const rows = 7
  const topY = ((rows - 1) * cellPitch) / 2

  for (const bmp of bitmaps) {
    const cols = bmp[0].length
    for (let r = 0; r < bmp.length; r++) {
      const rowStr = bmp[r]
      for (let c = 0; c < cols; c++) {
        if (rowStr[c] === '#') {
          const box = new THREE.BoxGeometry(cubeXY, cubeXY, cubeDepth)
          const x = cursorX + c * cellPitch + cellPitch * 0.5
          const y = topY - r * cellPitch
          box.translate(x, y, 0)
          parts.push(box)
        }
      }
    }
    cursorX += cols * cellPitch + charGap
  }

  if (parts.length === 0) {
    return {
      geometry: null,
      bounds: { width: Math.max(6, totalWidth), height: 2.2 },
      droplets: LIQUID_DROPLETS,
    }
  }

  const merged = mergeGeometries(parts, false)
  parts.forEach((geo) => geo.dispose())

  merged.computeBoundingBox()
  const center = new THREE.Vector3()
  const size = new THREE.Vector3()
  merged.boundingBox.getCenter(center)
  merged.boundingBox.getSize(size)
  merged.translate(-center.x, -center.y, 0)
  merged.computeBoundingBox()
  merged.boundingBox.getSize(size)

  return {
    geometry: merged,
    bounds: { width: size.x, height: size.y },
    droplets: buildAdaptiveDroplets(size.x),
  }
}

export function buildMergedLiquidGeometry(
  strokes = LIQUID_WORDMARK_STROKES,
  { radiusScale = 1, swellScale = 1 } = {}
) {
  const parts = strokes.flatMap((stroke) =>
    createInflatedStroke(stroke.points, {
      tubularSegments: 96,
      radialSegments: 44,
      ...stroke,
      radius: (stroke.radius ?? 0.34) * radiusScale,
      swell: (stroke.swell ?? 0.16) * swellScale,
    })
  )
  const merged = mergeGeometries(parts, false)
  parts.forEach((geo) => geo.dispose())
  merged.computeBoundingBox()
  return merged
}

export function buildTextLiquidGeometry(rawText, preset = DEFAULT_PRESET) {
  const text = typeof rawText === 'string' ? rawText : ''

  if (preset.geometryMode === 'pixel') {
    return buildPixel3DGeometry(text)
  }

  const isFunny = preset.geometryMode === 'funny'
  const radiusScale = preset.radiusScale ?? 1
  const swellScale = preset.swellScale ?? 1

  if (text === 'LIQUID' && !isFunny) {
    const geometry = buildMergedLiquidGeometry(LIQUID_WORDMARK_STROKES, {
      radiusScale,
      swellScale,
    })
    const size = new THREE.Vector3()
    geometry.boundingBox.getSize(size)
    return {
      geometry,
      bounds: { width: size.x, height: size.y },
      droplets: LIQUID_DROPLETS,
    }
  }

  const chars = Array.from(text)
  const tracking = isFunny ? 0.34 : 0.28
  const glyphEntries = []

  for (const ch of chars) {
    const glyph = GLYPHS[ch] ?? GLYPHS[ch.toUpperCase()] ?? null
    if (glyph) {
      glyphEntries.push(glyph)
    }
  }

  if (glyphEntries.length === 0) {
    return {
      geometry: null,
      bounds: { width: 6, height: 2.2 },
      droplets: LIQUID_DROPLETS,
    }
  }

  const totalWidth =
    glyphEntries.reduce((sum, g) => sum + g.width, 0) +
    tracking * Math.max(0, glyphEntries.length - 1)

  const parts = []
  let cursorX = -totalWidth / 2
  const isLong = glyphEntries.length > 10
  const tubularSegments = isLong ? 56 : 76
  const radialSegments = isLong ? 28 : 36

  let colorIdx = 0

  for (let i = 0; i < glyphEntries.length; i++) {
    const glyph = glyphEntries[i]
    const glyphParts = []

    for (const stroke of glyph.strokes) {
      const shiftedPoints = stroke.points.map(([px, py, pz]) => [px + cursorX, py, pz])
      const strokeParts = createInflatedStroke(shiftedPoints, {
        tubularSegments,
        radialSegments,
        ...stroke,
        radius: (stroke.radius ?? 0.24) * radiusScale,
        swell: (stroke.swell ?? 0.16) * swellScale,
      })
      glyphParts.push(...strokeParts)
    }

    if (glyph.dots) {
      for (const dot of glyph.dots) {
        const sphere = new THREE.SphereGeometry(dot.radius * radiusScale, 28, 28)
        sphere.translate(dot.pos[0] + cursorX, dot.pos[1], dot.pos[2])
        glyphParts.push(sphere)
      }
    }

    if (isFunny && glyphParts.length > 0) {
      const glyphCenterX = cursorX + glyph.width * 0.5
      const tiltZ = (i % 2 === 0 ? 1 : -1) * (0.09 + (i % 3) * 0.03)
      const bounceY = (i % 2 === 0 ? 0.14 : -0.11) + Math.sin(i * 1.7) * 0.04
      const scaleF = i % 2 === 0 ? 1.07 : 0.94
      const paletteColor = FUNNY_PALETTE[colorIdx % FUNNY_PALETTE.length]
      colorIdx += 1

      for (const g of glyphParts) {
        g.translate(-glyphCenterX, 0, 0)
        g.scale(scaleF, scaleF, scaleF * 1.08)
        g.rotateZ(tiltZ)
        g.translate(glyphCenterX, bounceY, (i % 2 === 0 ? 0.08 : -0.06))
        applyVertexColor(g, paletteColor)
      }
    }

    parts.push(...glyphParts)
    cursorX += glyph.width + tracking
  }

  if (parts.length === 0) {
    return {
      geometry: null,
      bounds: { width: Math.max(6, totalWidth), height: 2.2 },
      droplets: LIQUID_DROPLETS,
    }
  }

  const merged = mergeGeometries(parts, false)
  parts.forEach((geo) => geo.dispose())

  merged.computeBoundingBox()
  const center = new THREE.Vector3()
  const size = new THREE.Vector3()
  merged.boundingBox.getCenter(center)
  merged.boundingBox.getSize(size)

  merged.translate(-center.x, -center.y * 0.5, 0)
  merged.computeBoundingBox()
  merged.boundingBox.getSize(size)

  return {
    geometry: merged,
    bounds: { width: size.x, height: size.y },
    droplets: buildAdaptiveDroplets(size.x),
  }
}

export function attachLiquidShader(material, uniforms) {
  material.customProgramCacheKey = () => 'liquid-type-deform-v5'

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime
    shader.uniforms.uHover = uniforms.uHover
    shader.uniforms.uPulse = uniforms.uPulse
    shader.uniforms.uExaggeration = uniforms.uExaggeration
    shader.uniforms.uIsPixel = uniforms.uIsPixel
    shader.uniforms.uPointer3D = uniforms.uPointer3D

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uHover;
        uniform float uPulse;
        uniform float uExaggeration;
        uniform float uIsPixel;
        uniform vec3 uPointer3D;

        float liquidDisplacement(vec3 p, float t, float hover, float pulse, float exag, vec3 ptr) {
          float amp = 1.0 + exag * 1.15;
          float wave = sin(p.x * 1.3 + t * 1.15) * cos(p.y * 1.65 - t * 0.95) * 0.02 * amp;
          wave += sin(p.y * 2.2 + p.z * 2.0 + t * 1.5) * 0.011 * amp;

          float dist = length(p.xy - ptr.xy);
          float influence = exp(-dist * dist * 0.42);
          float ripple = sin(dist * 3.4 - t * 4.8) * 0.032 + 0.105;
          float bulge = hover * influence * ripple * (1.0 + exag * 0.65);

          float morphWave = pulse * sin(p.x * 2.2 - t * 8.0) * 0.055;

          return wave + bulge + morphWave;
        }`
      )
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
        if (uIsPixel < 0.5) {
          float eps = 0.035;
          float d0 = liquidDisplacement(position, uTime, uHover, uPulse, uExaggeration, uPointer3D);
          float dx = liquidDisplacement(position + vec3(eps, 0.0, 0.0), uTime, uHover, uPulse, uExaggeration, uPointer3D);
          float dy = liquidDisplacement(position + vec3(0.0, eps, 0.0), uTime, uHover, uPulse, uExaggeration, uPointer3D);
          float dz = liquidDisplacement(position + vec3(0.0, 0.0, eps), uTime, uHover, uPulse, uExaggeration, uPointer3D);
          vec3 grad = vec3(dx - d0, dy - d0, dz - d0) / eps;
          vec3 tangentGrad = grad - objectNormal * dot(grad, objectNormal);
          objectNormal = normalize(objectNormal - tangentGrad * 0.52);
        }`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        if (uIsPixel < 0.5) {
          float disp = liquidDisplacement(position, uTime, uHover, uPulse, uExaggeration, uPointer3D);
          transformed += normal * disp;
        } else {
          float distP = length(position.xy - uPointer3D.xy);
          float pushZ = uHover * exp(-distP * distP * 0.45) * 0.22;
          float idleZ = sin(position.x * 1.4 + uTime * 1.4) * cos(position.y * 1.4 - uTime * 1.1) * 0.03;
          transformed.z += pushZ + idleZ;
        }`
      )
  }

  material.needsUpdate = true
}
