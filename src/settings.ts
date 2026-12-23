import type {QualityChoice, SourceKind} from './quality.ts'

export interface Settings {
  source: SourceKind
  quality: QualityChoice
  // 0..24 hours; only the open terrain source is lit by the sun, photoreal tiles carry baked lighting.
  hour: number
  stats: boolean
  invertY: boolean
  fov: number
}

export const DEFAULT_SETTINGS: Settings = {source: 'google', quality: 'auto', hour: 15, stats: false, invertY: false, fov: 72}

const SETTINGS_KEY = 'canton.settings.v2'
const CRED_PREFIX = 'canton.credential.'

function store(kind: 'local' | 'session'): Storage | null {
  try {
    return kind === 'local' ? globalThis.localStorage : globalThis.sessionStorage
  } catch {
    return null
  }
}

export function loadSettings(): Settings {
  try {
    const raw = store('local')?.getItem(SETTINGS_KEY)
    if (!raw) return {...DEFAULT_SETTINGS}
    return {...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<Settings>)}
  } catch {
    return {...DEFAULT_SETTINGS}
  }
}

export function saveSettings(settings: Settings): void {
  try {
    store('local')?.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    // Storage can be unavailable in private windows; settings then last for the session only.
  }
}

// API keys are never written to the URL. They live in sessionStorage unless the user opts in to
// remembering them on this device.
export function loadCredential(kind: 'google' | 'ion'): string {
  const buildKey = kind === 'google' ? (import.meta.env?.VITE_GOOGLE_MAPS_API_KEY as string | undefined) : (import.meta.env?.VITE_ION_TOKEN as string | undefined)
  return store('session')?.getItem(CRED_PREFIX + kind) ?? store('local')?.getItem(CRED_PREFIX + kind) ?? buildKey ?? ''
}

export function saveCredential(kind: 'google' | 'ion', value: string, remember: boolean): void {
  store('session')?.setItem(CRED_PREFIX + kind, value)
  if (remember) store('local')?.setItem(CRED_PREFIX + kind, value)
  else store('local')?.removeItem(CRED_PREFIX + kind)
}

export function forgetCredentials(): void {
  for (const kind of ['google', 'ion']) {
    store('session')?.removeItem(CRED_PREFIX + kind)
    store('local')?.removeItem(CRED_PREFIX + kind)
  }
}
