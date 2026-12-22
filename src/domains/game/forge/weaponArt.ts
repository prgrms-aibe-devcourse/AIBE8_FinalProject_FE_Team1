// 무기 그림 (디자인 시안 v2 weapon-art-v2.js를 옮김). weaponSvg(무기 code, 단계)가 SVG 글자를 돌려준다.
// 무기 본체는 도트 그림(pixel.ts), 기운은 SVG 효과로 감싼다.
// 5단계마다 모습이 크게 바뀐다: 원형(+1) → 정련(+6) → 각인(+11) → 각성(+16). 각성하면 파편·보석이 본체에서 떨어져 떠다닌다.
//
// 기운 세기(power)는 희귀도와 모습으로 정한다 (POWER). 일반 무기는 끝까지 약하다
//   1: 테두리 빛  2: 일렁이는 기운 + 감도는 오로라 띠  3: 바깥 불꽃  4: 띠가 셋, 레전더리는 마법진

import {
  WEAPON_BY_CODE,
  formOf,
  type Rarity,
  type WeaponDesign,
} from './roster'
import { Sprite } from './pixel'
import { DRAW, type DrawForm } from './weaponForms'

let uid = 0
const POWER: Record<Rarity, number[]> = {
  COMMON: [0, 0.5, 1, 1.5, 2.5],
  RARE: [1, 2, 3, 4, 5],
  EPIC: [1.5, 2.5, 4, 5, 6],
  LEGENDARY: [1, 3, 4.5, 6, 7],
  SPECIAL: [0, 1, 2.5, 4.5, 6],
}

// 무기가 내뿜는 기운의 색
// - glow: 기운 색, core: 가운데 밝은 색, soft: 기운을 반만 (일반 무기), smoke: 검은 연기,
//   alt: 둘째 색, ascend: +20 바깥 기운 색
export type AuraColor = {
  name: string
  glow: string
  core: string
  soft?: boolean
  smoke?: string
  alt?: string
  ascend?: string
}

// 무기 하나를 그릴 때 함수들이 같이 보는 값
type ArtContext = {
  id: string
  tier: number
  step: number
  level: number
  el: AuraColor
  power: number
  weapon: WeaponDesign
  rand: () => number
}

export type WeaponSvgOptions = {
  // 기운이 일렁이고 무기가 떠다니게 할지
  animate?: boolean
  // 아직 모르는 무기: 검은 그림자만
  silhouette?: boolean
  className?: string
}

export const ELEMENTS: Record<string, AuraColor> = {
  steel: { name: '강철', glow: '#d6e0ee', core: '#ffffff', soft: true },
  azure: { name: '청람', glow: '#2f8cff', core: '#cfe6ff' },
  verdant: { name: '숲바람', glow: '#1ed47e', core: '#d2ffe6' },
  dawn: { name: '빛', glow: '#ffc93a', core: '#fffbea' },
  abyss: { name: '어둠', glow: '#8f3dff', core: '#e2ccff', smoke: '#07030d' },
  sky: { name: '하늘', glow: '#45b8ff', core: '#ffffff', ascend: '#ffd86b' },
  frost: { name: '서리', glow: '#6fe3ff', core: '#ffffff' },
  amber: { name: '대지', glow: '#ffa52b', core: '#ffeabd' },
  magma: { name: '용암', glow: '#ff5a14', core: '#ffd23a' },
  crimson: { name: '홍염', glow: '#ff2238', core: '#ffd0d0' },
  bloom: { name: '꽃', glow: '#ff74b8', core: '#ffe6f2' },
  ember: { name: '등불', glow: '#ff8a2a', core: '#ffe7b0' },
  star: { name: '별', glow: '#5d6cff', core: '#e8ecff' },
  whiteMana: { name: '백', glow: '#eef8ff', core: '#ffffff' },
  violetMana: { name: '자', glow: '#a23dff', core: '#f0dcff' },
  forest: { name: '숲', glow: '#3fd64b', core: '#dcffd8' },
  wind: { name: '바람', glow: '#4ef0cb', core: '#f0fffb' },
  thunder: { name: '번개', glow: '#ffe014', core: '#ffffff' },
  dragon: { name: '쌍룡', glow: '#2f7bff', core: '#d8f4ff', alt: '#5ff2ff' },
  venom: { name: '독', glow: '#a6ff14', core: '#f3ffd2' },
  moon: { name: '달빛', glow: '#8cb0ff', core: '#ffffff' },
  ghost: { name: '영혼', glow: '#1fffc4', core: '#d8fff5' },
  eclipse: { name: '월식', glow: '#9a9aa8', core: '#e6e6ee', smoke: '#050308' },
  comic: { name: '웃음', glow: '#ff5aa5', core: '#fff3a0', alt: '#ffe14d' },
  tide: { name: '바다', glow: '#1fc8c8', core: '#e0fffb' },
  spore: { name: '포자', glow: '#6effa0', core: '#efffe6' },
  time: { name: '시간', glow: '#7fe0ff', core: '#fffbe8', alt: '#ffd27a' },
}

