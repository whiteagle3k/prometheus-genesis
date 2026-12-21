// Small, two-tone carvings. All paths share the same 24-unit design grid.
const carvings = {
  living: ['M7 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M0 21q0-8 7-8t7 8Z','M13 5a4 4 0 1 1 0 6q2-3 0-6m0 9q9-4 11 7h-8q0-4-3-7'],
  camps: ['M1 21 10 5 8 2l2-1 2 3 2-3 2 1-2 3 9 16h-9l-3-9-3 9Z','M2 19l9-10-3 12H1Zm11-9 10 11h-5Z'],
  animals: ['M4 19c0-3 4-9 8-9s8 6 8 9q0 4-5 2l-3-1-3 1q-5 2-5-2','M9 10c-4 0-5-9-1-9s5 9 1 9m6 0c-4 0-3-9 1-9s0 9-1 9M4 14c-3 0-6-7-2-7s6 7 2 7m16 0c-4 0-2-7 2-7s1 7-2 7'],
  stores: ['M6 17Q2 7 22 2 21 22 7 19l-4 4-2-2L17 7Z','M7 19 17 7l-6 10 9-7Q18 19 7 19M2 4l5 3-3 6Q1 11 2 4'],
  debt: ['M11 1q8 6 6 12 3-1 3-5 7 15-8 15Q-2 22 5 9l2 5q0-6 4-8Z','M12 12q-8 10 0 11 8-1 0-8l1 5Z'],
  album: ['M2 5Q6 3 11 6v16Q7 19 2 20Zm11 2 9-3v16q-5 0-9 2Z','M7 16Q12 4 21 1q-2 9-9 10l2-4Z'],
  frame: ['M2 9V2h7v2H4v5Zm20 0V2h-7v2h5v5ZM2 15v7h7v-2H4v-5Zm20 0v7h-7v-2h5v-5Z','M5 12q7-9 14 0-7 9-14 0m4 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0'],
  hunt: ['M1 22 15 7l2 2L3 23ZM13 7l9-6-3 10Z','M2 4 5 5l17 16-2 2L5 8Z'],
  work: ['M7 3q8 4 10 15l-3 4-5-9Z','M2 8q6 1 10 12Q4 19 2 8M15 12Q15 4 22 2q-1 11-5 14Z'],
  delivery: ['M1 10h22l-5 11H6Z','M3 9 9 3l2 1-4 5Zm18 0-6-6-2 1 4 5ZM4 13h16l-1 2H5Z'],
  sun: ['M5 12a7 7 0 1 0 14 0 7 7 0 1 0-14 0M10 3l2-3 2 3ZM10 21l2 3 2-3ZM3 10l-3 2 3 2Zm18 0 3 2-3 2ZM4 7 3 3l4 1Zm16 0 1-4-4 1ZM4 17l-1 4 4-1Zm16 0 1 4-4-1Z','M7 12a5 5 0 0 1 10 0Z'],
  clock: ['M12 1a11 11 0 1 1 0 22 11 11 0 1 1 0-22m0 2a9 9 0 1 0 0 18 9 9 0 1 0 0-18','M11 5h2v7l5 3-1 2-6-4Z'],
  moon: ['M15 2A10 10 0 1 0 22 16Q8 18 15 2','M18 5l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z'],
  rain: ['M4 14a5 5 0 0 1 1-10q10-6 12 2a4 4 0 1 1 1 8Z','M4 16h3l-2 5H2Zm6 0h3l-2 7H8Zm6 0h3l-2 5h-3Z'],
}
export function carving(key, size = 20) {
  const [cut, light] = carvings[key]
  return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="currentColor"><path d="'+cut+'"/><path fill="var(--glint,#ffebbe)" fill-rule="evenodd" d="'+light+'"/></svg>'
}

