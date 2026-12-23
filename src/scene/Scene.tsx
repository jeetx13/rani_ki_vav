import { Canvas, useThree } from '@react-three/fiber'
import { memo, useEffect, useMemo, useState } from 'react'
import { NoToneMapping } from 'three'
import { prepareDescentAudio } from '../audio/engine'
import { connectPerf, markTransitionFrame, markWarmup, perfEnabled } from '../lib/perf'
import { dampScroll } from '../lib/damp'
import { createFramePacer, frameIntervalReached } from '../lib/framePacing'
import { motionDuration } from '../lib/motion'
import { capturePhotoFrame, photoFrameEvent } from '../lib/photoFrame'
import { calibratedPixelRatio, calibratedQuality, createQualityGovernor, motionPixelFloor, qualityPixelCap, qualityTiers } from '../lib/quality'
import { useStore } from '../state/store'
import { hasDebugScrollPosition } from '../state/debug'
import { stillAt } from '../lib/stills'
import { motionPreference } from '../state/useScrollProgress'
import { scrollRange, updateProgress } from '../state/progress'
import CameraRig from './CameraRig'
import { applyTier, type FramePlan } from './frame'
import { disposeLighting, lightTextures, requestLightBake, type SceneLighting } from './lighting'
import { requestStoneBake } from './materials/stoneBakeClient'
import type { StoneBakeTiers } from './materials/stoneTextures'
import PostFx from './PostFx'
import World from './World'

const warmPoses = [0, .2, .45, .7, .88]
const idleInterval = 1000 / 30
const gateInterval = 1000 / 4
const inputEvents = ['scroll', 'wheel', 'pointermove', 'pointerdown', 'touchstart', 'keydown', 'input', 'change'] as const
const handheld = window.matchMedia('(pointer: coarse)').matches
const capFor = (quality: FramePlan['quality']) => Math.max(.75, Math.min(window.devicePixelRatio, qualityPixelCap(quality, handheld)))

type SceneProps = {
  debug: boolean
  onContextLost: () => void
  onReady: () => void
  onProgress: (progress: number) => void
  onFailure: () => void
}

