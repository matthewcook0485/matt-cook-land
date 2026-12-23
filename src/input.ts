import {type Controls, idleControls} from './player.ts'

export type Action = 'toggle-mode' | 'overview' | 'tour' | 'menu' | 'street-view' | 'stats' | 'map'

const KEY_ACTIONS: Record<string, Action> = {
  KeyF: 'toggle-mode',
  KeyO: 'overview',
  KeyT: 'tour',
  KeyV: 'street-view',
  KeyM: 'map',
  Tab: 'menu',
  Backquote: 'stats',
}

const STICK_RADIUS = 56
const MOUSE_SENSITIVITY = 0.0022
const TOUCH_SENSITIVITY = 0.0052

export class Input {
  readonly controls: Controls = idleControls()
  onAction: (action: Action) => void = () => {}
  onFirstGesture: () => void = () => {}
  invertY = false
  touchActive = false
  enabled = true

  private readonly keys = new Set<string>()
  private lookX = 0
  private lookY = 0
  private wheel = 0
  private stickId = -1
  private lookId = -1
  private stickOrigin = {x: 0, y: 0}
  private lookLast = {x: 0, y: 0}
  private stick = {x: 0, y: 0}
  private buttons = {jump: false, down: false, sprint: false}
  private sprintLatched = false
  private mouseDrag = false

  private readonly surface: HTMLElement
  private readonly stickBase: HTMLElement
  private readonly stickKnob: HTMLElement