const cache = new Map<string, { body: string; float: string | null }>()

// 모습이 커질수록 카메라를 뒤로 뺀다: 길이는 그대로, 폭과 장식은 작게
const ZOOM = [1, 1, 1.08, 1.16, 1.24]
// 적룡 도끼는 크게 보이게, 월식의 단검은 늘리지 않아 단검 길이를 지킨다
const ZOOM_BY_CODE: Record<string, number[]> = {
  CRIMSON: [1, 1, 1, 1, 1],
  ECLIPSE: [1, 1, 1, 1, 1],
}

export function weaponSvg(
  code: string,
  level: number,
  options: WeaponSvgOptions = {},
) {
  const weapon = WEAPON_BY_CODE[code]
  const draw = DRAW[code]
  if (!weapon || !draw) return ''
  const { animate = false, silhouette = false, className = '' } = options
  const id = `w2-${++uid}`
  const tier = formOf(level)
  const step = (level - 1) % 5
  const el = ELEMENTS[weapon.element]
  if (el === undefined) return ''
  const power = silhouette
    ? -1
    : POWER[weapon.rarity][tier] + (step >= 3 ? 0.5 : 0)
  const ctx: ArtContext = {
    id,
    tier,
    step,
    level,
    el,
    power,
    weapon,
    rand: seeded(hash(code) + level * 7),
  }

  const art = spritesOf(code, tier, el, draw)
  const legendary = weapon.rarity === 'LEGENDARY'
  const image = (url: string) =>
    `<image href="${url}" width="240" height="360" style="image-rendering:pixelated" preserveAspectRatio="none"/>`
  const layer = (name: string, url: string | null, cls: string) => {
    if (!url) return ''
    if (silhouette) return `<g filter="url(#${id}-sil)">${image(url)}</g>`
    return `<g class="${cls}">${auraLayers(ctx, name)}<g id="${id}-${name}">${image(url)}</g></g>`
  }

  return `<svg class="w2 ${animate ? 'is-animated' : ''} ${className}" viewBox="0 0 240 360" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${weapon.name} +${level}">
    <defs>
      ${background(ctx)}
      <filter id="${id}-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.4"/></filter>
      <filter id="${id}-sil"><feFlood flood-color="#1b1f2c"/><feComposite operator="in" in2="SourceAlpha"/></filter>
      ${silhouette ? '' : auraFilters(ctx, animate)}
      ${silhouette ? '' : ribbonGradient(ctx)}
    </defs>
    <rect width="240" height="360" fill="#0a0b10"/>
    <rect width="240" height="360" fill="url(#${id}-bg)"/>
    <ellipse cx="120" cy="350" rx="64" ry="6" fill="#000" opacity=".6"/>
    ${!silhouette && level >= 20 ? ascension(ctx) : ''}
    ${!silhouette && legendary && power >= 4 ? sigil(ctx) : ''}
    ${silhouette ? '' : ribbons(ctx, animate, 'back')}
    ${layer('body', art.body, 'w-bob')}
    ${layer('float', art.float, 'w-bob2')}
    ${silhouette ? '' : ribbons(ctx, animate, 'front')}
    ${silhouette ? '' : motes(ctx)}
    ${!silhouette && level >= 20 ? sparks(ctx) : ''}
  </svg>`
}

