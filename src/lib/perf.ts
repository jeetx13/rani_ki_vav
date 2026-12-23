import type { WebGLRenderer } from 'three'
import type { Quality } from './quality'
import { useStore } from '../state/store'

export const perfEnabled = new URLSearchParams(window.location.search).get('perf') === '1'

const samples: number[] = []
const canvases = new WeakSet<HTMLCanvasElement>()
let mounts = 0
let longtasks = 0
let clickedAt: number | null = null
let previousFrame: number | null = null
let firstFastFrame: number | null = null
let worstStartupFrame: number | null = null
let gpuMs: number | null = null
let renderer: WebGLRenderer | null = null
let rendererName: string | null = null
let canvasResizes = 0
let lastCanvasSize: [number, number] | null = null
let tier: Quality | null = null
let warmupProgramCount: number | null = null
let warmupMs: number | null = null
let calibrationGpuMs: Record<string, number> | null = null
let calibrationSource: string | null = null
let programPeakAfterWarmup: number | null = null
let worstTransitionFrameMs: number | null = null
let renderedFrames = 0
let transitionPrevious: number | null = null
const transitionFrames: { atMs: number; frameMs: number }[] = []

export function markWarmup(gl: WebGLRenderer, ms: number, calibration?: { gpuMs: Record<string, number>; source: string }) {
  if (!perfEnabled) return
  warmupProgramCount = gl.info.programs?.length ?? null
  programPeakAfterWarmup = warmupProgramCount
  warmupMs = ms
  calibrationGpuMs = calibration?.gpuMs ?? null
  calibrationSource = calibration?.source ?? null
  samples.length = 0
  previousFrame = null
}

export function markDescend() {
  if (!perfEnabled) return
  clickedAt = performance.now()
  previousFrame = null
  firstFastFrame = null
  worstStartupFrame = null
  worstTransitionFrameMs = null
  transitionPrevious = clickedAt
  transitionFrames.length = 0
  samples.length = 0
}

export function markTransitionFrame(now: number) {
  if (!perfEnabled || clickedAt === null || transitionPrevious === null) return
  // An input can be delivered within an already-started animation frame. Keep
  // the click timestamp until the first actual subsequent frame, avoiding a
  // negative interval and counting only elapsed post-click time.
  if (now <= transitionPrevious) return
  if (transitionPrevious < clickedAt + 700) {
    const frameMs = now - transitionPrevious
    transitionFrames.push({ atMs: now - clickedAt, frameMs })
    worstTransitionFrameMs = Math.max(worstTransitionFrameMs ?? 0, frameMs)
    transitionPrevious = now
  } else {
    transitionPrevious = null
  }
}

export function perfReport() {
  const sorted = [...samples].sort((a, b) => b - a)
  const ascending = [...sorted].reverse()
  const slowest = sorted.slice(0, Math.ceil(sorted.length * .01))
  const p95FrameMs = ascending.length ? ascending[Math.ceil(ascending.length * .95) - 1] : null
  const worstFrameMs = sorted[0] ?? null
  const skippedFrames = samples.filter((ms) => ms > 25).length
  const fps = (frames: number[]) => frames.length
    ? 1000 * frames.length / frames.reduce((sum, ms) => sum + ms, 0)
    : null
  return {
    fpsAverage: fps(samples), fps1PercentLow: fps(slowest),
    frameMs: samples.at(-1) ?? null, p95FrameMs, worstFrameMs, skippedFrames, gpuMs,
    canvasResizes, rendererName,
    sampleCount: samples.length,
    drawCalls: renderer?.info.render.calls ?? null,
    triangles: renderer?.info.render.triangles ?? null,
    pixelRatio: renderer?.getPixelRatio() ?? null,
    canvasSize: renderer ? [renderer.domElement.width, renderer.domElement.height] : null,
    tier, longtasks, canvasMounts: mounts,
    descendToFirstUnder40Ms: firstFastFrame,
    worstStartupFrameMs: worstStartupFrame,
    programCount: renderer?.info.programs?.length ?? null,
    warmupProgramCount, warmupMs, calibrationGpuMs, calibrationSource, programPeakAfterWarmup, worstTransitionFrameMs,
    renderedFrames, transitionFrames: [...transitionFrames],
    cameraProgress: useStore.getState().smooth,
  }
}

declare global {
  interface Window {
    __rkvPerf?: typeof perfReport
  }
}

