import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { motionDuration } from '../lib/motion'
import { motionPreference } from '../state/useScrollProgress'
import Icon from './Icon'

export default function InfoPanel({ kind, onClose, onBack, children }: {
  kind: 'niche' | 'sources' | 'about' | 'share' | 'photo'
  onClose: () => void
  onBack?: () => void
  children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const dismissal = useRef<ReturnType<typeof setTimeout>>()
  const previousKind = useRef(kind)
  const [closing, setClosing] = useState(false)

  useLayoutEffect(() => {
    const node = dialog.current!
    node.showModal()
    return () => node.close()
  }, [])

  useLayoutEffect(() => {
    const returning = previousKind.current === 'sources' && kind === 'niche'
    previousKind.current = kind
    dialog.current?.querySelector<HTMLElement>(returning ? '[data-niche-source]' : '[data-panel-close]')
      ?.focus({ preventScroll: true })
  }, [kind])

  useEffect(() => () => clearTimeout(dismissal.current), [])

  function dismiss() {
    if (closing) return
    if (onBack) { onBack(); return }
    if (motionPreference.matches) { onClose(); return }
    setClosing(true)
    dismissal.current = setTimeout(onClose, motionDuration.fast)
  }

  return (
    <dialog ref={dialog} className={`info-panel info-panel--${kind}`} data-closing={closing}
      aria-labelledby="info-heading" onClick={(event) => { if (event.target === event.currentTarget) dismiss() }}
      onCancel={(event) => { event.preventDefault(); dismiss() }}>
      <div className="info-panel__content motion-stagger">
        <button className="info-panel__close" type="button" data-panel-close
          aria-label={onBack ? 'Back' : 'Close'} onClick={dismiss}>
          <Icon>{onBack ? <path d="M19 12H5m6-6-6 6 6 6" /> : <path d="m6 6 12 12M18 6 6 18" />}</Icon>
        </button>
        {children}
      </div>
    </dialog>
  )
}