function spritesOf(
  code: string,
  tier: number,
  el: AuraColor,
  draw: DrawForm[],
) {
  const zoom = (ZOOM_BY_CODE[code] ?? ZOOM)[tier]
  const key = `${code}:${tier}`
  if (!cache.has(key)) {
    const body = new Sprite(zoom)
    const float = new Sprite(zoom)
    draw[tier]({ s: body, f: float, el, rnd: seeded(hash(code) + tier * 101) })
    cache.set(key, {
      body: body.outline().toDataURL(),
      float: float.isEmpty() ? null : float.outline().toDataURL(),
    })
  }
  const sprites = cache.get(key)
  if (sprites === undefined) {
    throw new Error(`무기 ${key} 그림을 만들지 못했습니다`)
  }
  return sprites
}

// ---------- 기운 ----------

function background(ctx: ArtContext) {
  const { id, el, power } = ctx
  const strength = Math.max(0, Math.min(0.4, 0.05 + power * 0.06))
  return `<radialGradient id="${id}-bg" cx=".5" cy=".45" r=".6">
      <stop offset="0" stop-color="${el.glow}" stop-opacity="${strength}"/>
      <stop offset=".65" stop-color="${el.glow}" stop-opacity="${strength * 0.22}"/>
      <stop offset="1" stop-color="${el.glow}" stop-opacity="0"/>
    </radialGradient>`
}

function auraFilters(ctx: ArtContext, animate: boolean) {
  const { id, el } = ctx
  const k = el.soft ? 0.5 : 1
  const ascended = ctx.level >= 20
  const anim = (dur: number) =>
    animate
      ? `<animate attributeName="baseFrequency" dur="${dur}s" values="0.02 0.055;0.03 0.075;0.02 0.055" repeatCount="indefinite"/>`
      : ''
  // 실루엣을 넓히고(dilate) 잡음으로 일렁이게 한 뒤 위로 띄우고 살짝 번지게 한다
  const wisp = (
    name: string,
    radius: number,
    scale: number,
    blur: number,
    color: string,
    opacity: number,
    seed: number,
    dur: number,
  ) => `
    <filter id="${id}-${name}" x="-80%" y="-50%" width="260%" height="200%">
      <feMorphology in="SourceAlpha" operator="dilate" radius="${radius}" result="d"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.02 0.055" numOctaves="2" seed="${seed}" result="n">${anim(dur)}</feTurbulence>
      <feDisplacementMap in="d" in2="n" scale="${scale}" xChannelSelector="R" yChannelSelector="G" result="w"/>
      <feOffset in="w" dy="${-scale / 3}" result="o"/>
      <feGaussianBlur in="o" stdDeviation="${blur}" result="b"/>
      <feFlood flood-color="${color}" flood-opacity="${opacity}"/>
      <feComposite in2="b" operator="in"/>
    </filter>`
  // +20은 +16과 다른 기운: 바깥은 다른 색, 테두리는 하얗게 달아오르고, 불꽃이 더 크다
  const rimColor = ascended ? el.core : el.glow
  const outerColor = ascended ? ascendColor(el) : (el.alt ?? el.glow)
  return `
    <filter id="${id}-rim" x="-30%" y="-30%" width="160%" height="160%">
      <feMorphology in="SourceAlpha" operator="dilate" radius="${ascended ? 3 : 2.5}" result="d"/>
      <feGaussianBlur in="d" stdDeviation="${ascended ? 1 : 1.4}" result="b"/>
      <feFlood flood-color="${rimColor}" flood-opacity="${0.9 * k}"/>
      <feComposite in2="b" operator="in"/>
    </filter>
    ${wisp('mid', ascended ? 7 : 6, ascended ? 34 : 30, 1.2, el.smoke ?? el.glow, el.smoke ? 0.92 : (ascended ? 0.75 : 0.6) * k, 4, 2.6)}
    ${wisp('outer', ascended ? 16 : 12, ascended ? 66 : 54, 3, outerColor, el.smoke ? 0.55 : (ascended ? 0.5 : 0.34) * k, 9, 3.4)}`
}