// The query uses the renderer's existing WebGL2 context.
export function connectPerf(gl: WebGLRenderer) {
  renderer = gl
  if (!canvases.has(gl.domElement)) {
    canvases.add(gl.domElement)
    mounts++
  }
  const context = gl.getContext() as WebGL2RenderingContext
  const debugRenderer = context.getExtension('WEBGL_debug_renderer_info') as {
    UNMASKED_RENDERER_WEBGL: number
  } | null
  rendererName = debugRenderer
    ? String(context.getParameter(debugRenderer.UNMASKED_RENDERER_WEBGL))
    : String(context.getParameter(context.RENDERER))
  lastCanvasSize = [gl.domElement.width, gl.domElement.height]
  const extension = context.getExtension('EXT_disjoint_timer_query_webgl2') as {
    TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number
  } | null
  const pending: WebGLQuery[] = []
  let active: WebGLQuery | null = null
  let rendered = false
  gpuMs = null

  return {
    begin(quality: Quality) {
      tier = quality
      rendered = true
      if (!extension || context.isContextLost()) return
      if (context.getParameter(extension.GPU_DISJOINT_EXT)) {
        for (const query of pending.splice(0)) context.deleteQuery(query)
        gpuMs = null
      } else {
        while (pending.length && context.getQueryParameter(pending[0], context.QUERY_RESULT_AVAILABLE)) {
          const query = pending.shift()!
          gpuMs = Number(context.getQueryParameter(query, context.QUERY_RESULT)) / 1e6
          context.deleteQuery(query)
        }
      }
      if (pending.length < 8) {
        active = context.createQuery()
        if (active) context.beginQuery(extension.TIME_ELAPSED_EXT, active)
      }
    },
    end() {
      if (!rendered) return
      rendered = false
      renderedFrames++
      if (extension && active) {
        context.endQuery(extension.TIME_ELAPSED_EXT)
        pending.push(active)
        active = null
      }
      const now = performance.now()
      const canvasSize: [number, number] = [gl.domElement.width, gl.domElement.height]
      if (lastCanvasSize && (canvasSize[0] !== lastCanvasSize[0] || canvasSize[1] !== lastCanvasSize[1])) canvasResizes++
      lastCanvasSize = canvasSize
      if (programPeakAfterWarmup !== null) programPeakAfterWarmup = Math.max(programPeakAfterWarmup, gl.info.programs?.length ?? 0)
      const start = previousFrame ?? clickedAt
      if (start !== null && now > start) {
        const ms = now - start
        samples.push(ms)
        if (samples.length > 120) samples.shift()
        if (clickedAt !== null) {
          if (start < clickedAt + 3000) worstStartupFrame = Math.max(worstStartupFrame ?? 0, ms)
          if (firstFastFrame === null && ms < 40) firstFastFrame = now - clickedAt
        }
      }
      previousFrame = now
    },
    resume() {
      previousFrame = null
      if (clickedAt !== null) previousFrame = performance.now()
      samples.length = 0
    },
    dispose() {
      if (extension && active) {
        context.endQuery(extension.TIME_ELAPSED_EXT)
        context.deleteQuery(active)
      }
      for (const query of pending) context.deleteQuery(query)
      if (renderer === gl) {
        renderer = null
        rendererName = null
        lastCanvasSize = null
      }
    },
  }
}

export function mountPerfOverlay() {
  if (!perfEnabled) return
  window.__rkvPerf = perfReport
  let observer: PerformanceObserver | undefined
  if (typeof PerformanceObserver !== 'undefined' && PerformanceObserver.supportedEntryTypes.includes('longtask')) {
    observer = new PerformanceObserver((list) => { longtasks += list.getEntries().length })
    observer.observe({ type: 'longtask', buffered: true })
  }
  const overlay = document.createElement('aside')
  overlay.className = 'perf-overlay'
  const metrics = document.createElement('pre')
  const copy = document.createElement('button')
  copy.type = 'button'
  copy.textContent = 'Copy report'
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(perfReport(), null, 2))
      copy.textContent = 'Copied'
    } catch {
      copy.textContent = 'Copy failed'
    }
  }
  overlay.append(metrics, copy)
  document.body.append(overlay)

  const fmt = (value: number | null) => value === null ? 'n/a' : value.toFixed(1)
  const shortRenderer = (value: string | null) => value?.includes('Intel')
    ? 'Intel Graphics / D3D11'
    : value && value.length > 28 ? `${value.slice(0, 25)}…` : value ?? 'n/a'
  function update() {
    const r = perfReport()
    metrics.textContent = [
      `FPS avg / 1% low  ${fmt(r.fpsAverage)} / ${fmt(r.fps1PercentLow)}`,
      `Frame / p95 / max ${fmt(r.frameMs)} / ${fmt(r.p95FrameMs)} / ${fmt(r.worstFrameMs)} ms`,
      `GPU / skip / resize ${fmt(r.gpuMs)} / ${r.skippedFrames} / ${r.canvasResizes}`,
      `Renderer          ${shortRenderer(r.rendererName)}`,
      `Draws / triangles ${r.drawCalls ?? 'n/a'} / ${r.triangles ?? 'n/a'}`,
      `DPR / canvas      ${fmt(r.pixelRatio)} / ${r.canvasSize?.join('×') ?? 'n/a'}`,
      `Tier              ${r.tier ?? 'n/a'}`,
      `Longtasks         ${r.longtasks}`,
      `Canvas mounts     ${r.canvasMounts}`,
      `Descend → <40 ms  ${fmt(r.descendToFirstUnder40Ms)} ms`,
    ].join('\n')
  }
  update()
  const interval = window.setInterval(update, 250)
  return () => {
    clearInterval(interval)
    observer?.disconnect()
    overlay.remove()
    delete window.__rkvPerf
  }
}