  constructor(surface: HTMLElement, stickBase: HTMLElement, stickKnob: HTMLElement) {
    this.surface = surface
    this.stickBase = stickBase
    this.stickKnob = stickKnob
    addEventListener('keydown', this.keyDown)
    addEventListener('keyup', this.keyUp)
    addEventListener('blur', this.releaseAll)
    surface.addEventListener('pointerdown', this.pointerDown)
    addEventListener('pointermove', this.pointerMove)
    addEventListener('pointerup', this.pointerUp)
    addEventListener('pointercancel', this.pointerUp)
    surface.addEventListener('wheel', this.onWheel, {passive: false})
    surface.addEventListener('contextmenu', event => event.preventDefault())
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement !== surface) this.mouseDrag = false
    })
  }

  bindButton(element: HTMLElement, name: 'jump' | 'down' | 'sprint', latch = false): void {
    const set = (value: boolean) => {
      if (latch) {
        if (value) {
          this.sprintLatched = !this.sprintLatched
          element.classList.toggle('on', this.sprintLatched)
        }
      } else {
        this.buttons[name] = value
        element.classList.toggle('on', value)
      }
    }
    element.addEventListener('pointerdown', event => {
      event.preventDefault()
      event.stopPropagation()
      this.touchActive = true
      set(true)
    })
    for (const type of ['pointerup', 'pointercancel', 'pointerleave'] as const) {
      element.addEventListener(type, () => set(false))
    }
  }

  private readonly keyDown = (event: KeyboardEvent) => {
    if (!this.enabled || event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return
    if (event.code === 'Tab') event.preventDefault()
    if (event.repeat) return
    this.keys.add(event.code)
    const action = KEY_ACTIONS[event.code]
    if (action) this.onAction(action)
    this.onFirstGesture()
  }

  private readonly keyUp = (event: KeyboardEvent) => {
    this.keys.delete(event.code)
  }

  private readonly releaseAll = () => {
    this.keys.clear()
    this.buttons.jump = this.buttons.down = this.buttons.sprint = false
    this.stickId = this.lookId = -1
    this.stick.x = this.stick.y = 0
    this.stickBase.classList.remove('show')
  }

  private readonly pointerDown = (event: PointerEvent) => {
    if (!this.enabled) return
    this.onFirstGesture()
    if (event.pointerType === 'mouse') {
      if (event.button !== 0) return
      this.mouseDrag = true
      if (document.pointerLockElement !== this.surface) this.surface.requestPointerLock?.()?.catch?.(() => {})
      return
    }
    this.touchActive = true
    this.surface.setPointerCapture?.(event.pointerId)
    const left = event.clientX < innerWidth * 0.5
    if (left && this.stickId < 0) {
      this.stickId = event.pointerId
      this.stickOrigin = {x: event.clientX, y: event.clientY}
      this.stick = {x: 0, y: 0}
      this.stickBase.style.left = `${event.clientX}px`
      this.stickBase.style.top = `${event.clientY}px`
      this.stickKnob.style.transform = 'translate(-50%, -50%)'
      this.stickBase.classList.add('show')
    } else if (!left && this.lookId < 0) {
      this.lookId = event.pointerId
      this.lookLast = {x: event.clientX, y: event.clientY}
    }
  }

  private readonly pointerMove = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') {
      if (document.pointerLockElement === this.surface || this.mouseDrag) {
        this.addLook(event.movementX * MOUSE_SENSITIVITY, event.movementY * MOUSE_SENSITIVITY)
      }
      return
    }
    if (event.pointerId === this.stickId) {
      let dx = event.clientX - this.stickOrigin.x
      let dy = event.clientY - this.stickOrigin.y
      const length = Math.hypot(dx, dy)
      if (length > STICK_RADIUS) {
        dx = (dx / length) * STICK_RADIUS
        dy = (dy / length) * STICK_RADIUS
      }
      this.stick = {x: dx / STICK_RADIUS, y: dy / STICK_RADIUS}
      this.stickKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`
    } else if (event.pointerId === this.lookId) {
      this.addLook((event.clientX - this.lookLast.x) * TOUCH_SENSITIVITY, (event.clientY - this.lookLast.y) * TOUCH_SENSITIVITY)
      this.lookLast = {x: event.clientX, y: event.clientY}
    }
  }

  private readonly pointerUp = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') {
      this.mouseDrag = false
      return
    }
    if (event.pointerId === this.stickId) {
      this.stickId = -1
      this.stick = {x: 0, y: 0}
      this.stickBase.classList.remove('show')
    }
    if (event.pointerId === this.lookId) this.lookId = -1
  }

  private readonly onWheel = (event: WheelEvent) => {
    event.preventDefault()
    this.wheel += Math.sign(event.deltaY) * -1
  }

  private addLook(dx: number, dy: number): void {
    this.lookX += dx
    this.lookY += this.invertY ? -dy : dy
  }

  releasePointer(): void {
    if (document.pointerLockElement === this.surface) document.exitPointerLock()
  }

  // Samples every device into one Controls frame and clears the accumulated look deltas.
  read(): Controls {
    const c = this.controls
    const k = this.keys
    let x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0)
    let z = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0)
    x += this.stick.x
    z -= this.stick.y
    let jump = k.has('Space') || this.buttons.jump
    let down = k.has('KeyC') || k.has('ControlLeft') || this.buttons.down
    let sprint = k.has('ShiftLeft') || k.has('ShiftRight') || this.buttons.sprint || this.sprintLatched
    let lookX = this.lookX
    let lookY = this.lookY

    const pad = typeof navigator.getGamepads === 'function' ? navigator.getGamepads()[0] : null
    if (pad) {
      const dead = (v: number) => (Math.abs(v) < 0.15 ? 0 : v)
      x += dead(pad.axes[0] ?? 0)
      z -= dead(pad.axes[1] ?? 0)
      lookX += dead(pad.axes[2] ?? 0) * 0.04
      lookY += dead(pad.axes[3] ?? 0) * 0.03 * (this.invertY ? -1 : 1)
      jump ||= !!pad.buttons[0]?.pressed
      down ||= !!pad.buttons[1]?.pressed
      sprint ||= !!pad.buttons[10]?.pressed || !!pad.buttons[7]?.pressed
    }

    const length = Math.hypot(x, z)
    if (length > 1) {
      x /= length
      z /= length
    }
    c.moveX = x
    c.moveZ = z
    c.jump = jump
    c.down = down
    c.sprint = sprint
    c.lookX = lookX
    c.lookY = lookY
    c.speedWheel = this.wheel
    this.lookX = this.lookY = this.wheel = 0
    return c
  }

  // True when the user is steering, used to cancel scripted flights.
  get steering(): boolean {
    const c = this.controls
    return c.moveX !== 0 || c.moveZ !== 0 || c.lookX !== 0 || c.lookY !== 0 || c.jump || c.down
  }
}