function auraLayers(ctx: ArtContext, name: string) {
  const { id, power } = ctx
  const target = `#${id}-${name}`
  let out = ''
  if (power >= 3) out += `<use href="${target}" filter="url(#${id}-outer)"/>`
  if (power >= 2) out += `<use href="${target}" filter="url(#${id}-mid)"/>`
  if (power >= 1) out += `<use href="${target}" filter="url(#${id}-rim)"/>`
  return out
}

function ribbonGradient(ctx: ArtContext) {
  const { id, el, level } = ctx
  const mid = level >= 20 ? ascendColor(el) : (el.alt ?? el.core)
  return `<linearGradient id="${id}-rib" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stop-color="${el.glow}" stop-opacity="0"/>
      <stop offset=".2" stop-color="${el.glow}" stop-opacity=".9"/>
      <stop offset=".6" stop-color="${mid}" stop-opacity=".8"/>
      <stop offset="1" stop-color="${el.glow}" stop-opacity="0"/>
    </linearGradient>`
}

// 무기를 나선으로 감고 올라가는 오로라 띠. back은 무기 뒤, front는 무기 앞을 지나가는 조각
function ribbons(ctx: ArtContext, animate: boolean, side: 'back' | 'front') {
  const { id, el, power, level } = ctx
  if (power < 2) return ''
  const count = (power >= 4 ? 3 : 2) + (level >= 20 ? 1 : 0)
  const spiral = (amp: number, freq: number, phase: number) => {
    let d = ''
    for (let y = 340; y >= 20; y -= 8) {
      const taper = 0.55 + 0.45 * Math.sin(((340 - y) / 320) * Math.PI)
      const x = 120 + amp * taper * Math.sin(y * freq + phase)
      d += `${d ? 'L' : 'M'}${x.toFixed(1)} ${y} `
    }
    return d
  }
  let out = ''
  for (let i = 0; i < count; i++) {
    const amp = 40 + i * 11
    const freq = 0.024 + i * 0.005
    const phase = i * 2.1
    const frames = [0, Math.PI, Math.PI * 2].map((p) =>
      spiral(amp, freq, phase + p),
    )
    const flow = animate
      ? `<animate attributeName="d" dur="${5 + i * 1.3}s" values="${frames.join(';')}" repeatCount="indefinite"/>`
      : ''
    if (side === 'back') {
      out += `<path d="${frames[0]}" fill="none" stroke="url(#${id}-rib)" stroke-width="${9 - i * 2}" stroke-linecap="round" opacity="${el.smoke ? 0.7 : 0.45}" filter="url(#${id}-soft)">${flow}</path>`
      out += `<path d="${frames[0]}" fill="none" stroke="url(#${id}-rib)" stroke-width="1.6" stroke-linecap="round" opacity=".8">${flow}</path>`
    } else {
      const dash = animate
        ? `<animate attributeName="stroke-dashoffset" dur="${3 + i}s" values="0;-260" repeatCount="indefinite"/>`
        : ''
      out += `<path d="${frames[0]}" fill="none" stroke="${el.core}" stroke-width="2" stroke-linecap="round" stroke-dasharray="46 84" opacity=".75">${flow}${dash}</path>`
    }
  }
  return out
}

