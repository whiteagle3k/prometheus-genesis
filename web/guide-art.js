// Small landscape plates for the field guide. Each sky has its own palette.
const palettes = {
  traveler: ['#c6876b','#ffdda0','#c27d57','#805049','#422e32','#261f29'],
  wolves: ['#182c50','#a9ccdb','#6687a1','#39536e','#1c354b','#102233'],
  voice: ['#467b78','#f8db94','#92a788','#537d6c','#2e5650','#163733'],
  bark: ['#b56341','#ffdf94','#cb8850','#9c5637','#643624','#41221e'],
  roots: ['#232044','#dc9a91','#93657c','#644968','#3a2b50','#211c39'],
  dusk: ['#b9483d','#ffc16d','#cb6146','#854044','#4a3041','#2c2232'],
}
const pine = (x,y,k) => `<path transform="translate(${x} ${y}) scale(${k})" d="M-1 0v-12l-12 2 7-11-6 2 8-14-5 2 9-22 8 21-4-1 8 13-6-2 8 13-13-3V0Z"/>`
const traveler = `<path d="M-8 0l6-24-5-3 4-23 4-4q-5-8 0-13t10 1l2 9-5 4 4 11 8 4 3-2-2 7-13-4 5 15-2 1 4 17 6 4h-11l-8-20-6 17 4 3Z"/>
  <path d="M18 0l5-68 1-3 1 6-5 65M-6-51q-12-2-11 21l10 1Z"/>`
const scenes = {
  traveler: `<path d="M0 114Q59 99 104 119T213 154H0ZM184 140Q247 92 360 96V150H180Z"/>
    <g transform="translate(81 115) scale(1.16)">${traveler}</g>
    <g transform="translate(267 108)"><path d="M-44 0L-25-24-29-30-23-26-18-32-20-24 0 0Zm34 0L14-34l-4-8 7 6 6-6-3 8L44 0Z"/>
    <path fill="#f3a55e" d="M7 0l9-22L24 0M-31 0l6-13 4 13"/><path fill="#fff6ad" d="M-12 2q-10-4-2-15 0 6 4 7l2-4Q-4 0-12 2"/></g>
    <path fill="none" stroke="#fff1d2" stroke-opacity=".54" d="M256 91c15-19-18-21-2-36s-6-21-5-29"/>`,
  wolves: `<path d="M0 104L34 96 87 108 136 101 165 118 201 131 237 109 268 88 298 85 324 67 360 70V150H0Z"/>
    <g transform="translate(52 57)"><path d="M0 27Q17 6 38 14L64 17 82 8 86-3 91 4 98 0 97 9 110 17 107 21 94 21 86 31 77 34 95 43 108 43 111 47 94 48 69 40 77 55 84 58 76 60 59 38 39 34 20 48 1 45-6 50-10 48-5 41 13 40 18 29 6 30-11 40-28 37-15 33Z"/>
    <circle cx="96" cy="13" r="1.2" fill="#ffda8b"/></g>
    <path d="M242 56l10-6 26 2 14-22 12 6 3 6-10-1-8 16-6 5 14 7-2 16-4-2 1-11-16-5-5-3-12 2-11 12-15 7-4 6-4-2 6-8 11-7 4-12-9-5Z"/>
    <path d="M296 36Q280 3 257 30Q282 12 291 38M295 35Q293 10 273 18Q291 17 291 35"/>`,
  voice: `<path d="M0 150V125Q27 111 69 103L78 91Q52 80 59 45C62 19 105 13 118 37L126 47 123 49 127 61 136 71 127 73 128 79 120 81 128 84 125 96 106 95 109 109Q148 119 165 150Z"/>
    <path d="M360 150V117L313 104 302 89Q331 79 313 38Q297 16 269 29L249 46 251 54 241 68 249 71 246 77 252 83 251 93 270 94 267 110Q230 116 205 150Z"/>
    <path d="M127 32Q102 10 81 20L59 32 41 55 54 53 33 83 45 80 26 109 80 99 100 48ZM257 32Q302 3 325 40L338 82 327 72 346 111 303 104 285 56Z"/>
    <path fill="none" stroke="#fff5c3" stroke-width="4" stroke-linecap="round" d="M152 71q9 10 0 20M169 59q19 22 0 44M186 46q32 34 0 69"/>
    <path fill="#f2bc71" d="M74 57l27-19-12 15ZM279 55l31-13-8-6Z"/>`,
  bark: `<g transform="rotate(-16 180 81)">
    ${[0,1,2,3,4,5].map(i=>`<g transform="translate(${71+(i*17)%42} ${44+i*12})">
    <path stroke="#522719" stroke-width="2" fill="${i%2?'#8f4229':'#b96538'}" d="M0 0l78 -2 57 2 53-4v12l-68 3-79-1-41 2Z"/>
    <ellipse cy="6" rx="5" ry="6" fill="#ffce7e" stroke="#632e1d" stroke-width="2"/>
    <path d="M16 4l29-2 17 2M128 5l30-4 13 1" fill="#582c21"/></g>`).join('')}
    <g stroke="#3c201b" stroke-width="2" fill="#ffc783">${[-11,-2,7].map(n=>`<path transform="translate(${n} 0)" d="M172 38q18 33 6 78l-8 1q8-46-7-78Z"/>`).join('')}
    <path d="M190 82q48-43 43-22t-43 26c56 16 41 50-4 5l-20 1-6-12 22-6ZM194 80q40-14 32-19ZM195 89q29 23 29 15Z" fill-rule="evenodd"/></g></g>`,
  roots: `<path d="M0 144Q65 128 118 128L165 121Q188 117 229 125L360 135V150H0Z"/>
    <path fill="none" stroke="#ffdfa1" stroke-width="2" d="M180 104L132 75 78 39M132 75l32-52M180 104l55-39 49-27M235 65l-12-39"/>
    ${[[180,104,10],[132,75,8],[78,39,6],[164,23,6],[235,65,8],[284,38,6],[223,26,6]].map(([x,y,r])=>
      `<circle cx="${x}" cy="${y}" r="${r+5}" fill="#ffedba" opacity=".22"/><circle cx="${x}" cy="${y}" r="${r}" fill="#ffedba"/>`).join('')}`,
  dusk: `<path d="M0 106L34 103 94 116 133 127 148 150H0ZM192 150L235 114 319 102 360 93V150Z"/>
    <g transform="translate(270 111) scale(-1 1)">${traveler}</g>
    <path d="M273 61l18 9 6 21-18 2-3-22Z"/>
    <path d="M95 93Q114 53 158 70L176 54 170 82 157 76Q135 98 95 93Z"/>
    <path d="M113 70l13-10 15 7M132 84l10 9 3-11Z"/><circle cx="109" cy="83" r="2" fill="#ffd47e"/>
    <path fill="none" stroke="#ffe0a2" stroke-width="2" d="M97 103l-9-8m18 4 3-5m-32 10 18 3m25-3 31-2m-39 9h43m-19 6h36"/>`,
}

