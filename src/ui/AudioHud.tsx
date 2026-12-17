import { useEffect, useState } from 'react'
import { readAudioPeak, recoverAudio } from '../audio/engine'
import { debugAudioMeter } from '../state/debug'
import { useStore } from '../state/store'

function AudioMeter() {
  const [peak, setPeak] = useState(0)
  useEffect(() => {
    const timer = window.setInterval(() => setPeak(readAudioPeak()), 60)
    return () => clearInterval(timer)
  }, [])

  const decibels = 20 * Math.log10(peak)
  return (
    <div className="audio-meter">
      <meter aria-label="Master peak level" min={0} max={1} value={peak} />
      <span>{peak < .001 ? '−∞' : decibels.toFixed(1)} dBFS</span>
    </div>
  )
}

export default function AudioHud() {
  const status = useStore((state) => state.audioStatus)
  const hint = useStore((state) => state.audioSilentHint)

  useEffect(() => {
    if (!hint) return
    const timer = window.setTimeout(() => useStore.setState({ audioSilentHint: false }), 5500)
    return () => clearTimeout(timer)
  }, [hint])

  return (
    <>
      {debugAudioMeter && <AudioMeter />}
      {(status === 'blocked' || hint) && (
        <div className="audio-notice">
          {status === 'blocked' && (
            <button type="button" onClick={() => { useStore.setState({ audioOn: true }); void recoverAudio() }}>
              Tap to enable sound
            </button>
          )}
          {hint && <p role="status">Turn off silent mode for sound.</p>}
        </div>
      )}
    </>
  )
}
