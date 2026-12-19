import { premiumCopy } from '../content/copy'
import { flights, flightSteps, pavilions, pavilionScale, shaft, tank } from '../scene/layout'
import { useStore } from '../state/store'

const x = (world: number) => (world + 18) * 8 + 16
const y = (world: number) => 56 - world * 8

const stairPaths = flights.map(flight => {
  const { count, run, rise } = flightSteps(flight)
  return `M${x(flight.start)},${y(flight.top)}` + Array.from({ length: count }, (_, step) =>
    `H${x(flight.start + (step + 1) * run)}V${y(flight.top - (step + 1) * rise)}`).join('')
})

export default function CrossSection() {
  const cameraX = useStore(state => state.cameraX)
  const depth = useStore(state => Math.round(state.depth * 4) / 4)
  return (
    <section id="section-panel" className="cross-section" aria-label={premiumCopy.section}>
      <p className="cross-section__label">{premiumCopy.sectionSummary}</p>
      <svg viewBox="0 0 760 345" role="img"
        aria-label={`${premiumCopy.sectionSummary}. ${premiumCopy.tank}. ${premiumCopy.shaft}.`}>
        <path className="cross-section__ground" d={`M16,${y(0)}H${x(0)} M${x(shaft.end)},${y(0)}H744`} />
        {stairPaths.map((path, i) => <path key={i} className="cross-section__stone" data-section-flight d={path} />)}
        {pavilions.map(pavilion => (
          <g key={pavilion.name} data-section-pavilion className="cross-section__stone">
            <path d={`M${x(pavilion.start)},${y(pavilion.y)}H${x(pavilion.end)}V${y(pavilion.y + pavilion.storeys * pavilionScale.storey)}H${x(pavilion.start)}Z`} />
            {Array.from({ length: pavilion.storeys - 1 }, (_, i) => (
              <path key={i} d={`M${x(pavilion.start)},${y(pavilion.y + (i + 1) * pavilionScale.storey)}H${x(pavilion.end)}`} />
            ))}
          </g>
        ))}
        <path className="cross-section__stone" d={`M${x(tank.start)},${y(tank.waterY)}V${y(tank.floorY)}H${x(tank.end)}V${y(tank.waterY)} M${x(shaft.start)},${y(tank.waterY)}V${y(shaft.floorY)}H${x(shaft.end)}V${y(0)}`} />
        <path className="cross-section__water" d={`M${x(tank.start)},${y(tank.waterY)}H${x(tank.end)}`} />
        <text x="16" y="34">{premiumCopy.east}</text>
        <text x="744" y="34" textAnchor="end">{premiumCopy.west}</text>
        <text x={x(tank.start) - 12} y={y(tank.floorY) + 28} textAnchor="end">{premiumCopy.tank}</text>
        <text x="744" y={y(shaft.floorY) + 30} textAnchor="end">{premiumCopy.shaft}</text>
        <g className="cross-section__marker" data-section-marker transform={`translate(${x(cameraX)} ${y(-depth)})`}>
          <circle r="9" />
          <circle r="3" />
        </g>
      </svg>
    </section>
  )
}