export function illustration(key) {
  const [sky, light, far, ridge, pines, ink] = palettes[key]
  const night = key === 'wolves' || key === 'roots'
  const sunX = key === 'voice' ? 180 : key === 'wolves' ? 206 : key === 'roots' ? 44 : 216
  return `<svg viewBox="0 0 360 145" aria-hidden="true">
    <defs><linearGradient id="sky-${key}" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset=".7" stop-color="${light}"/></linearGradient></defs>
    <path fill="url(#sky-${key})" d="M0 0H360V145H0Z"/>
    ${night ? Array.from({length:32},(_,i)=>`<circle fill="#fff" cx="${(41*i)%360}" cy="${(i*i*11)%69}" r="${i%3===0?1:.5}"/>`).join('') : ''}
    <circle cx="${sunX}" cy="48" r="${night ? 19 : 34}" fill="#fff3c9"/>
    <path fill="${far}" d="M0 47L54 69 108 38 126 43 160 68 191 53 226 70 282 42 309 54 360 33V104H0Z"/>
    <path fill="${ridge}" d="M0 40L27 56 41 53 101 86 159 75 195 92 233 83 289 64 324 79 360 51V106H0Z"/>
    <path fill="${light}" d="M0 101H360V150H0Z"/>
    <path fill="${ridge}" opacity=".59" d="M0 102L272 104 154 107 252 109 200 112 293 116 172 120 239 122 360 129V150H0Z"/>
    <path fill="${pines}" d="M0 64Q82 96 159 100L0 110ZM360 78L199 102H360Z"/>
    <g fill="${pines}">${Array.from({length:24},(_,i)=>pine(i*16,100,Math.abs(i-11)*.043+(i%3)*.06)).join('')}</g>
    <g fill="${ink}">${pine(11,136,1.8)}${pine(30,139,1.16)}${pine(344,130,1.9)}${pine(323,140,1.3)}
      <path d="M0 110L69 126 132 145H0ZM360 99L320 117 214 145H360Z"/>${scenes[key]}</g></svg>`
}
