// The site owns its small bookmark. Offline shortcuts have a separate slot.
const channel = 'evosim:nature:v1:'
const slot = 'genesis-nature-v1-0'
export function storage(connected) {
  const embedded = window.parent !== window && location.pathname === '/view/demo'
  let receiver
  if (embedded) addEventListener('message', e => {
    if (e.source !== parent || e.origin !== location.origin) return
    const d = e.data
    if (d?.type === channel+'loaded' && receiver) {
      connected(d.available === true)
      receiver(typeof d.value === 'string' ? d.value : '')
      receiver = null
    }
    if (d?.type === channel+'saved') connected(d.available === true)
  })
  return {
    load() {
      if (!embedded) {
        try {
          const value = localStorage.getItem(slot)
          connected(true)
          return Promise.resolve(value || '')
        } catch { connected(false); return Promise.resolve('') }
      }
      return new Promise(resolve => {
        receiver = resolve
        parent.postMessage(channel+'load','*')
        setTimeout(() => {
          if (!receiver) return
          connected(false)
          receiver('')
          receiver = null
        },2500)
      })
    },
    save(value) {
      if (embedded) return parent.postMessage({type:channel+'save', value},'*')
      try { localStorage.setItem(slot,value); connected(true) } catch { connected(false) }
    },
  }
}