function FrameSupport({ plan, debug, onContextLost, onReady, onProgress, onFailure }: SceneProps & {
  plan: FramePlan
}) {
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)
  const camera = useThree((state) => state.camera)
  const advance = useThree((state) => state.advance)
  const setDpr = useThree((state) => state.setDpr)

  useEffect(() => {
    let alive = true
    let frame = 0
    let wake: (() => void) | undefined
    let dirty = true
    let photoRequested = false
    let lastInput = performance.now()
    let lastRendered = 0
    let previousActive = false
    let animationTime = 0
    let transitionUntil = 0
    let gateNeedsFrame = false
    let gateFreezeUntil = 0
    let previousScrollTime = 0
    let previousTarget = useStore.getState().progress
    let stepSize = Math.abs(previousTarget - useStore.getState().smooth)
    let ratio = gl.getPixelRatio()
    let pendingIdleRatio: number | null = null
    let moving = false
    let lastCanvasWidth = gl.domElement.width
    let lastCanvasHeight = gl.domElement.height
    let lastCanvasRatio = ratio
    const context = gl.getContext() as WebGL2RenderingContext
    const pendingFrames: WebGLSync[] = []
    const pacer = createFramePacer()
    let governor: ReturnType<typeof createQualityGovernor> | undefined
    const directToneMapping = gl.toneMapping
    const tracker = perfEnabled ? connectPerf(gl) : undefined
    const initialTier = useStore.getState().quality

    function changeRatio(next: number) {
      if (ratio === next) return
      ratio = next
      setDpr(next)
    }

    function changeTier(quality: FramePlan['quality']) {
      plan.quality = quality
      applyTier(scene, quality)
    }

    function render(time: number, report = true) {
      if (report) tracker?.begin(plan.quality)
      advance(time)
      if (report) capturePhotoFrame(gl.domElement, useStore.getState().depth)
      if (report) tracker?.end()
      if (debug && report) {
        const { calls, triangles, points } = gl.info.render
        Object.assign(gl.domElement.dataset, { drawCalls: calls, triangles, points, programs: gl.info.programs?.length })
      }
    }

    function schedule() {
      if (alive && !document.hidden && !frame) frame = requestAnimationFrame(tick)
    }

    function updateCameraProgress(now: number) {
      if ((debug && hasDebugScrollPosition()) || useStore.getState().interactionPaused) return
      const range = scrollRange()
      const progress = range ? Math.min(1, Math.max(0, window.scrollY / range)) : 0
      const smooth = useStore.getState().smooth
      const dt = previousScrollTime ? Math.min(.25, (now - previousScrollTime) / 1000) : 1 / 60
      const velocity = (progress - previousTarget) / Math.max(dt, 1 / 120)
      if (progress !== previousTarget) stepSize = Math.abs(progress - smooth)
      previousTarget = progress
      previousScrollTime = now
      const reduced = motionPreference.matches
      const atTarget = reduced || Math.abs(progress - smooth) < .0001
      const pose = reduced ? stillAt(progress) : atTarget ? progress : dampScroll(smooth, progress, dt, velocity, stepSize)
      updateProgress(progress, pose, reduced ? pose : progress)
    }

    function tick(now: number) {
      frame = 0
      if (!alive || document.hidden) return
      const state = useStore.getState()
      if (state.mode === 'reading') return
      if (state.interactionPaused && !photoRequested) {
        const currentRatio = gl.getPixelRatio()
        if (canvas.width === lastCanvasWidth && canvas.height === lastCanvasHeight && currentRatio === lastCanvasRatio) return
        lastCanvasWidth = canvas.width
        lastCanvasHeight = canvas.height
        lastCanvasRatio = currentRatio
        dirty = false
        render(animationTime, false)
        return
      }
      if (transitionUntil) {
        markTransitionFrame(now)
        if (now < transitionUntil) {
          // Keep the prepared plateau frame available to the compositor during the Gate fade.
          schedule()
          return
        }
        transitionUntil = 0
        lastRendered = 0
      }
      const gate = state.mode === 'gate'
      const demand = motionPreference.matches || (debug && state.audioStatus === 'idle')
      const active = !gate && !demand && now - lastInput < 1500
      const nextMoving = !gate && !demand && now - lastInput < 750
      moving = nextMoving
      if (!demand && active !== previousActive && active) pacer.reset()
      previousActive = active
      const elapsed = lastRendered ? now - lastRendered : 0
      if ((gate && !gateNeedsFrame && (now < gateFreezeUntil || (!demand && elapsed < gateInterval))) ||
          (demand && !dirty) || (!demand && !active && !dirty && elapsed < (gate ? gateInterval : idleInterval))) {
        if (!demand) schedule()
        return
      }
      if (active && elapsed > 0 && !frameIntervalReached(elapsed, pacer.interval)) {
        schedule()
        return
      }
      // Keep only two current poses in flight. When both fences are still
      // pending, the next render reads the latest scroll position instead of
      // queueing a stale camera pose behind the GPU.
      if (!debug) {
        for (let index = pendingFrames.length - 1; index >= 0; index--) {
          const pending = pendingFrames[index]
          const status = context.clientWaitSync(pending, 0, 0)
          if (status !== context.TIMEOUT_EXPIRED) {
            context.deleteSync(pending)
            pendingFrames.splice(index, 1)
          }
        }
        if (pendingFrames.length >= 2) {
          schedule()
          return
        }
      }
      updateCameraProgress(now)
      const currentState = useStore.getState()
      const takePhoto = photoRequested
      photoRequested = false
      if (currentState.quality !== plan.quality) {
        changeTier(currentState.quality)
        changeRatio(debug ? capFor(currentState.quality) : Math.min(ratio, capFor(currentState.quality)))
        governor?.reset(now)
      }
      if (takePhoto && !debug) {
        changeRatio(capFor(currentState.quality))
        moving = false
      }
      if (!moving && pendingIdleRatio !== null && now - lastInput >= 1500) {
        changeRatio(Math.min(pendingIdleRatio, capFor(currentState.quality)))
        pendingIdleRatio = null
      }
      if (moving && !debug && elapsed > 0) {
        const next = governor?.sample(currentState.quality, ratio, capFor(currentState.quality), elapsed, now, motionPixelFloor)
        if (next) {
          if (next.ratio < ratio) changeRatio(next.ratio)
          else pendingIdleRatio = next.ratio
          if (next.quality !== currentState.quality) {
            changeTier(next.quality)
            useStore.setState({ quality: next.quality })
          }
        }
      }
      dirty = false
      lastRendered = now
      animationTime += elapsed / 1000
      lastCanvasWidth = canvas.width
      lastCanvasHeight = canvas.height
      lastCanvasRatio = gl.getPixelRatio()
      render(animationTime)
      if (!debug) {
        const pending = context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE, 0)
        if (pending) {
          pendingFrames.push(pending)
          context.flush()
        }
      }
      if (active && elapsed > 0) pacer.sample(elapsed)
      if (gate) {
        if (gateNeedsFrame) {
          drainGPU()
          gateNeedsFrame = false
          onReady()
        }
      }
      if (!demand) schedule()
    }

    function activity(event?: Event) {
      lastInput = performance.now()
      dirty = true
      const mode = useStore.getState().mode
      if (mode === 'gate' && (event?.type === 'pointerdown' || event?.type === 'keydown')) gateFreezeUntil = lastInput + 1200
      if (!plan.warming && mode !== 'reading') schedule()
    }

    function photoActivity() {
      photoRequested = true
      activity()
    }

    function visibility() {
      if (plan.warming) return
      cancelAnimationFrame(frame)
      frame = 0
      lastRendered = 0
      previousScrollTime = 0
      pendingFrames.forEach((pending) => context.deleteSync(pending))
      pendingFrames.length = 0
      tracker?.resume()
      governor?.reset(performance.now(), 1500)
      if (!document.hidden) {
        activity()
        if (gateNeedsFrame) schedule()
      }
    }

    function nextFrame() {
      return new Promise<void>((resolve) => {
        wake = resolve
        frame = requestAnimationFrame(() => { frame = 0; wake = undefined; resolve() })
      })
    }

    function drainGPU() {
      // A synchronous one-pixel readback behind the Gate waits for actual raster work,
      // including the software renderer's command queue, without changing the scene.
      const context = gl.getContext()
      context.readPixels(0, 0, 1, 1, context.RGBA, context.UNSIGNED_BYTE, new Uint8Array(4))
    }

    function measurePose(pose: number, timer: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null) {
      const query = timer ? context.createQuery() : null
      const started = performance.now()
      if (query && timer) context.beginQuery(timer.TIME_ELAPSED_EXT, query)
      plan.pose = pose
      render(0, false)
      if (query && timer) context.endQuery(timer.TIME_ELAPSED_EXT)
      drainGPU()
      let result = performance.now() - started
      let gpuMeasured = false
      if (query && timer) {
        if (!context.getParameter(timer.GPU_DISJOINT_EXT) && context.getQueryParameter(query, context.QUERY_RESULT_AVAILABLE)) {
          result = Number(context.getQueryParameter(query, context.QUERY_RESULT)) / 1e6
          gpuMeasured = true
        }
        context.deleteQuery(query)
      }
      return { milliseconds: result, gpuMeasured }
    }

    async function warm() {
      const started = performance.now()
      await nextFrame()
      if (!alive) return
      // Invisible pose passes only need enough pixels to exercise every warmed program.
      // The presented frame still uses the selected tier's full initial DPR.
      changeRatio(.4)
      const tiers = [...qualityTiers.filter((tier) => tier !== initialTier), initialTier]
      const heavyPoses = [.2, .45, .7, .88]
      const totalPasses = qualityTiers.length * (warmPoses.length + heavyPoses.length * 2) + 1
      let completed = 0
      for (const quality of tiers) {
        changeTier(quality)
        gl.toneMapping = quality === 'high' ? NoToneMapping : directToneMapping
        gl.setRenderTarget(quality === 'high' ? plan.compileTarget : null)
        if (typeof gl.compileAsync === 'function') await gl.compileAsync(scene, camera)
        else gl.compile(scene, camera)
        if (!alive) return
        gl.setRenderTarget(null)
        for (const pose of warmPoses) {
          await nextFrame()
          if (!alive) return
          plan.pose = pose
          render(0, false)
          drainGPU()
          onProgress(++completed / totalPasses)
        }
      }
      const timer = context.getExtension('EXT_disjoint_timer_query_webgl2') as {
        TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number
      } | null
      const calibration: Partial<Record<FramePlan['quality'], number>> = {}
      let calibrationGpuComplete = Boolean(timer)
      for (const quality of qualityTiers) {
        changeTier(quality)
        changeRatio(capFor(quality))
        gl.toneMapping = quality === 'high' ? NoToneMapping : directToneMapping
        gl.setRenderTarget(quality === 'high' ? plan.compileTarget : null)
        let worst = 0
        for (const pose of heavyPoses) {
          measurePose(pose, timer) // Drop the first pose frame after each tier change.
          const sample = measurePose(pose, timer)
          if (!sample.gpuMeasured) calibrationGpuComplete = false
          worst = Math.max(worst, sample.milliseconds)
          onProgress(++completed / totalPasses)
          onProgress(++completed / totalPasses)
        }
        calibration[quality] = worst
      }
      gl.setRenderTarget(null)
      await nextFrame()
      if (!alive) return
      const selectedQuality = debug ? initialTier : calibrationGpuComplete ? calibratedQuality(calibration) : 'medium'
      const selectedGpuMs = calibrationGpuComplete ? calibration[selectedQuality] ?? Infinity : Infinity
      changeTier(selectedQuality)
      gl.toneMapping = selectedQuality === 'high' ? NoToneMapping : directToneMapping
      if (selectedQuality !== useStore.getState().quality) useStore.setState({ quality: selectedQuality })
      changeRatio(calibratedPixelRatio(selectedQuality, capFor(selectedQuality), selectedGpuMs))
      plan.pose = null
      gl.setRenderTarget(null)
      plan.warming = false
      // Present the real initial pose and drain warm-up work before enabling the Gate.
      lastCanvasWidth = canvas.width
      lastCanvasHeight = canvas.height
      lastCanvasRatio = gl.getPixelRatio()
      render(0)
      drainGPU()
      markWarmup(gl, performance.now() - started, {
        gpuMs: Object.fromEntries(Object.entries(calibration).map(([quality, ms]) => [quality, Number(ms.toFixed(2))])),
        source: calibrationGpuComplete ? 'EXT_disjoint_timer_query_webgl2'
          : timer ? 'incomplete-gpu-query; synchronous-readback-wall-time' : 'synchronous-readback-wall-time',
      })
      gl.domElement.dataset.warmed = 'true'
      governor = createQualityGovernor(performance.now())
      lastRendered = performance.now()
      lastInput = lastRendered
      onProgress(1)
      onReady()
      if (useStore.getState().mode === 'experience') activity()
      else if (!motionPreference.matches && !debug) {
        dirty = false
        schedule()
      }
    }

    const canvas = gl.domElement
    const unsubscribe = useStore.subscribe((state, previous) => {
      if (state.mode !== previous.mode) {
        lastRendered = 0
        if (state.mode === 'experience' && previous.mode === 'gate' && !motionPreference.matches) {
          transitionUntil = performance.now() + motionDuration.gate
        } else transitionUntil = 0
        if (state.mode === 'gate' && !plan.warming) {
          gateNeedsFrame = true
          schedule()
        }
      }
      if (state.smooth !== previous.smooth) {
        dirty = true
        if (!plan.warming && state.mode !== 'reading') schedule()
      } else if (state.sun !== previous.sun || state.quality !== previous.quality ||
          state.mode !== previous.mode || state.audioStatus !== previous.audioStatus ||
          state.interactionPaused !== previous.interactionPaused) activity()
    })
    function handleResize() {
      if (!plan.warming && useStore.getState().mode !== 'reading') {
        dirty = true
        schedule()
      }
    }
    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : undefined
    resizeObserver?.observe(canvas)
    inputEvents.forEach((event) => window.addEventListener(event, activity, { passive: true }))
    window.addEventListener('resize', activity)
    window.addEventListener(photoFrameEvent, photoActivity)
    motionPreference.addEventListener('change', activity)
    document.addEventListener('visibilitychange', visibility)
    canvas.addEventListener('webglcontextlost', onContextLost)
    void warm().catch(() => { if (alive) onFailure() })
    return () => {
      alive = false
      cancelAnimationFrame(frame)
      resizeObserver?.disconnect()
      pendingFrames.forEach((pending) => context.deleteSync(pending))
      wake?.()
      tracker?.dispose()
      unsubscribe()
      inputEvents.forEach((event) => window.removeEventListener(event, activity))
      window.removeEventListener('resize', activity)
      window.removeEventListener(photoFrameEvent, photoActivity)
      motionPreference.removeEventListener('change', activity)
      document.removeEventListener('visibilitychange', visibility)
      canvas.removeEventListener('webglcontextlost', onContextLost)
    }
  }, [gl, scene, camera, advance, setDpr, plan, debug, onContextLost, onReady, onProgress, onFailure])
  return null
}

