import { Component, lazy, Suspense, useState, type ReactNode } from 'react'
import { playDescentTone } from './audio/engine'
import Gate from './ui/Gate'

const Scene = lazy(() => import('./scene/Scene'))
const params = new URLSearchParams(window.location.search)
const debug = params.get('debug') === '1'

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (this.state.failed) {
      return <Gate failed onDescend={() => window.location.reload()} />
    }
    return this.props.children
  }
}

export default function App() {
  const [descending, setDescending] = useState(debug && params.get('skipGate') === '1')

  function descend() {
    void playDescentTone()
    setDescending(true)
  }

  if (!descending) return <Gate onDescend={descend} />

  return (
    <SceneBoundary>
      <Suspense fallback={<Gate preparing onDescend={descend} />}>
        <Scene debug={debug} />
      </Suspense>
    </SceneBoundary>
  )
}
