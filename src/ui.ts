import type {QualityChoice, SourceKind} from './quality.ts'
import type {Settings} from './settings.ts'
import type {Mode} from './player.ts'
import type {Place, StreetIndex} from './streets.ts'

export interface WelcomeResult {
  kind: SourceKind
  credential: string
  remember: boolean
}

export interface QuickPlace {
  label: string
  x: number
  z: number
}

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id)
  if (!node) throw new Error(`missing #${id}`)
  return node as T
}

export class UI {
  readonly surface = el<HTMLElement>('surface')
  readonly stickBase = el<HTMLElement>('stick')
  readonly stickKnob = el<HTMLElement>('knob')
  readonly minimap = el<HTMLCanvasElement>('minimap')
  readonly jump = el<HTMLButtonElement>('btn-jump')
  readonly down = el<HTMLButtonElement>('btn-down')
  readonly sprint = el<HTMLButtonElement>('btn-sprint')

  onMode: (mode: Mode) => void = () => {}
  onOverview: () => void = () => {}
  onTour: () => void = () => {}
  onGoto: (x: number, z: number) => void = () => {}
  onQuality: (choice: QualityChoice) => void = () => {}
  onFov: (fov: number) => void = () => {}
  onHour: (hour: number) => void = () => {}
  onInvert: (value: boolean) => void = () => {}
  onStats: (value: boolean) => void = () => {}
  onStreetView: () => void = () => {}
  onMaps: () => void = () => {}
  onChangeSource: () => void = () => {}
  onForget: () => void = () => {}

  private readonly street = el('street')
  private readonly coords = el('coords')
  private readonly heading = el('heading')
  private readonly degrees = el('degrees')
  private readonly alt = el('alt')
  private readonly speed = el('speed')
  private readonly stats = el('stats')
  private readonly credits = el('credits')
  private readonly toastBox = el('toast')
  private readonly loading = el('loading')
  private readonly loadingText = el('loading-text')
  private readonly loadingBar = el('loading-bar')
  private readonly menu = el('menu')
  private readonly modeButton = el<HTMLButtonElement>('btn-mode')
  private readonly search = el<HTMLInputElement>('search')
  private readonly results = el('results')
  private readonly welcome = el('welcome')
  private readonly form = el<HTMLFormElement>('welcome-form')
  private readonly keyRow = el('key-row')
  private readonly keyInput = el<HTMLInputElement>('key')
  private readonly remember = el<HTMLInputElement>('remember')
  private readonly streetView = el('streetview')
  private readonly streetFrame = el<HTMLIFrameElement>('sv-frame')
  private readonly streetOpen = el<HTMLAnchorElement>('sv-open')
  private toastTimer = 0
  private streets: StreetIndex | null = null
  private credentials: Record<'google' | 'ion', string> = {google: '', ion: ''}

  constructor() {
    this.modeButton.addEventListener('click', () => this.onMode(this.modeButton.textContent === 'Fly' ? 'walk' : 'fly'))
    el('btn-menu').addEventListener('click', () => this.toggleMenu())
    el('menu-close').addEventListener('click', () => this.toggleMenu(false))
    el('m-walk').addEventListener('click', () => this.onMode('walk'))
    el('m-fly').addEventListener('click', () => this.onMode('fly'))
    el('m-overview').addEventListener('click', () => { this.toggleMenu(false); this.onOverview() })
    el('m-tour').addEventListener('click', () => { this.toggleMenu(false); this.onTour() })
    el('m-streetview').addEventListener('click', () => this.onStreetView())
    el('m-maps').addEventListener('click', () => this.onMaps())
    el('m-source').addEventListener('click', () => { this.toggleMenu(false); this.onChangeSource() })
    el('m-forget').addEventListener('click', () => this.onForget())
    el('m-fullscreen').addEventListener('click', () => {
      if (document.fullscreenElement) void document.exitFullscreen()
      else void document.documentElement.requestFullscreen?.()
    })
    el<HTMLSelectElement>('quality').addEventListener('change', event => this.onQuality((event.target as HTMLSelectElement).value as QualityChoice))
    el<HTMLInputElement>('fov').addEventListener('input', event => this.onFov(Number((event.target as HTMLInputElement).value)))
    el<HTMLInputElement>('hour').addEventListener('input', event => this.onHour(Number((event.target as HTMLInputElement).value)))
    el<HTMLInputElement>('invert').addEventListener('change', event => this.onInvert((event.target as HTMLInputElement).checked))
    el<HTMLInputElement>('stats-toggle').addEventListener('change', event => this.onStats((event.target as HTMLInputElement).checked))
    el('sv-close').addEventListener('click', () => this.closeStreetView())
    this.search.addEventListener('input', () => this.renderResults(this.streets?.search(this.search.value) ?? []))
    this.search.addEventListener('keydown', event => event.stopPropagation())
    this.keyInput.addEventListener('keydown', event => event.stopPropagation())
    for (const radio of this.form.querySelectorAll<HTMLInputElement>('input[name=source]')) {
      radio.addEventListener('change', () => this.syncKeyRow())
    }
    // Menu and dialogs must not start look or move gestures underneath them.
    for (const id of ['menu', 'welcome', 'streetview']) {
      el(id).addEventListener('pointerdown', event => event.stopPropagation())
    }
  }