export default memo(function Scene(props: SceneProps) {
  const [initialTier] = useState(() => useStore.getState().quality)
  const initialRatio = capFor(initialTier)
  const plan = useMemo<FramePlan>(() => ({ quality: initialTier, pose: 0, warming: true, compileTarget: null }), [initialTier])
  const [lighting, setLighting] = useState<{
    textures: SceneLighting; milliseconds: number; reduced: boolean; stoneBake: StoneBakeTiers
  }>()
  const { onFailure } = props
  useEffect(() => {
    let alive = true
    let textures: SceneLighting | undefined
    const job = requestLightBake()
    const stoneJob = requestStoneBake()
    // Prepare the silent audio graph during the existing worker bake, after
    // the static Gate has painted and before the user can begin the descent.
    if (useStore.getState().mode === 'gate') prepareDescentAudio()
    void Promise.all([job.result, stoneJob.result]).then(([bake, stoneBake]) => {
      if (!alive) return
      textures = lightTextures(bake)
      setLighting({ textures, milliseconds: bake.milliseconds, reduced: bake.reduced, stoneBake })
      job.cancel()
      stoneJob.cancel()
    }, () => {
      job.cancel()
      stoneJob.cancel()
      if (alive) onFailure()
    })
    return () => {
      alive = false
      job.cancel()
      stoneJob.cancel()
      if (textures) disposeLighting(textures)
    }
  }, [onFailure])
  // Touch devices use the adaptive render scale for edge smoothing. Desktop
  // retains native antialiasing for the full-resolution resting view.
  const glOptions = useMemo(() => ({ antialias: !handheld && initialTier !== 'lite', alpha: false,
    powerPreference: 'high-performance' as const }), [initialTier])
  if (!lighting) return null
  return (
    <Canvas aria-hidden="true" frameloop="never" camera={{ near: .1, far: 220 }} gl={glOptions}
      onCreated={({ gl }) => {
        Object.assign(gl.domElement.dataset, { lightBakeMs: lighting.milliseconds, lightBakeReduced: lighting.reduced })
        for (const field of new Set(Object.values(lighting.textures))) {
          gl.initTexture(field.ao)
          field.sun.forEach(texture => gl.initTexture(texture))
        }
      }} dpr={initialRatio} style={{ pointerEvents: 'none' }}>
      <CameraRig debug={props.debug} plan={plan} />
      <World plan={plan} debug={props.debug} lighting={lighting.textures} stoneBake={lighting.stoneBake} />
      <PostFx plan={plan} />
      <FrameSupport {...props} plan={plan} />
    </Canvas>
  )
})
