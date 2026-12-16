type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext }

export async function playDescentTone() {
  const Context = window.AudioContext ?? (window as AudioWindow).webkitAudioContext
  if (!Context) return

  let context: AudioContext | undefined
  try {
    // Create and resume inside the tap handler, before any network or React work.
    context = new Context()
    await context.resume()

    const tone = context.createOscillator()
    const volume = context.createGain()
    const start = context.currentTime

    tone.frequency.value = 220
    volume.gain.setValueAtTime(0, start)
    volume.gain.linearRampToValueAtTime(0.08, start + 1.2)
    volume.gain.linearRampToValueAtTime(0, start + 2)
    tone.connect(volume).connect(context.destination)
    tone.onended = () => void context?.close().catch(() => {})
    tone.start(start)
    tone.stop(start + 2)
  } catch {
    await context?.close().catch(() => {})
  }
}