// +20에서만 보이는 빛기둥과 빛줄기. 일반 무기는 은은한 금빛으로만
function ascension(ctx: ArtContext) {
  const { id, el, weapon } = ctx
  const common = weapon.rarity === 'COMMON'
  const color = common ? '#ffe7a8' : el.glow
  let beams = ''
  if (!common) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2
      const r = i % 2 ? 150 : 210
      beams += `<line x1="120" y1="150" x2="${(120 + Math.cos(a) * r).toFixed(1)}" y2="${(150 + Math.sin(a) * r).toFixed(1)}" stroke="${el.core}" stroke-width="${i % 2 ? 1 : 2}" opacity=".35"/>`
    }
  }
  return `<linearGradient id="${id}-pillar" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="${color}" stop-opacity="0"/>
      <stop offset=".5" stop-color="${color}" stop-opacity="${common ? 0.35 : 0.6}"/>
      <stop offset="1" stop-color="${color}" stop-opacity="0"/>
    </linearGradient>
    <rect class="w-pulse" x="70" y="0" width="100" height="360" fill="url(#${id}-pillar)"/>
    ${beams ? `<g class="w-spin">${beams}</g>` : ''}`
}

// 레전더리 무기 뒤의 문양. 무기마다 모양이 다르다
// +20 기운의 바깥 색. 따로 정하지 않았으면 기운 색의 색상을 돌려 만든다
function ascendColor(el: AuraColor) {
  return el.ascend ?? el.alt ?? rotateHue(el.glow, 40)
}

// +20에서 무기 둘레로 튀는 번개 같은 빛 갈래
function sparks(ctx: ArtContext) {
  const { el, rand } = ctx
  const color = ascendColor(el)
  let out = ''
  for (let i = 0; i < 6; i++) {
    let x = 50 + rand() * 140
    let y = 40 + rand() * 260
    let d = `M${x.toFixed(0)} ${y.toFixed(0)}`
    for (let k = 0; k < 4; k++) {
      x += (rand() - 0.5) * 22
      y += 6 + rand() * 10
      d += ` L${x.toFixed(0)} ${y.toFixed(0)}`
    }
    out += `<g class="w-flicker" style="animation-delay:${(rand() * 2).toFixed(2)}s">
      <path d="${d}" fill="none" stroke="${color}" stroke-width="4" stroke-opacity=".45" stroke-linejoin="bevel"/>
      <path d="${d}" fill="none" stroke="${el.core}" stroke-width="1.6" stroke-linejoin="bevel"/></g>`
  }
  return out
}

