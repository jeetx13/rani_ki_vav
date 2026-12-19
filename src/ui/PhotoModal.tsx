import { useEffect, useState } from 'react'
import { premiumCopy, shareCopy } from '../content/copy'
import { requestPhotoFrame } from '../lib/photoFrame'

export default function PhotoModal() {
  const [image, setImage] = useState<{ blob: Blob; url: string }>()
  const [error, setError] = useState(false)
  useEffect(() => {
    let alive = true
    let url: string | undefined
    const controller = new AbortController()
    void document.fonts.ready.then(() => requestPhotoFrame(controller.signal)).then(blob => {
      if (!alive) return
      url = URL.createObjectURL(blob)
      setImage({ blob, url })
    }, () => { if (alive) setError(true) })
    return () => {
      alive = false
      controller.abort()
      if (url) URL.revokeObjectURL(url)
    }
  }, [])

  function download() {
    if (!image) return
    const link = document.createElement('a')
    link.href = image.url
    link.download = 'rani-ki-vav-photo.png'
    link.click()
  }

  async function share() {
    if (!image) return
    const files = [new File([image.blob], 'rani-ki-vav-photo.png', { type: 'image/png' })]
    try {
      if (navigator.share && navigator.canShare?.({ files })) {
        await navigator.share({ files, text: premiumCopy.hashtag })
        return
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return
    }
    download()
  }

  return (
    <>
      <h2 id="info-heading">{premiumCopy.photo}</h2>
      {image && <img className="share-card" src={image.url} width={1080} height={1350} alt={premiumCopy.photo} />}
      <div className="share-actions">
        <button type="button" disabled={!image} onClick={share}>{shareCopy.share}</button>
        <button type="button" disabled={!image} onClick={download}>{shareCopy.save}</button>
      </div>
      {error && <p role="status">{shareCopy.imageUnavailable}</p>}
    </>
  )
}
