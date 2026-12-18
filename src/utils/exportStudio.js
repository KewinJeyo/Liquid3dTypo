import { getExportFilename, triggerBlobDownload } from './exportFilename.js'
import { generateGlbBlob } from './exportGlb.js'
import { renderExportRaster } from './exportRaster.js'

export async function exportStudioArtwork({
  text,
  preset,
  format,
  scaleFactor = 2,
  jpgBackground = '#050608',
}) {
  const filename = getExportFilename(text, format)

  if (format === 'png' || format === 'jpg') {
    const blob = await renderExportRaster({
      text,
      preset,
      scaleFactor,
      format,
      backgroundColor: jpgBackground,
    })
    triggerBlobDownload(blob, filename)
    return { filename, size: blob.size }
  }

  if (format === 'glb') {
    const blob = await generateGlbBlob(text, preset)
    triggerBlobDownload(blob, filename)
    return { filename, size: blob.size }
  }

  throw new Error(`Unsupported export format: ${format}`)
}
