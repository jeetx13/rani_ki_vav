import { gateCopy, shareText } from '../content/copy'
import { descentSections, shaft, tank } from '../scene/layout'
import { palette } from '../scene/palette'

const profile = [
  [-5, 0], [0, 0],
  ...descentSections.flatMap(({ start, end, top, bottom }) =>
    top === bottom ? [[end, -bottom]] : Array.from({ length: 5 }, (_, i) => [
      [start + (end - start) * (i + 1) / 5, -top - (bottom - top) * i / 5],
      [start + (end - start) * (i + 1) / 5, -top - (bottom - top) * (i + 1) / 5],
    ]).flat()),
  [tank.start, 23], [tank.end, 23], [shaft.start, 30], [shaft.end, 30], [shaft.end, 0], [70, 0],
]

export function shareDepth(depth: number) {
  return Math.round(Math.min(30, Math.max(0, Number.isFinite(depth) ? depth : 0)))
}

export function sectionLayout(x: number, y: number, scale: number, depth: number) {
  return {
    points: profile.map(([run, drop]) => [x + (run + 5) * scale, y + drop * scale]),
    marker: { x1: x + 38 * scale, x2: x + 73 * scale, y: y + shareDepth(depth) * scale },
    base: y + 34 * scale,
  }
}

export function shareLayout(depth: number, wide = false) {
  return wide
    ? { width: 1200, height: 630, section: sectionLayout(624, 198, 6.7, depth), center: 327, title: 260, subtitle: 321, link: 481, credit: 522 }
    : { width: 1080, height: 1350, section: sectionLayout(132, 625, 10.88, depth), center: 540, title: 308, subtitle: 376, link: 1160, credit: 1217 }
}

const colors = { teal: palette.teal900, indigo: '#1F2A5C', gold: palette.gold300, sand: palette.sand300, cream: palette.cream100 }

export function drawSection(ctx: CanvasRenderingContext2D, layout: ReturnType<typeof sectionLayout>, marker = true) {
  const { points, base } = layout
  const [left, top] = points[0]
  ctx.beginPath()
  ctx.moveTo(left, top)
  for (const [x, y] of points) ctx.lineTo(x, y)
  ctx.lineTo(points[points.length - 1][0], base)
  ctx.lineTo(left, base)
  ctx.closePath()
  ctx.fillStyle = colors.sand
  ctx.fill()

  if (!marker) return
  const { x1, x2, y } = layout.marker
  ctx.beginPath()
  ctx.moveTo(x1, y)
  ctx.lineTo(x2, y)
  ctx.strokeStyle = colors.teal
  ctx.lineWidth = 8
  ctx.stroke()
  ctx.strokeStyle = colors.gold
  ctx.lineWidth = 3
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(x2, y - 10)
  ctx.lineTo(x2 + 10, y)
  ctx.lineTo(x2, y + 10)
  ctx.lineTo(x2 - 10, y)
  ctx.closePath()
  ctx.fillStyle = colors.gold
  ctx.fill()
  ctx.strokeStyle = colors.teal
  ctx.stroke()
}

function lattice(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const edge = 23
  ctx.fillStyle = colors.indigo
  ctx.fillRect(0, 0, width, height)
  ctx.strokeStyle = colors.gold
  ctx.lineWidth = 1
  for (let x = 0; x <= width + edge; x += edge * 2) {
    for (let y = 0; y <= height + edge; y += edge * 2) {
      if (x > edge && x < width - edge && y > edge && y < height - edge) continue
      ctx.beginPath()
      ctx.moveTo(x - edge, y)
      ctx.lineTo(x, y - edge)
      ctx.lineTo(x + edge, y)
      ctx.lineTo(x, y + edge)
      ctx.closePath()
      ctx.stroke()
    }
  }
  ctx.fillStyle = colors.teal
  ctx.fillRect(edge, edge, width - edge * 2, height - edge * 2)
  ctx.strokeRect(edge, edge, width - edge * 2, height - edge * 2)
}

export function drawShareCard(canvas: HTMLCanvasElement, depth: number, url: string, wide = false) {
  const layout = shareLayout(depth, wide)
  canvas.width = layout.width
  canvas.height = layout.height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D unavailable')
  lattice(ctx, layout.width, layout.height)
  drawSection(ctx, layout.section, !wide)

  ctx.textAlign = 'center'
  ctx.fillStyle = colors.cream
  ctx.font = `600 ${wide ? 90 : 124}px "Cormorant Garamond", Georgia, serif`
  ctx.fillText(wide ? gateCopy.title : `I descended ${shareDepth(depth)} m`, layout.center, layout.title, wide ? 530 : 930)
  ctx.font = `400 ${wide ? 20 : 30}px Inter, sans-serif`
  ctx.fillText(wide ? gateCopy.subtitle : 'into Rani ki Vav (illustrative depth)', layout.center, layout.subtitle, wide ? 520 : 900)
  ctx.fillStyle = colors.gold
  ctx.font = `400 ${wide ? 16 : 23}px "IBM Plex Mono", monospace`
  ctx.fillText(url, layout.center, layout.link, wide ? 500 : 900)
  ctx.fillText('Built on Embarko', layout.center, layout.credit)
}

export function shareUrl() {
  const url = new URL(window.location.href)
  url.search = ''
  url.hash = ''
  return url.href
}

export function shareMessage(depth: number, url: string) {
  return shareText.replace('{N}', String(shareDepth(depth))).replace('{url}', url)
}
