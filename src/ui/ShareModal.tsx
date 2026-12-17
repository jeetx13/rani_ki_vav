import { useEffect, useRef, useState } from 'react'
import { closingCopy, shareCopy } from '../content/copy'
import { drawShareCard, shareDepth, shareMessage, shareUrl } from '../lib/shareCard'
import { useStore } from '../state/store'

export default function ShareModal() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const depth = useStore(({ maxDepth }) => shareDepth(maxDepth))
  const url = shareUrl()
  const [png, setPng] = useState<Blob>()
  const [status, setStatus] = useState('')
  const [manualCopy, setManualCopy] = useState(false)

  useEffect(() => {
    let alive = true
    const node = canvas.current!
    async function renderCard() {
      await Promise.all([
        document.fonts.load('600 124px "Cormorant Garamond"'),
        document.fonts.load('400 30px Inter'),
        document.fonts.load('400 23px "IBM Plex Mono"'),
      ])
      if (!alive) return
      drawShareCard(node, depth, url)
      node.toBlob((blob) => {
        if (!alive) return
        if (blob) setPng(blob)
        else setStatus(shareCopy.imageUnavailable)
      }, 'image/png')
    }
    void renderCard().catch(() => { if (alive) setStatus(shareCopy.imageUnavailable) })
    return () => { alive = false }
  }, [depth, url])

  function saveImage() {
    if (!png) return
    const image = URL.createObjectURL(png)
    const link = document.createElement('a')
    link.href = image
    link.download = 'rani-ki-vav-depth.png'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(image), 60_000)
  }

  async function share() {
    if (!png) return
    const files = [new File([png], 'rani-ki-vav-depth.png', { type: 'image/png' })]
    try {
      if (navigator.share && navigator.canShare?.({ files })) {
        await navigator.share({ files, text: shareMessage(depth, url) })
        return
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return
    }
    saveImage()
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url)
      setManualCopy(false)
      setStatus(shareCopy.copied)
    } catch {
      setManualCopy(true)
      setStatus(shareCopy.selectLink)
    }
  }

  return (
    <>
      <h2 id="info-heading">{closingCopy.buttons[0]}</h2>
      <canvas ref={canvas} className="share-card" width={1080} height={1350} role="img"
        aria-label={`I descended ${depth} m into Rani ki Vav (illustrative depth)`} />
      <div className="share-actions">
        <button type="button" disabled={!png} onClick={share}>{shareCopy.share}</button>
        <button type="button" disabled={!png} onClick={saveImage}>{shareCopy.save}</button>
        <button type="button" onClick={copyLink}>{shareCopy.copy}</button>
      </div>
      <p role="status">{status}</p>
      {manualCopy && <input className="share-link" aria-label={shareCopy.copy} value={url} readOnly
        ref={(node) => { node?.focus(); node?.select() }} />}
    </>
  )
}
