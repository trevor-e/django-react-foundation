import { useSyncExternalStore } from 'react'

const markerKey = 'foundation:session-change'

/**
 * One query client per sign-in. Key the provider by revision so observer state,
 * placeholder data and component state cannot cross an account boundary.
 * Old mutation callbacks retain only the old client, even if they finish late.
 */
export function createSessionScope<T extends { clear(): void }>(createClient: () => T) {
  const listeners = new Set<() => void>()
  let marker = readMarker()
  let snapshot = { revision: 0, client: createClient() }
  let channel: BroadcastChannel | undefined

  const getSnapshot = () => snapshot

  function change() {
    // The marker carries no account or credential. A different value is needed
    // even for two consecutive sign-ins, when a boolean hint stays true.
    marker = crypto.getRandomValues(new Uint32Array(4)).join('-')
    try {
      localStorage.setItem(markerKey, marker)
    } catch {
      // Storage may be blocked. Notify other active tabs if possible.
      channel?.postMessage(marker)
    }
    replace()
  }

  function replace() {
    const old = snapshot.client
    snapshot = { revision: snapshot.revision + 1, client: createClient() }
    old.clear()
    listeners.forEach((notify) => notify())
  }

  function sync() {
    const latest = readMarker()
    if (latest === undefined || latest === marker) return
    marker = latest
    replace()
  }

  function subscribe(notify: () => void) {
    listeners.add(notify)
    if (listeners.size === 1 && typeof window !== 'undefined') {
      window.addEventListener('storage', sync)
      window.addEventListener('pageshow', sync)
      window.addEventListener('focus', sync)
      if (typeof window.BroadcastChannel === 'function') {
        channel = new window.BroadcastChannel(markerKey)
        channel.onmessage = () => replace()
      }
      sync()
    }
    return () => {
      listeners.delete(notify)
      if (listeners.size === 0 && typeof window !== 'undefined') {
        window.removeEventListener('storage', sync)
        window.removeEventListener('pageshow', sync)
        window.removeEventListener('focus', sync)
        channel?.close()
        channel = undefined
      }
    }
  }

  return {
    change,
    getSnapshot,
    useSession() {
      return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
    },
    // Storage can change before the browser dispatches its storage event.
    revision() {
      sync()
      return snapshot.revision
    },
  }
}

function readMarker() {
  try {
    return localStorage.getItem(markerKey)
  } catch {
    return undefined
  }
}
