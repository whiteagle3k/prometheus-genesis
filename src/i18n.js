import { messages } from './messages.js'

const locales = { en: 'English', ru: 'Русский', zh: '简体中文', ko: '한국어' }
const storageKey = 'evosim-language'
export let language = 'en'
export function translate(key, ...values) {
  const pattern =
    Object.hasOwn(messages, key) && language !== 'en'
      ? messages[key][['ru', 'zh', 'ko'].indexOf(language)]
      : key
  return values.length ? pattern.replace(/\{(\d+)\}/g, (_, n) => values[n]) : pattern
}
export function setLanguage(code, persist = true) {
  language = Object.hasOwn(locales, code) ? code : 'en'
  if (persist) {
    try {
      localStorage.setItem(storageKey, language)
    } catch {
      /* Private browsing can block storage. */
    }
  }
  if (typeof document === 'undefined') return
  document.documentElement.lang = language === 'zh' ? 'zh-Hans' : language
  document.title = translate('Genesis · Island')
  for (const picker of document.querySelectorAll('[data-language]')) {
    picker.value = language
    picker.title = translate('Language')
    picker.setAttribute('aria-label', picker.title)
  }
}
try {
  setLanguage(localStorage.getItem(storageKey), false)
} catch {
  setLanguage('en', false)
}

export function languagePicker() {
  const label = translate('Language')
  return (
    '<select data-language aria-label="' +
    label +
    '" title="' +
    label +
    '">' +
    Object.entries(locales)
      .map(
        ([code, name]) =>
          '<option lang="' +
          code +
          '" value="' +
          code +
          '" ' +
          (language === code ? 'selected' : '') +
          '>' +
          name +
          '</option>',
      )
      .join('') +
    '</select>'
  )
}

// Capture the original labels of permanent controls once. Changing languages
// keeps the same nodes, their focus and their registered event handlers.
export function bindLabels(root) {
  const labels = []
  function add(node, property) {
    const source = node[property]
    const key = source.trim()
    const speed = /^Speed ×([\d.]+)$/.exec(key)
    if (!Object.hasOwn(messages, key) && !speed) return
    labels.push(() => {
      node[property] = source.replace(key, () =>
        speed ? translate('Speed ×{0}', speed[1]) : translate(key),
      )
    })
  }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  while (walker.nextNode())
    if (!walker.currentNode.parentElement.closest('[translate=no]')) add(walker.currentNode, 'data')
  for (const element of root.querySelectorAll('[title],[aria-label]')) {
    for (const key of ['title', 'aria-label']) {
      const attr = element.getAttributeNode(key)
      if (attr) add(attr, 'value')
    }
  }
  const update = () => labels.forEach((apply) => apply())
  update()
  return update
}
