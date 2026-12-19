import { create } from 'zustand'
import type { Quality } from '../lib/quality'

export type Store = {
  mode: 'gate' | 'experience' | 'reading'
  quality: Quality
  progress: number
  smooth: number
  depth: number
  cameraX: number
  maxDepth: number
  sun: number
  audioOn: boolean
  audioStatus: 'idle' | 'starting' | 'ready' | 'blocked'
  audioSilentHint: boolean
  activeNiche: number | null
  interactionPaused: boolean
  captionId: string | null
}

export const useStore = create<Store>(() => ({
  mode: 'gate',
  quality: 'medium',
  progress: 0,
  smooth: 0,
  depth: 0,
  cameraX: -16,
  maxDepth: 0,
  sun: 30,
  audioOn: false,
  audioStatus: 'idle',
  audioSilentHint: false,
  activeNiche: null,
  interactionPaused: false,
  captionId: null,
}))