// Journal plates use separate sky, ridge and foreground silhouettes so they
// can be printed in one ink before discovery and illuminated afterwards.
const plates = {
  fish: ['#9ed0c1','#326c74','#172f3f',
    '<path fill="#caf5d8" d="M0 49h80L21 52h71l-40 3H0Zm73 15h34l-13 2H28Z"/><g transform="rotate(-16 55 41)"><path d="M11 29l21 8q30-21 63 1-26 24-63 7l-21 8 6-12Zm32 2 17-11 5 11Z"/><circle fill="#ffdd93" cx="82" cy="37" r="2"/><path fill="#ffe1a3" d="M35 42q19 6 44 1-12 11-44-1"/></g><path d="M99 77 91 40l10 20 3-34 2 31 12-17-10 37Z"/>'],
  forage: ['#f7cd8b','#79925b','#1c4641',
    '<path d="M35 77Q55 21 94 13L69 25Q65 8 43 7q9 18 21 20L47 44Q46 25 15 25q9 19 29 22L33 60Q26 46 8 48q8 15 22 16l-7 13ZM53 45Q69 23 99 32 80 53 53 45M44 62q35-16 49 1-27 4-49-1"/><path fill="#ff8054" d="M63 47a7 7 0 1 0 14 0 7 7 0 1 0-14 0M47 54a7 7 0 1 0 14 0 7 7 0 1 0-14 0m11 10a6 6 0 1 0 12 0 6 6 0 1 0-12 0"/>'],
  hunt: ['#f3b07b','#ad6647','#422d37',
    '<path d="M27 73l5-25-3-12 9 3 28-5 8-11 11 1 11 8-8 2-9-3-6 18-3 2 5 22h-4l-9-23H44L32 73Zm20 0-8-27 8-2 4 29Zm12-28 3 28h-4l-5-27ZM78 28l-13-3-4-8 13 4Z"/><path stroke="currentColor" stroke-width="2.7" fill="none" d="M79 26Q50 22 51 3m19 19L62 6m14 14-1-12m9 17q8-10 8-19"/>'],
  carry: ['#ffd086','#c78048','#482f31',
    '<path d="M13 33h86L82 70H32Z"/><path d="M23 33Q59-18 91 33M19 42h73M24 50h64M29 58h55M38 40l9 23m5-23 4 23m13-23-4 23" stroke="#f8bb69" stroke-width="4" fill="none"/><path d="M40 36 13 8l33 18-3-21 18 24q10-20 21-19L70 36Z"/>'],
  sleep: ['#567099','#2f4569','#192839',
    '<path d="M2 67 21 25l9 18 17-22-6-9 4-1 5 7 6-8 4 2-7 9 32 46Z"/><path fill="#ec9252" d="M18 67 50 24l23 43Z"/><path d="M34 67 51 35l12 32Z"/><path fill="#ffe090" d="M81 63q-5-8 1-10l2 4 5-12q12 19-8 18M22 18l2-4 1 4 4 1-4 1-1 4-2-4-4-1Z"/>'],
  wolf: ['#a3b8cc','#5f7c88','#182b3d',
    '<path d="M4 60 17 43l24-12 23 1 15-9 2-12 7 9 6-7 1 12 14 6-5 6-13-2-14 13 19 12 5 9-32-14-19-6-15 6-12 15H12l21-24Zm62-14 8 20-6 3-10-23Zm-20 0 2 22h-5l-7-20Z"/><circle fill="#ffe990" cx="91" cy="27" r="1.5"/>'],
  wood: ['#ffe2ac','#728969','#183e39',
    '<path d="M13 67 41 13l26 54Zm35 0L75 1l27 66Zm-13-4h10v12H35Zm34 0h9v12h-9Z"/>'],
}
export function plate(key) {
  const [sky, hills, ink, art] = plates[key]
  return '<svg aria-hidden="true" viewBox="0 0 112 76" color="'+ink+'" fill="currentColor"><path fill="'+sky+'" d="M0 0h112v76H0z"/><circle cx="87" cy="17" r="11" fill="#ffedbd"/><path fill="'+hills+'" d="M0 32 19 23l24 17 11-6 22 14 36-25v53H0Z"/><path opacity=".36" d="M0 41 23 47l27 7 62-15v37H0Z"/>'+art+'<path d="M0 62q50 10 112 2v12H0Z"/></svg>'
}