function rotateHue(hex: string, deg: number) {
  const n = parseInt(hex.slice(1), 16)
  const [r, g, b] = [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  const d = max - min
  if (d === 0) return '#ffffff'
  const sat = d / (1 - Math.abs(2 * l - 1))
  let h =
    max === r
      ? ((g - b) / d) % 6
      : max === g
        ? (b - r) / d + 2
        : (r - g) / d + 4
  h = (h * 60 + deg + 360) % 360
  const c = (1 - Math.abs(2 * l - 1)) * sat
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = l - c / 2
  const [rr, gg, bb] =
    h < 60
      ? [c, x, 0]
      : h < 120
        ? [x, c, 0]
        : h < 180
          ? [0, c, x]
          : h < 240
            ? [0, x, c]
            : h < 300
              ? [x, 0, c]
              : [c, 0, x]
  const to = (v: number) => Math.round((v + m) * 255)
  return `#${((1 << 24) + (to(rr) << 16) + (to(gg) << 8) + to(bb)).toString(16).slice(1)}`
}

function sigil(ctx: ArtContext) {
  const { el, tier, weapon } = ctx
  const style = `fill="none" stroke="${el.glow}" stroke-width="1.2" opacity="${0.35 + tier * 0.08}"`
  const lines = (pts: number[][]) =>
    pts
      .map(
        ([x1, y1, x2, y2]) =>
          `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`,
      )
      .join('')
  switch (weapon.code) {
    case 'CRIMSON':
      // 용의 발톱 자국
      return `<g ${style} stroke-width="5" stroke-linecap="round">${lines([
        [40, 60, 120, 300],
        [80, 40, 160, 290],
        [120, 30, 200, 270],
      ])}</g>`
    case 'MILLENNIUM': {
      // 꽃잎 여섯 장으로 된 문양
      let petals = ''
      for (let i = 0; i < 6; i++)
        petals += `<ellipse cx="120" cy="120" rx="22" ry="52" transform="rotate(${i * 60} 120 170)"/>`
      return `<g class="w-spin" ${style}>${petals}<circle cx="120" cy="170" r="10"/></g>`
    }
    case 'VIOLET':
      // 조준선: 겹친 사각형과 십자
      return `<g ${style}><rect x="60" y="110" width="120" height="120" transform="rotate(45 120 170)"/><rect x="80" y="130" width="80" height="80"/>${lines(
        [
          [120, 40, 120, 120],
          [120, 220, 120, 300],
          [10, 170, 70, 170],
          [170, 170, 230, 170],
        ],
      )}</g>`
    case 'TWINDRAGON': {
      // 서로 감아 오르는 두 줄기 용 비늘 무늬
      let coils = ''
      for (const phase of [0, Math.PI]) {
        let d = ''
        for (let y = 330; y >= 30; y -= 10)
          d += `${d ? 'L' : 'M'}${(120 + Math.sin(y / 40 + phase) * 80).toFixed(1)} ${y} `
        coils += `<path d="${d}" stroke-width="3" stroke-dasharray="6 4" stroke="${phase ? el.alt : el.glow}"/>`
      }
      return `<g ${style}>${coils}</g>`
    }
    case 'ECLIPSE':
      // 엇갈린 두 번의 베기 자국 (잿빛·붉은빛)
      return `<g opacity="${0.45 + tier * 0.1}" stroke-linecap="round">${lines([[50, 40, 190, 300]]).replace('<line', `<line stroke="${el.glow}" stroke-width="4"`)}${lines([[190, 40, 50, 300]]).replace('<line', '<line stroke="#b3202f" stroke-width="4"')}</g>`
    default: {
      // 용사: 육각별 마법진
      let ticks = ''
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2
        const r2 = i % 3 ? 100 : 106
        ticks += `<line x1="${(120 + Math.cos(a) * 96).toFixed(1)}" y1="${(170 + Math.sin(a) * 96).toFixed(1)}" x2="${(120 + Math.cos(a) * r2).toFixed(1)}" y2="${(170 + Math.sin(a) * r2).toFixed(1)}"/>`
      }
      const tri = (rot: number) =>
        `<path d="M120 92 L187 209 L53 209 Z" transform="rotate(${rot} 120 170)"/>`
      return `<g class="w-spin" ${style}><circle cx="120" cy="170" r="92"/>${ticks}${tri(0)}${tri(60)}</g>`
    }
  }
}

function motes(ctx: ArtContext) {
  const { el, power, step, rand } = ctx
  if (power < 1) return ''
  const count = Math.floor(power * 3 + step)
  let out = ''
  for (let i = 0; i < count; i++) {
    const x = 40 + rand() * 160
    const y = 60 + rand() * 270
    const size = 2 + Math.floor(rand() * 2) * 2
    const color = i % 3 === 0 ? el.core : el.alt && i % 2 ? el.alt : el.glow
    out += `<rect class="w-mote" style="animation-delay:${(rand() * 4).toFixed(2)}s;animation-duration:${(3 + rand() * 3).toFixed(2)}s" x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${size}" height="${size}" fill="${color}"/>`
  }
  return out
}

// ---------- 도구 ----------

function hash(text: string) {
  let h = 2166136261
  for (const ch of text) {
    h ^= ch.charCodeAt(0)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function seeded(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
