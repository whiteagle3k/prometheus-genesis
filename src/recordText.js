// Saved worlds contain English prose. Resolve only known event formats at
// display time. Names and unknown records are literal, including old names.
import { language, translate as t } from './i18n.js'
import { messages } from './messages.js'
const capital = (s) => s[0]?.toUpperCase() + s.slice(1)
function term(s) {
  if (Object.hasOwn(messages, s)) return t(s)
  if (Object.hasOwn(messages, capital(s))) return t(capital(s))
  let m
  if ((m = /^(.+) (attack|strike|nearby|escaped)$/.exec(s))) return t('{0} ' + m[2], term(m[1]))
  if ((m = /^([Cc]lash with|Avoiding|Attacked|Learned from) (.+)$/.exec(s)))
    return t(capital(m[1]) + ' {0}', capital(m[2]))
  if ((m = /^(\S+) attacked (\S+)$/.exec(s))) return t('{0} attacked {1}', m[1], m[2])
  if ((m = /^First signal “(.+)” at camp$/.exec(s))) return t('First signal “{0}” at camp', m[1])
  if ((m = /^New sound “(.+)”$/.exec(s))) return t('New sound “{0}”', m[1])
  if ((m = /^“(.+)” \((\w+)\)$/.exec(s))) return '“' + m[1] + '” (' + t(m[2]) + ')'
  return s
}

export function recordText(s, type) {
  if (language === 'en' || !s) return s
  let m
  if((m=/^(?:(.+) · )?(Closing on|Avoiding|Tracking) (.+)$/.exec(s)) &&
    Object.hasOwn(messages,m[3]))return (m[1]?m[1]+' · ':'')+t(m[2]+' {0}',t(m[3]))
  if (['mineral', 'mineralLesson', 'school', 'council', 'exchange'].includes(type) && (m = /^(.+) · (.+)$/.exec(s)))
    return m[1] + ' · ' + t(m[2])
  if(type==='migration' && (m=/^(.+) merged with (.+)$/.exec(s)))return t('{0} merged with {1}',m[1],m[2])
  if(type==='migration' && (m=/^(.+) · seasonal move · ([0-9.]+) km$/.exec(s)))
    return t('{0} moved {1} km',m[1],m[2])
  if (type === 'migration' && (m = /^(.+) arrived from another community$/.exec(s)))
    return t('{0} arrived from outside', m[1])
  if (type === 'camp' && (m = /^(.+) · at the hearth · (\d+) people$/.exec(s)))
    return t('{0} · at the hearth · {1} people', m[1], m[2])
  if (type === 'abandonment' && s.endsWith(' is empty')) return t('{0} is empty', s.slice(0, -9))
  if (type === 'migration' && (m = /^(\S+) joined (.+?) from (.+)$/.exec(s)))
    return t('{0} joined {1} from {2}', m[1], m[2], m[3])
  if (type === 'founding' && (m = /^(\S+) founded (.+) with (\d+) others from (.+)$/.exec(s)))
    return t('{0} founded {1} with {2} others from {3}', ...m.slice(1))
  if ((m = /^(\S+) took (\d+) food from (.+)$/.exec(s)))
    return t('{0} took {1} food from {2}', ...m.slice(1))
  if (s.startsWith('New home · ')) return t('New home') + ' · ' + s.slice(11)
  if (s.startsWith('Moving to ')) return t('Moving to {0}', s.slice(10))
  if ((m = /^(\S+) and (\S+) · welcomed (\S+)$/.exec(s)))
    return t('{0} and {1} · welcomed {2}', ...m.slice(1))
  if ((m = /^(\S+) · died \((.+)\)$/.exec(s))) return t('{0} · died ({1})', m[1], term(m[2]))
  if ((m = /^(\S+)(?: and (\d+) others)? · hunted (.+)$/.exec(s)))
    return t('{0} · hunted {1}', m[2] ? t('{0} and {1} others', m[1], m[2]) : m[1], term(m[3]))
  if ((m = /^(\S+) · escaped a (.+) attack$/.exec(s)))
    return t('{0} · escaped a {1} attack', m[1], term(m[2]))
  if ((m = /^(.+) · (pursuing|charging) (\S+)$/.exec(s)))
    return t('{0} · ' + m[2] + ' {1}', term(m[1]), m[3])
  if ((m = /^First contact · (\S+) and (\S+)$/.exec(s)))
    return t('First contact · {0} and {1}', m[1], m[2])
  if ((m = /^(\S+) shared (\w+)(?: with (\S+))?$/.exec(s)))
    return t(m[3] ? '{0} shared {1} with {2}' : '{0} shared {1}', m[1], term(m[2]), m[3])
  if ((m = /^(\S+) withdrew from (\S+)$/.exec(s))) return t('{0} withdrew from {1}', m[1], m[2])
  return s.split(' · ').map(term).join(' · ')
}