  attachStreets(index: StreetIndex, quick: QuickPlace[]): void {
    this.streets = index
    const box = el('quick')
    box.replaceChildren()
    for (const place of quick) {
      const button = document.createElement('button')
      button.textContent = place.label
      button.addEventListener('click', () => { this.toggleMenu(false); this.onGoto(place.x, place.z) })
      box.append(button)
    }
  }

  private renderResults(places: Place[]): void {
    this.results.replaceChildren()
    for (const place of places) {
      const item = document.createElement('li')
      item.tabIndex = 0
      item.textContent = place.name
      const go = () => { this.toggleMenu(false); this.onGoto(place.x, place.z) }
      item.addEventListener('click', go)
      item.addEventListener('keydown', event => { if (event.key === 'Enter') go() })
      this.results.append(item)
    }
  }

  applySettings(settings: Settings, lit: boolean): void {
    el<HTMLSelectElement>('quality').value = settings.quality
    el<HTMLInputElement>('fov').value = String(settings.fov)
    el<HTMLInputElement>('hour').value = String(settings.hour)
    el<HTMLInputElement>('invert').checked = settings.invertY
    el<HTMLInputElement>('stats-toggle').checked = settings.stats
    el('hour-row').hidden = !lit
    this.stats.hidden = !settings.stats
  }

  get menuOpen(): boolean {
    return !this.menu.hidden
  }

  toggleMenu(force?: boolean): void {
    this.menu.hidden = force === undefined ? !this.menu.hidden : !force
    if (!this.menu.hidden) document.exitPointerLock?.()
  }

  setMode(mode: Mode): void {
    this.modeButton.textContent = mode === 'fly' ? 'Fly' : 'Walk'
  }

  setPlace(name: string, coords: string, heading: string, degrees: number): void {
    this.street.textContent = name
    this.coords.textContent = coords
    this.heading.textContent = heading
    this.degrees.textContent = `${Math.round(degrees)}°`
  }

  setReadout(alt: string, speed: string): void {
    this.alt.textContent = alt
    this.speed.textContent = speed
  }

  setStats(text: string): void {
    this.stats.textContent = text
  }

  setCredits(items: string[]): void {
    const text = items.join(' · ')
    if (this.credits.textContent !== text) this.credits.textContent = text
  }

  setLoading(visible: boolean, text = 'Loading Canton…', progress = 0): void {
    this.loading.classList.toggle('show', visible)
    this.loadingText.textContent = text
    this.loadingBar.style.width = `${Math.round(progress * 100)}%`
  }

  toast(message: string, kind: 'error' | 'info' = 'error', ms = 9000): void {
    this.toastBox.textContent = message
    this.toastBox.className = kind
    this.toastBox.hidden = false
    clearTimeout(this.toastTimer)
    this.toastTimer = window.setTimeout(() => { this.toastBox.hidden = true }, ms)
  }

  private syncKeyRow(): void {
    const kind = this.selectedKind()
    this.keyRow.hidden = kind === 'open'
    if (kind !== 'open') {
      this.keyInput.placeholder = kind === 'google' ? 'Google Maps Platform API key' : 'Cesium ion access token'
      this.keyInput.value = this.credentials[kind]
    }
  }

  private selectedKind(): SourceKind {
    return (this.form.querySelector<HTMLInputElement>('input[name=source]:checked')?.value ?? 'open') as SourceKind
  }

  showWelcome(initial: {kind: SourceKind; google: string; ion: string}, problem?: string): Promise<WelcomeResult> {
    this.credentials = {google: initial.google, ion: initial.ion}
    for (const radio of this.form.querySelectorAll<HTMLInputElement>('input[name=source]')) radio.checked = radio.value === initial.kind
    this.syncKeyRow()
    this.welcome.hidden = false
    if (problem) this.toast(problem)
    return new Promise(resolve => {
      this.form.onsubmit = event => {
        event.preventDefault()
        const kind = this.selectedKind()
        const credential = this.keyInput.value.trim()
        if (kind !== 'open' && !credential) {
          this.keyInput.focus()
          this.toast('Paste a key first, or choose Open aerial to explore without one.', 'info', 4000)
          return
        }
        this.welcome.hidden = true
        resolve({kind, credential, remember: this.remember.checked})
      }
    })
  }

  openStreetView(embedUrl: string | null, externalUrl: string): void {
    this.streetOpen.href = externalUrl
    if (!embedUrl) {
      window.open(externalUrl, '_blank', 'noopener')
      return
    }
    this.streetFrame.src = embedUrl
    this.streetView.hidden = false
    this.toggleMenu(false)
    document.exitPointerLock?.()
  }

  closeStreetView(): void {
    this.streetView.hidden = true
    this.streetFrame.src = 'about:blank'
  }

  get blocking(): boolean {
    return !this.welcome.hidden || !this.streetView.hidden
  }
}
