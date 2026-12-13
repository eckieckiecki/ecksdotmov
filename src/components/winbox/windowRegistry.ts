import WinBox from './winbox.min.jsx'

type WinBoxOptions = ConstructorParameters<typeof WinBox>[0]

type TrackedWindowOptions = WinBoxOptions & {
  taskbarTitle?: string
  taskbarIcon?: string
}

export interface RegisteredWindow {
  id: string
  title: string
  icon?: string
  focused: boolean
  minimized: boolean
  winbox: WinBox
}

const windows = new Map<string, RegisteredWindow>()
const listeners = new Set<() => void>()
let snapshot: RegisteredWindow[] = []
let windowLayer: HTMLElement | undefined

export function subscribeToWindows(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export function getWindowsSnapshot() {
  return snapshot
}

function publish() {
  snapshot = Array.from(windows.values())
  listeners.forEach(listener => listener())
}

function syncWindow(winbox: WinBox) {
  const existing = windows.get(winbox.id)
  if (!existing) return

  windows.set(winbox.id, {
    ...existing,
    focused: winbox.focused,
    minimized: winbox.min,
  })
  publish()
}

function getWindowLayer() {
  if (!windowLayer) {
    windowLayer = document.createElement('div')
    windowLayer.className = 'window-layer'
    document.body.appendChild(windowLayer)
  }
  return windowLayer
}

export function createTrackedWindow({
  taskbarTitle,
  taskbarIcon,
  ...options
}: TrackedWindowOptions): WinBox {
  // eslint-disable-next-line prefer-const
  let winbox: WinBox | undefined
  const sync = () => {
    if (winbox) syncWindow(winbox)
  }

  const created = new WinBox({
    ...options,
    root: getWindowLayer(),
    onfocus: () => {
      options.onfocus?.()
      sync()
    },
    onblur: () => {
      options.onblur?.()
      sync()
    },
    onminimize: () => {
      options.onminimize?.()
      sync()
    },
    onrestore: () => {
      options.onrestore?.()
      sync()
    },
    onclose: (force) => {
      const element = winbox?.window
      const prevented = options.onclose?.(force)
      if (prevented) return prevented

      if (winbox && element) {
        const id = winbox.id
        queueMicrotask(() => {
          if (!element.isConnected && windows.delete(id)) publish()
        })
      }
      return prevented
    },
  })

  winbox = created
  windows.set(created.id, {
    id: created.id,
    title: taskbarTitle ?? options.title ?? 'Untitled',
    icon: taskbarIcon ?? options.icon,
    focused: created.focused,
    minimized: created.min,
    winbox: created,
  })
  publish()
  return created
}
