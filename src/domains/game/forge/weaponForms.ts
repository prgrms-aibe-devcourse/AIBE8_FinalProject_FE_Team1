// 무기 61종 × 모습 5개의 도트 그림 (+20 모습은 아래 ASCEND와 추가 무기 함수가 그린다).
// DRAW[코드][모습] = ({ s, f, el, rnd }) => void
//   s: 본체, f: 본체에서 떨어져 떠다니는 부분(따로 움직인다), el: 기운 색, rnd: 무기마다 고정된 난수
// 좌표는 가로 60 × 세로 90 도트. C(30)가 가운데다.

import {
  C,
  qpts,
  mirror,
  ramp,
  type Point,
  type Ramp,
  type ShadeMode,
  type Sprite,
} from './pixel'
import type { AuraColor } from './weaponArt'

// 모습 하나를 그리는 함수가 받는 값
export type DrawArgs = {
  // 본체
  s: Sprite
  // 본체에서 떨어져 떠다니는 부분
  f: Sprite
  // 기운 색
  el: AuraColor
  // 무기마다 고정된 난수 (0 이상 1 미만)
  rnd: () => number
}
export type DrawForm = (args: DrawArgs) => void

type Rnd = () => number
// 칼날: o.fuller 가운데 홈, o.runes 홈에 4칸마다 빛나는 룬, o.core 홈 전체가 빛난다
type BladeOptions = { fuller?: boolean; runes?: string; core?: string }
type GripOptions = { half?: number; rings?: Ramp }
// [모양, 위, 아래, 반폭, 색]
type BladeSpec = [kind: string, top: number, base: number, w: number, r: Ramp]
// [모양, 길이, 색]
type GuardSpec = [type: string, L: number, r: Ramp]
// [길이, 색, 옵션]
type GripSpec = [length: number, r: Ramp, options?: GripOptions]
// [모양, 색, 보석색]
type PommelSpec = [kind: string, r: Ramp, color?: string]
type SwordOptions = {
  rnd?: Rnd
  blade: BladeSpec
  bladeOpt?: BladeOptions
  back?: (base: number) => void
  after?: (base: number) => void
  rust?: number
  chip?: number
  guard: GuardSpec
  gem?: string
  gemSize?: number
  grip: GripSpec
  pommel: PommelSpec
}
type DaggerOptions = {
  blade: BladeSpec
  bladeOpt?: BladeOptions
  edge?: boolean
  edgeColor?: string
  guard: GuardSpec
  gem?: string
  grip: GripSpec
  pommel: PommelSpec | null
}
type HaftOptions = { wrap?: Ramp; rings?: Ramp; cap?: Ramp; capGem?: string }
// 초승달 도끼날: nt·nb 목 위·아래, ht·hb 날 끝 위·아래, reach 뻗는 길이, bulge 볼록한 정도
type MoonConfig = {
  nt: number
  nb: number
  ht: number
  hb: number
  reach: number
  bulge: number
}
type MoonBladeOptions = { edge?: string; band?: Ramp; gap?: number }
type ShaftOptions = { trim?: Ramp; bands?: number[] }
// 활 모양: top·bottom 활 끝 높이, belly 손잡이 x, tipX 시위 x, nock 화살촉 x
type BowShape = {
  top: number
  bottom: number
  belly: number
  tipX: number
  nock: number
}
type BowFrameOptions = {
  bend?: number
  thick?: number
  string?: string
  slack?: boolean
}
type ArrowOptions = {
  shaft?: string
  crude?: boolean
  head?: Ramp
  fletch?: Ramp
}
type CrossbowOptions = {
  top: number
  bottom: number
  py: number
  span: number
  wood: Ramp
  prod: Ramp
  bolt?: Ramp
}
type FishOptions = {
  top: number
  bottom: number
  w: number
  r: Ramp
  frost?: boolean
}

// [가장 어두움, 어두움, 중간, 밝음, 하이라이트]
export const P = {
  iron: ['#2a2c33', '#4b4f59', '#737885', '#a2a7b2', '#d3d6dc'],
  rustIron: ['#24170f', '#4a2c18', '#6e4426', '#8f6040', '#b08060'],
  steel: ['#262b36', '#4c5566', '#7f8ba0', '#bcc6d4', '#f3f6fa'],
  silver: ['#2e3646', '#5a6880', '#95a5bd', '#d3ddea', '#ffffff'],
  darkSteel: ['#14161f', '#2e3245', '#4f5570', '#7c84a3', '#b6bdd6'],
  gold: ['#3f2507', '#7d4e12', '#c08a26', '#eec65a', '#fff1b8'],
  bronze: ['#33200e', '#64391a', '#9a5f2c', '#cf9455', '#f3c992'],
  wood: ['#26160a', '#4a2c15', '#714422', '#9c6638', '#c38e5c'],
  darkwood: ['#1a0e07', '#351f11', '#563420', '#7a4c30', '#9c6b48'],
  paleWood: ['#4a3520', '#7d5f3c', '#b08b5c', '#d9b98a', '#f3dfba'],
  leather: ['#1f1209', '#3f2616', '#66402a', '#8e5d3f', '#b4815e'],
  blueLeather: ['#0d1536', '#1b2c6e', '#2d4cad', '#4d7be0', '#8bb2ff'],
  redLeather: ['#28060c', '#56101c', '#8f1d2c', '#c83a45', '#f07b80'],
  greenLeather: ['#0b2114', '#174128', '#256a40', '#3d955c', '#73c48e'],
  purpleLeather: ['#170828', '#321257', '#53228f', '#7d45c4', '#b388f0'],
  cord: ['#3a2e1c', '#6b5a3a', '#a08a5e', '#cdb88a', '#efe0b8'],
  paper: ['#6a6458', '#a8a090', '#d8d0bc', '#f2ecdc', '#ffffff'],
  white: ['#58616f', '#949eaf', '#c9d1dd', '#edf1f7', '#ffffff'],
  azure: ['#14264a', '#2a4f8c', '#5a8bcd', '#a8cdf4', '#f0f8ff'],
  water: ['#0a3a7a', '#1f6fd0', '#4fa8ff', '#a8dcff', '#ffffff'],
  verdant: ['#0f2c1f', '#245a45', '#4a9474', '#9bd4b6', '#effff6'],
  leaf: ['#0b2a10', '#185a22', '#2f9238', '#62c95c', '#b8f2a6'],
  dawn: ['#4d3206', '#9b6b15', '#dcb452', '#fbeab4', '#ffffff'],
  lightCore: ['#c98a10', '#ffd23a', '#ffe98a', '#fff6cf', '#ffffff'],
  abyss: ['#060309', '#160f22', '#2e2247', '#54427d', '#9a84d6'],
  eclipse: ['#040306', '#0f0c13', '#211c28', '#3a3346', '#6e6380'],
  obsidian: ['#050407', '#121018', '#23202e', '#3d3850', '#8a84a8'],
  sky: ['#1c3550', '#3b6890', '#79a8d6', '#cfe6fb', '#ffffff'],
  ice: ['#0c3249', '#25718f', '#62b8d8', '#b6ebf9', '#ffffff'],
  stone: ['#2a1f15', '#54412c', '#85694b', '#b69a73', '#e2cfa8'],
  lavaRock: ['#100505', '#2a0d0b', '#481a15', '#6e2c22', '#9a4a33'],
  crimson: ['#1c0508', '#401019', '#71202d', '#ad3f4b', '#ea868c'],
  red: ['#2b050d', '#5f0e1c', '#a21a2c', '#de3d48', '#ff8d8d'],
  night: ['#0a0c28', '#1a2062', '#2f38a2', '#5b66dc', '#b3baff'],
  moon: ['#1f2d55', '#3d5491', '#7c95d2', '#c6d4f6', '#ffffff'],
  violet: ['#1a0930', '#3a1670', '#622fb0', '#9c64e8', '#d8b8ff'],
  mint: ['#163f37', '#2c7565', '#5fbfa6', '#aef0de', '#f2fffb'],
  yellow: ['#3d2c00', '#7d5d00', '#d1a200', '#ffd92e', '#fff7b0'],
  aurora: ['#123a3a', '#2b7570', '#5fc0ad', '#b4f2e0', '#ffffff'],
  venom: ['#1d2e10', '#3d5b22', '#6a923e', '#a9cd78', '#e8ffc8'],
  ghost: ['#08362c', '#11695a', '#22a88f', '#7ff0d6', '#e5fff9'],
  bone: ['#5a5040', '#8f8268', '#c4b898', '#e6dcc0', '#fffaf0'],
  pink: ['#4a0f26', '#8c2148', '#d44a80', '#f28fb7', '#ffd6e7'],
  leekGreen: ['#0d3613', '#1d6626', '#36a03f', '#77d46a', '#c6f6b2'],
  leekWhite: ['#6a7660', '#a8b49a', '#dde5cf', '#f6f9ef', '#ffffff'],
  wilt: ['#2a2410', '#55501f', '#857f35', '#b3ad5e', '#dcd89a'],
  fish: ['#1a2c45', '#35557c', '#6f92b8', '#b5cde3', '#f2f8ff'],
  paleFish: ['#3a4048', '#646c78', '#8f98a4', '#b9c0c8', '#dde2e8'],
  bamboo: ['#4a3a14', '#7f6827', '#b39a48', '#dcc678', '#f6ebb0'],
  butter: ['#6b4b0a', '#b98914', '#ecc441', '#fde58a', '#fffbe0'],
  plastic: ['#8a8f99', '#b8bdc6', '#dfe3ea', '#f4f6fa', '#ffffff'],
  blackSteel: ['#060509', '#15121b', '#2c2733', '#4a4354', '#8a8098'],
  blackLeather: ['#050406', '#120e14', '#221a24', '#352a38', '#4e4252'],
  redBlack: ['#0a0305', '#2a070d', '#5a0f1c', '#b3202f', '#e8505c'],
}

const RUST = ['#4a2410', '#6e3815', '#8f4a1c']
const DEG = Math.PI / 180

// ---------- 기본 도구 ----------

function sym(s: Sprite, pts: Point[], r: Ramp, mode: ShadeMode = 'cyl') {
  s.poly(pts, r, mode)
  s.poly(mirror(pts), r, mode)
}

function rot(
  pts: readonly Point[],
  deg: number,
  cx: number,
  cy: number,
): Point[] {
  const a = deg * DEG
  return pts.map(([x, y]) => [
    cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a),
    cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a),
  ])
}

function diamond(
  s: Sprite,
  x: number,
  y: number,
  rx: number,
  ry: number,
  r: Ramp,
  mode: ShadeMode = 'cyl',
) {
  s.poly(
    [
      [x, y - ry],
      [x + rx, y],
      [x, y + ry],
      [x - rx, y],
    ],
    r,
    mode,
  )
}

// 녹: 이미 칠한 칸 중 일부를 녹 색으로
function rust(s: Sprite, rnd: Rnd, y0: number, y1: number, amount: number) {
  for (let y = y0; y < y1; y++) {
    for (let x = 0; x < 60; x++)
      if (s.get(x, y) && rnd() < amount)
        s.set(x, y, RUST[Math.floor(rnd() * 3)])
  }
}

// 이 빠짐: 줄 끝 칸을 지운다. side는 'l', 'r', 'both'
function chip(
  s: Sprite,
  rnd: Rnd,
  y0: number,
  y1: number,
  count: number,
  side: 'l' | 'r' | 'both' = 'both',
) {
  for (let i = 0; i < count; i++) {
    const y = Math.floor(y0 + rnd() * (y1 - y0))
    let left = -1
    let right = -1
    for (let x = 0; x < 60; x++) {
      if (!s.get(x, y)) continue
      if (left < 0) left = x
      right = x
    }
    if (left < 0 || right - left < 3) continue
    const useLeft = side === 'l' || (side === 'both' && rnd() < 0.5)
    const x = useLeft ? left : right
    s.erase(x, y)
    s.erase(x, y + 1)
  }
}

function crack(
  s: Sprite,
  rnd: Rnd,
  x: number,
  y0: number,
  y1: number,
  color: string,
) {
  let cx = x
  for (let y = y0; y < y1; y++) {
    cx += (rnd() - 0.5) * 1.4
    s.set(cx, y, color)
  }
}

function leafAt(
  s: Sprite,
  x: number,
  y: number,
  deg: number,
  len: number,
  r: Ramp,
) {
  const a = deg * DEG
  const dx = Math.cos(a)
  const dy = Math.sin(a)
  const w = len * 0.32
  s.poly(
    [
      [x, y],
      [x + dx * len * 0.5 - dy * w, y + dy * len * 0.5 + dx * w],
      [x + dx * len, y + dy * len],
      [x + dx * len * 0.5 + dy * w, y + dy * len * 0.5 - dx * w],
    ],
    r,
  )
}

function flower(s: Sprite, x: number, y: number, r: number, petal: Ramp) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2
    s.circle(
      x + Math.cos(a) * r * 0.6,
      y + Math.sin(a) * r * 0.6,
      r * 0.5,
      petal,
    )
  }
  s.circle(x, y, Math.max(0.8, r * 0.3), P.gold)
}

function star(x: number, y: number, r: number, inner = 0.45): Point[] {
  const pts = []
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2
    const rr = i % 2 ? r * inner : r
    pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr])
  }
  return pts
}

function droplets(f: Sprite, list: number[][], r: Ramp) {
  for (const [x, y, size] of list) f.circle(x, y, size, r)
}

function cordWrap(s: Sprite, y0: number, y1: number, half = 2) {
  for (let y = y0; y < y1; y++)
    for (let x = -half; x <= half; x++)
      if ((x + y) % 3 === 0) s.set(C + x, y, P.cord[3])
}

function chainBand(s: Sprite, y: number, half = 5) {
  for (let x = -half; x <= half; x++) {
    s.set(C + x, y, x % 2 ? P.iron[1] : P.iron[4])
    s.set(C + x, y + 1, x % 2 ? P.iron[4] : P.iron[1])
  }
}

function seal(s: Sprite, x: number, y: number) {
  s.rect(x - 1.5, y, 3, 7, P.paper, 'flat')
  for (const dy of [2, 3, 4]) s.set(x, y + dy, '#c0182a')
}

// ---------- 검·단검 부품 ----------

function bladePts(kind: string, top: number, base: number, w: number): Point[] {
  const len = base - top
  switch (kind) {
    case 'great':
      return [
        [C, top],
        [C + w, top + w * 1.1],
        [C + w, base],
        [C - w, base],
        [C - w, top + w * 1.1],
      ]
    case 'tapered':
      return [
        [C, top],
        [C + w * 0.55, top + w * 2.2],
        [C + w, base],
        [C - w, base],
        [C - w * 0.55, top + w * 2.2],
      ]
    case 'broad':
      return [
        [C, top],
        [C + w, top + w * 1.6],
        [C + w * 1.2, base - len * 0.25],
        [C + w * 0.9, base],
        [C - w * 0.9, base],
        [C - w * 1.2, base - len * 0.25],
        [C - w, top + w * 1.6],
      ]
    case 'leaf':
      return [
        ...qpts(
          [C, top],
          [C + w * 1.9, top + len * 0.55],
          [C + w * 0.7, base],
          14,
        ),
        ...qpts(
          [C - w * 0.7, base],
          [C - w * 1.9, top + len * 0.55],
          [C, top],
          14,
        ),
      ]
    case 'curve': {
      const tx = C + w * 1.7
      return [
        ...qpts([tx, top], [C + w * 2.8, top + len * 0.55], [C + w, base], 14),
        ...qpts([C - w, base], [C - w * 0.1, top + len * 0.5], [tx, top], 14),
      ]
    }
    case 'wave':
    case 'jag': {
      const tip = w * 2
      const right = []
      for (let y = top + tip; y <= base; y++) {
        const k = (y - top - tip) / (base - top - tip)
        const off =
          kind === 'wave'
            ? Math.sin(k * Math.PI * 6) * 1.1
            : (Math.floor(y / 3) % 2) * 1.6
        right.push([C + w + off, y])
      }
      return [
        [C, top],
        ...right,
        ...right
          .slice()
          .reverse()
          .map(([x, y]) => [2 * C - x, y]),
      ]
    }
    case 'broken':
      return [
        [C - w, base],
        [C - w, top + 2],
        [C - w * 0.2, top],
        [C + w * 0.1, top + 3],
        [C + w * 0.6, top + 1],
        [C + w, top + 4],
        [C + w, base],
      ]
    case 'fork':
      return [
        [C - w, base],
        [C - w * 1.1, top + 12],
        [C - w * 0.7, top],
        [C - w * 0.15, top + 10],
        [C + w * 0.15, top + 10],
        [C + w * 0.7, top],
        [C + w * 1.1, top + 12],
        [C + w, base],
      ]
    case 'knife':
      return [
        [C - w, base],
        [C - w, top + 4],
        [C + w * 0.3, top],
        [C + w, top + 6],
        [C + w, base],
      ]
    case 'clip':
      return [
        [C - w, base],
        [C - w, top + len * 0.3],
        ...qpts(
          [C - w, top + len * 0.3],
          [C - w * 0.3, top + 3],
          [C + w * 0.2, top],
          6,
        ),
        [C + w, top + len * 0.35],
        [C + w, base],
      ]
    case 'drop':
      return [
        [C - w, base],
        ...qpts(
          [C - w, top + len * 0.3],
          [C - w * 0.8, top + 1],
          [C + w * 0.6, top],
          6,
        ),
        [C + w, top + len * 0.3],
        [C + w, base],
      ]
    case 'fang':
      return [
        ...qpts(
          [C - w, base],
          [C - w * 1.6, top + len * 0.4],
          [C + w * 0.8, top],
          14,
        ),
        ...qpts(
          [C + w * 0.8, top],
          [C + w * 1.3, top + len * 0.5],
          [C + w, base],
          14,
        ),
      ]
    case 'crescent':
      return [
        ...qpts(
          [C - w, base],
          [C - w * 3.4, top + len * 0.35],
          [C - w * 0.4, top],
          14,
        ),
        ...qpts(
          [C - w * 0.4, top],
          [C - w * 1.4, top + len * 0.45],
          [C + w, base],
          14,
        ),
      ]
    case 'ghost':
      return [
        ...qpts([C - w, base], [C - w * 1.8, top + len * 0.5], [C, top], 14),
        ...qpts([C, top], [C + w * 1.8, top + len * 0.5], [C + w, base], 14),
      ]
    case 'round':
      return [
        ...qpts([C - w, base], [C - w, top], [C + w * 0.3, top], 8),
        ...qpts([C + w * 0.3, top], [C + w, top + 2], [C + w, base], 8),
      ]
    default:
      return [
        [C, top],
        [C + w, top + w * 2],
        [C + w, base],
        [C - w, base],
        [C - w, top + w * 2],
      ]
  }
}

// o.fuller: 가운데 홈, o.runes: 홈에 4칸마다 빛나는 룬, o.core: 홈 전체가 빛난다
function blade(
  s: Sprite,
  kind: string,
  top: number,
  base: number,
  w: number,
  r: Ramp,
  o: BladeOptions = {},
) {
  s.poly(bladePts(kind, top, base, w), r, 'bevel')
  if (!o.fuller) return
  const y1 = Math.round(top + w * 2.4)
  for (let y = y1; y < base - 2; y++)
    s.set(C, y, o.core ?? (o.runes && (y - y1) % 4 === 0 ? o.runes : r[1]))
}

function guard(s: Sprite, type: string, y: number, L: number, r: Ramp) {
  switch (type) {
    case 'bar':
      s.rect(C - L, y, L * 2, 2, r, 'vcyl')
      break
    case 'cross':
      s.poly(
        [
          [C - L, y],
          [C + L, y],
          [C + L + 1.5, y + 1.2],
          [C + L, y + 2.5],
          [C - L, y + 2.5],
          [C - L - 1.5, y + 1.2],
        ],
        r,
        'vcyl',
      )
      break
    case 'curl':
      sym(
        s,
        [
          [C + 1, y],
          [C + L - 1, y],
          [C + L + 1, y - 2],
          [C + L + 1, y - 4],
          [C + L + 2.5, y - 4],
          [C + L + 2.5, y - 1],
          [C + L, y + 2.6],
          [C + 1, y + 2.6],
        ],
        r,
      )
      break
    case 'down':
      sym(
        s,
        [
          [C + 1, y],
          [C + L - 1, y + 0.5],
          [C + L + 1, y + 3],
          [C + L + 1, y + 6],
          [C + L - 1, y + 5],
          [C + L - 2, y + 2.6],
          [C + 1, y + 2.6],
        ],
        r,
      )
      break
    case 'wave':
      sym(
        s,
        [
          [C + 1, y],
          [C + L - 3, y - 0.5],
          [C + L, y + 1],
          [C + L + 1, y + 3.5],
          [C + L - 1, y + 5],
          [C + L - 3, y + 4.5],
          [C + L - 2, y + 2.8],
          [C + 1, y + 2.8],
        ],
        r,
      )
      break
    case 'leaf':
      s.rect(C - 5, y, 10, 2.5, r, 'vcyl')
      sym(
        s,
        [
          [C + 3, y + 1],
          [C + L * 0.55, y - 1],
          [C + L, y - L * 0.5],
          [C + L * 0.6, y - L * 0.2 + 1],
          [C + 4, y + 2.5],
        ],
        P.leaf,
      )
      break
    case 'thorn':
      sym(
        s,
        [
          [C + 1, y],
          [C + L - 2, y],
          [C + L + 1, y + 3],
          [C + L, y + 8],
          [C + L - 2.5, y + 4],
          [C + 1, y + 3],
        ],
        r,
      )
      break
    case 'swept':
      sym(
        s,
        [
          [C + 1, y],
          [C + L - 2, y - 1],
          [C + L, y - 3],
          [C + L + 1, y - 2],
          [C + L, y + 1],
          [C + L - 2, y + 2.6],
          [C + 1, y + 2.6],
        ],
        r,
      )
      s.circle(C + L + 0.5, y - 3, 1.3, r)
      s.circle(C - L - 0.5, y - 3, 1.3, r)
      break
    default:
      break
  }
}

function gemSeat(
  s: Sprite,
  y: number,
  size: number,
  trim: Ramp,
  color: string,
) {
  s.poly(
    [
      [C, y - size + 0.5],
      [C + size, y + 1.3],
      [C, y + size + 2],
      [C - size, y + 1.3],
    ],
    trim,
  )
  s.circle(C, y + 1.3, size * 0.55, ramp(color))
}

function grip(s: Sprite, y1: number, y2: number, r: Ramp, o: GripOptions = {}) {
  const h = o.half ?? 1.5
  s.rect(C - h, y1, h * 2, y2 - y1, r)
  for (let y = y1 + 1; y < y2; y += 2)
    s.set(C - h + 0.5 + ((y >> 1) % 3) * ((h * 2 - 1) / 2), y, r[1])
  if (o.rings) {
    s.rect(C - h - 0.5, y1, h * 2 + 1, 1, o.rings, 'vcyl')
    s.rect(C - h - 0.5, y2 - 1, h * 2 + 1, 1, o.rings, 'vcyl')
  }
}

function pommel(
  s: Sprite,
  kind: string,
  y: number,
  r: Ramp,
  color = '#9fb4cc',
) {
  if (kind === 'nub') s.circle(C, y + 1, 1.6, r)
  if (kind === 'ball') s.circle(C, y + 1.5, 2.2, r)
  if (kind === 'gem' || kind === 'spike') {
    s.poly(
      [
        [C, y],
        [C + 3, y + 2.5],
        [C, y + 5],
        [C - 3, y + 2.5],
      ],
      r,
    )
    s.circle(C, y + 2.5, 1.3, ramp(color))
  }
  if (kind === 'spike')
    s.poly(
      [
        [C - 1, y + 5],
        [C, y + 9],
        [C + 1, y + 5],
      ],
      r,
    )
}

function wings(s: Sprite, y: number, L: number, n: number, r: Ramp) {
  for (let i = n - 1; i >= 0; i--) {
    const a = (-12 - i * (60 / n)) * DEG
    const len = L * (1.3 - i * 0.06)
    for (const side of [-1, 1]) {
      const rx = C + side * 2
      const ry = y + 1
      const tx = rx + side * Math.cos(a) * len
      const ty = ry + Math.sin(a) * len
      const mx = (rx + tx) / 2
      const my = (ry + ty) / 2
      const nx = -Math.sin(a) * 1.8
      const ny = Math.cos(a) * 1.8
      s.poly(
        [
          [rx, ry - 1],
          [mx - side * nx, my - ny],
          [tx, ty],
          [mx + side * nx, my + ny],
          [rx, ry + 1],
        ],
        r,
      )
    }
  }
}

function sunRays(s: Sprite, y: number, L: number, n: number, r: Ramp) {
  for (let i = 0; i < n; i++) {
    const a = Math.PI + (Math.PI * (i + 0.5)) / n
    const len = i % 2 ? L * 0.65 : L
    s.poly(
      [
        [C + Math.cos(a - 0.12) * 3, y + 1 + Math.sin(a - 0.12) * 3],
        [C + Math.cos(a) * len, y + 1 + Math.sin(a) * len],
        [C + Math.cos(a + 0.12) * 3, y + 1 + Math.sin(a + 0.12) * 3],
      ],
      r,
    )
  }
}

// 칼날 양옆에 떠 있는 위로 뾰족한 조각
function shards(
  f: Sprite,
  top: number,
  base: number,
  w: number,
  r: Ramp,
  core: string,
) {
  const tip = w * 2
  const seg = (base - top - tip - 6) / 3
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const y0 = top + tip + 4 + i * seg
      const y1 = y0 + seg * 0.72
      const xin = C + side * (w + 2.5 + i * 0.8)
      const xout = C + side * (w + 6.5 + i * 1.2)
      const pts = [
        [xin + side * 0.5, y0],
        [xout, y0 + seg * 0.45],
        [xout - side, y1],
        [xin, y1 - 1],
      ]
      f.poly(side > 0 ? pts : pts.reverse(), r, 'bevel')
      f.line(xin + side * 0.5, y0 + 2, xin, y1 - 2, core)
    }
  }
}

// 검 한 자루. blade: [모양, 위, 아래, 반폭, 색], guard: [모양, 길이, 색], grip: [길이, 색, 옵션], pommel: [모양, 색, 보석색]
function sword(s: Sprite, o: SwordOptions) {
  const [kind, top, base, w, r] = o.blade
  if (o.back) o.back(base)
  blade(s, kind, top, base, w, r, o.bladeOpt)
  if (o.rust && o.rnd) rust(s, o.rnd, top, base, o.rust)
  if (o.chip && o.rnd) chip(s, o.rnd, top + 2, base - 2, o.chip)
  if (o.after) o.after(base)
  const [gtype, L, gr] = o.guard
  guard(s, gtype, base, L, gr)
  if (o.gem) gemSeat(s, base, o.gemSize ?? 3, gr, o.gem)
  const [glen, grr, gopt] = o.grip
  grip(s, base + 3, base + 3 + glen, grr, gopt)
  const [pk, pr, pc] = o.pommel
  pommel(s, pk, base + 3 + glen, pr, pc)
}

// ---------- 도끼 부품 ----------

function haft(
  s: Sprite,
  top: number,
  bottom: number,
  r: Ramp,
  o: HaftOptions = {},
) {
  s.rect(C - 1.5, top, 3, bottom - top, r)
  if (o.wrap) {
    s.rect(C - 1.8, bottom - 20, 3.6, 10, o.wrap)
    for (let y = bottom - 19; y < bottom - 10; y += 2)
      s.set(C - 1, y, o.wrap[1])
  }
  if (o.rings)
    for (const y of [bottom - 22, bottom - 9])
      s.rect(C - 2.2, y, 4.4, 1.5, o.rings, 'vcyl')
  if (o.cap)
    s.poly(
      [
        [C - 2.5, bottom - 2],
        [C + 2.5, bottom - 2],
        [C + 1.5, bottom + 1],
        [C - 1.5, bottom + 1],
      ],
      o.cap,
    )
  if (o.capGem) s.circle(C, bottom - 0.5, 1.4, ramp(o.capGem))
}

// 위아래로 뿔이 솟은 초승달 도끼날. side 1이면 오른쪽, -1이면 왼쪽
function moon(
  side: number,
  { nt, nb, ht, hb, reach, bulge }: MoonConfig,
  gap = 0,
) {
  const x = (d: number) => C + side * (d + gap)
  const mid = (ht + hb) / 2
  const pts = [
    [x(2.5), nt],
    [x(6), nt - 1.5],
    ...qpts([x(6), nt - 1.5], [x(10), ht + 5], [x(reach), ht], 8),
    ...qpts([x(reach), ht], [x(reach + bulge), mid], [x(reach), hb], 14),
    ...qpts([x(reach), hb], [x(10), hb - 5], [x(6), nb + 1.5], 8),
    [x(2.5), nb],
  ]
  const edge = qpts(
    [x(reach - 0.8), ht + 1],
    [x(reach + bulge - 1.2), mid],
    [x(reach - 0.8), hb - 1],
    30,
  )
  return { pts: side > 0 ? pts : pts.reverse(), edge }
}

function moonBlade(
  s: Sprite,
  side: number,
  cfg: MoonConfig,
  r: Ramp,
  o: MoonBladeOptions = {},
) {
  const m = moon(side, cfg, o.gap ?? 0)
  s.poly(m.pts, r)
  for (const [x, y] of m.edge) {
    s.set(x - side * 0.6, y, o.edge ?? r[4])
    if (o.band)
      for (let k = 1; k <= 2; k++) s.set(x - side * (0.6 + k), y, o.band[k + 1])
  }
  return m
}

function socket(s: Sprite, y0: number, y1: number, r: Ramp) {
  s.rect(C - 2.5, y0, 5, y1 - y0, r)
}

// ---------- 지팡이 부품 ----------

function shaft(s: Sprite, top: number, r: Ramp, o: ShaftOptions = {}) {
  s.rect(C - 1.5, top, 3, 88 - top, r)
  const trim = o.trim ?? P.gold
  s.poly(
    [
      [C - 2, 86],
      [C + 2, 86],
      [C + 1, 89],
      [C - 1, 89],
    ],
    trim,
  )
  for (const y of o.bands ?? [])
    if (y > top) s.rect(C - 2, y, 4, 1.5, trim, 'vcyl')
}

// ---------- 활 부품 ----------

function bowFrame(s: Sprite, d: BowShape, limb: Ramp, o: BowFrameOptions = {}) {
  const mid = (d.top + d.bottom) / 2
  const bend = o.bend ?? 7
  const upper = qpts(
    [d.tipX, d.top],
    [d.belly - bend, d.top + (mid - d.top) * 0.35],
    [d.belly, mid],
    16,
  )
  const lower = qpts(
    [d.belly, mid],
    [d.belly - bend, d.bottom - (d.bottom - mid) * 0.35],
    [d.tipX, d.bottom],
    16,
  )
  const thick = o.thick ?? 1.2
  if (o.slack)
    s.tube(
      qpts([d.tipX, d.top + 1], [d.tipX + 4, mid], [d.tipX, d.bottom - 1], 20),
      0.5,
      ramp(o.string ?? '#d8d0bc'),
    )
  else s.line(d.tipX, d.top + 1, d.tipX, d.bottom - 1, o.string ?? '#e9e2cf')
  s.tube(upper, (k) => 0.7 + k * thick, limb)
  s.tube(lower, (k) => 0.7 + (1 - k) * thick, limb)
  return { mid, upper, lower }
}

function bowGrip(s: Sprite, d: BowShape, mid: number, r: Ramp) {
  s.rect(d.belly - 1.8, mid - 4.5, 4, 9, r)
}

function arrow(s: Sprite, d: BowShape, mid: number, o: ArrowOptions = {}) {
  const y = Math.round(mid)
  s.line(d.nock + 3, y, d.tipX + 1, y, o.shaft ?? P.paleWood[3])
  if (o.crude) {
    s.poly(
      [
        [d.nock, y + 0.5],
        [d.nock + 3, y - 1],
        [d.nock + 3, y + 2],
      ],
      P.wood,
      'flat',
    )
    return
  }
  s.poly(
    [
      [d.nock, y + 0.5],
      [d.nock + 5, y - 2],
      [d.nock + 4, y + 0.5],
      [d.nock + 5, y + 3],
    ],
    o.head ?? P.iron,
    'flat',
  )
  s.poly(
    [
      [d.tipX - 2, y + 0.5],
      [d.tipX - 6, y - 2],
      [d.tipX - 4, y + 0.5],
      [d.tipX - 6, y + 3],
    ],
    o.fletch ?? P.white,
    'flat',
  )
}

function magicArrow(f: Sprite, d: BowShape, mid: number, el: AuraColor) {
  const y = Math.round(mid)
  const r = ramp(el.glow)
  f.line(d.nock + 2, y, d.tipX + 2, y, el.core)
  f.poly(
    [
      [d.nock, y + 0.5],
      [d.nock + 6, y - 2.5],
      [d.nock + 4.5, y + 0.5],
      [d.nock + 6, y + 3.5],
    ],
    r,
    'flat',
  )
  f.poly(
    [
      [d.tipX - 1, y + 0.5],
      [d.tipX - 5, y - 2.5],
      [d.tipX - 3, y + 0.5],
      [d.tipX - 5, y + 3.5],
    ],
    r,
    'flat',
  )
}

const BOW: BowShape[] = [
  { top: 24, bottom: 66, belly: 26, tipX: 39, nock: 10 },
  { top: 14, bottom: 76, belly: 22, tipX: 41, nock: 7 },
  { top: 8, bottom: 82, belly: 19, tipX: 42, nock: 5 },
  { top: 4, bottom: 86, belly: 17, tipX: 43, nock: 4 },
]

// 석궁: 개머리가 세로로 서 있고 활대가 가로로 달린다
function crossbow(s: Sprite, o: CrossbowOptions) {
  const { top, bottom, py, span } = o
  s.poly(
    [
      [C - 2, top],
      [C + 2, top],
      [C + 2.5, bottom - 12],
      [C + 4, bottom],
      [C - 4, bottom],
      [C - 2.5, bottom - 12],
    ],
    o.wood,
  )
  s.line(C - span + 1, py + 4, C, py + 11, '#e9e2cf')
  s.line(C + span - 1, py + 4, C, py + 11, '#e9e2cf')
  s.tube(
    qpts([C, py], [C - span * 0.6, py - 2], [C - span, py + 4], 10),
    (k) => 1.7 - k * 0.9,
    o.prod,
  )
  s.tube(
    qpts([C, py], [C + span * 0.6, py - 2], [C + span, py + 4], 10),
    (k) => 1.7 - k * 0.9,
    o.prod,
  )
  s.line(C, py + 11, C, py - 10, P.paleWood[3])
  s.poly(
    [
      [C - 1.5, py - 9],
      [C, py - 14],
      [C + 1.5, py - 9],
    ],
    o.bolt ?? P.iron,
    'flat',
  )
  s.rect(C + 2, bottom - 18, 2, 4, P.iron, 'flat')
}

// ---------- 무기별 그림 ----------

export const DRAW: Record<string, DrawForm[]> = {
  // ===== 검 =====
  GREATSWORD: [
    ({ s, rnd }) =>
      sword(s, {
        rnd,
        blade: ['broken', 36, 62, 4.5, P.rustIron],
        rust: 0.3,
        chip: 5,
        guard: ['bar', 7, P.iron],
        grip: [14, P.cord],
        pommel: ['nub', P.iron],
      }),
    ({ s, rnd }) =>
      sword(s, {
        rnd,
        blade: ['great', 18, 61, 4.5, P.iron],
        bladeOpt: { fuller: true },
        chip: 3,
        guard: ['cross', 9, P.iron],
        grip: [15, P.leather],
        pommel: ['ball', P.iron],
      }),
    ({ s }) =>
      sword(s, {
        blade: ['great', 10, 60, 5, P.steel],
        bladeOpt: { fuller: true },
        after: (b) =>
          sym(
            s,
            [
              [C + 5, b - 10],
              [C + 8, b - 8.5],
              [C + 5, b - 7],
            ],
            P.steel,
          ),
        guard: ['down', 10, P.steel],
        grip: [16, P.leather, { rings: P.iron }],
        pommel: ['ball', P.steel],
      }),
    ({ s }) =>
      sword(s, {
        blade: ['great', 3, 59, 5.5, P.silver],
        bladeOpt: { fuller: true },
        after: (b) =>
          sym(
            s,
            [
              [C + 5.5, b - 12],
              [C + 10, b - 10],
              [C + 9, b - 8.5],
              [C + 5.5, b - 8],
            ],
            P.steel,
          ),
        guard: ['down', 14, P.steel],
        gem: '#9fb4cc',
        grip: [18, P.leather, { rings: P.steel, half: 1.8 }],
        pommel: ['gem', P.steel, '#9fb4cc'],
      }),
  ],
  WANDERER: [
    ({ s, rnd }) =>
      sword(s, {
        rnd,
        blade: ['straight', 22, 62, 2.4, P.rustIron],
        rust: 0.35,
        chip: 4,
        guard: ['bar', 5, P.iron],
        grip: [11, P.cord],
        pommel: ['nub', P.iron],
      }),
    ({ s }) =>
      sword(s, {
        blade: ['straight', 14, 61, 2.6, P.steel],
        bladeOpt: { fuller: true },
        guard: ['curl', 8, P.bronze],
        grip: [12, P.blueLeather],
        pommel: ['ball', P.bronze],
      }),
    ({ s }) =>
      sword(s, {
        blade: ['tapered', 8, 60, 3, P.steel],
        bladeOpt: { fuller: true },
        guard: ['curl', 10, P.gold],
        grip: [13, P.blueLeather, { rings: P.gold }],
        pommel: ['ball', P.gold],
      }),
    ({ s }) =>
      sword(s, {
        blade: ['tapered', 4, 59, 3.2, P.silver],
        bladeOpt: { fuller: true },
        guard: ['curl', 12, P.gold],
        gem: '#2f6fe0',
        grip: [14, P.blueLeather, { rings: P.gold }],
        pommel: ['gem', P.gold, '#2f6fe0'],
      }),
  ],
  AZURE: [
    ({ s }) => {
      sword(s, {
        blade: ['leaf', 38, 62, 2.6, P.steel],
        guard: ['bar', 5, P.bronze],
        grip: [10, P.blueLeather],
        pommel: ['ball', P.bronze],
      })
      for (const y of [44, 48, 52, 56])
        s.set(C - 1 + (y % 8 ? 0 : 2), y, P.azure[3])
    },
    ({ s }) =>
      sword(s, {
        blade: ['wave', 16, 61, 3, P.azure],
        bladeOpt: { fuller: true },
        guard: ['wave', 9, P.silver],
        grip: [12, P.blueLeather],
        pommel: ['ball', P.silver],
      }),
    ({ s, el }) =>
      sword(s, {
        blade: ['wave', 8, 60, 3.5, P.azure],
        bladeOpt: { fuller: true, runes: el.core },
        after: (b) => {
          for (let y = 26; y < b - 2; y++)
            s.set(C + Math.sin(y / 2.6) * 6, y, P.water[3])
        },
        guard: ['wave', 12, P.silver],
        gem: '#2f8cff',
        grip: [13, P.blueLeather, { rings: P.silver }],
        pommel: ['gem', P.silver, '#2f8cff'],
      }),
    ({ s, f, el }) => {
      sword(s, {
        blade: ['leaf', 2, 59, 4.5, P.water],
        bladeOpt: { fuller: true, core: el.core },
        back: (b) =>
          sym(
            s,
            [
              [C + 3, b],
              [C + 8, b - 10],
              [C + 9, b - 15],
              [C + 7, b - 9],
              [C + 4, b - 2],
            ],
            P.silver,
          ),
        guard: ['wave', 15, P.silver],
        gem: '#2f8cff',
        gemSize: 4,
        grip: [14, P.blueLeather, { rings: P.silver }],
        pommel: ['spike', P.silver, '#2f8cff'],
      })
      const stream = []
      for (let y = 6; y < 54; y += 2) stream.push([C + Math.sin(y / 5) * 11, y])
      f.tube(stream, 0.9, P.water)
      droplets(
        f,
        [
          [11, 14, 1.6],
          [49, 22, 2],
          [9, 40, 1.3],
          [51, 48, 1.6],
          [16, 5, 1.2],
          [44, 8, 1.4],
        ],
        P.water,
      )
    },
  ],
  VERDANT: [
    ({ s }) => {
      s.tube(qpts([C + 1, 86], [C - 2, 64], [C, 40], 12), 1.3, P.wood)
      blade(s, 'leaf', 20, 42, 3, P.iron)
      cordWrap(s, 40, 47)
    },
    ({ s }) =>
      sword(s, {
        blade: ['curve', 14, 61, 3, P.verdant],
        guard: ['leaf', 8, P.bronze],
        grip: [12, P.greenLeather],
        pommel: ['ball', P.bronze],
      }),
    ({ s }) =>
      sword(s, {
        blade: ['leaf', 6, 60, 5, P.leaf],
        after: (b) => {
          for (let y = 12; y < b - 2; y++) s.set(C, y, P.leaf[4])
          for (let y = 14; y < b - 6; y += 5) {
            s.line(C, y + 3, C - 4, y, P.leaf[4])
            s.line(C, y + 3, C + 4, y, P.leaf[1])
          }
        },
        guard: ['leaf', 12, P.bronze],
        gem: '#1ed47e',
        grip: [13, P.greenLeather, { rings: P.bronze }],
        pommel: ['gem', P.bronze, '#1ed47e'],
      }),
    ({ s, f }) => {
      sword(s, {
        blade: ['curve', 2, 59, 5, P.verdant],
        after: (b) => {
          for (let y = 12; y < b; y++)
            s.set(C + 2 + Math.sin(y / 2.5) * 4, y, P.leaf[2])
          flower(s, C + 7, 22, 2.4, P.white)
          flower(s, C - 2, 40, 2, P.pink)
        },
        guard: ['leaf', 17, P.bronze],
        gem: '#1ed47e',
        gemSize: 4,
        grip: [14, P.greenLeather, { rings: P.gold }],
        pommel: ['spike', P.gold, '#1ed47e'],
      })
      for (const [x, y, a] of [
        [10, 12, -40],
        [48, 8, 200],
        [8, 34, -20],
        [52, 30, 210],
        [14, 52, -60],
      ])
        leafAt(f, x, y, a, 6, P.leaf)
    },
  ],
  DAWN: [
    ({ s, rnd }) =>
      sword(s, {
        rnd,
        blade: ['broad', 32, 62, 3.5, P.bronze],
        rust: 0.12,
        guard: ['bar', 6, P.bronze],
        grip: [10, P.redLeather],
        pommel: ['ball', P.bronze],
      }),
    ({ s }) =>
      sword(s, {
        blade: ['straight', 14, 61, 3, P.dawn],
        bladeOpt: { fuller: true },
        guard: ['cross', 10, P.gold],
        gem: '#ffb31a',
        grip: [12, P.redLeather],
        pommel: ['gem', P.gold, '#ffb31a'],
      }),
    ({ s, el }) =>
      sword(s, {
        blade: ['broad', 6, 60, 4.5, P.dawn],
        bladeOpt: { fuller: true, runes: el.core },
        back: (b) => sunRays(s, b, 14, 9, P.gold),
        guard: ['cross', 11, P.gold],
        gem: '#ffb31a',
        grip: [13, P.redLeather, { rings: P.gold }],
        pommel: ['spike', P.gold, '#ffb31a'],
      }),
    ({ s, f }) => {
      sword(s, {
        blade: ['broad', 1, 59, 5, P.lightCore],
        bladeOpt: { fuller: true, core: '#ffffff' },
        back: (b) => {
          sunRays(s, b, 22, 13, P.gold)
          wings(s, b, 18, 6, P.lightCore)
        },
        guard: ['cross', 13, P.gold],
        gem: '#fff2b0',
        gemSize: 4,
        grip: [14, P.redLeather, { rings: P.gold }],
        pommel: ['spike', P.gold, '#ffb31a'],
      })
      for (const [x, y] of [
        [12, 8],
        [48, 8],
        [8, 22],
        [52, 22],
        [14, 34],
        [46, 34],
      ])
        diamond(f, x, y, 1.8, 4, P.lightCore)
    },
  ],
  ABYSS: [
    ({ s, rnd }) => {
      sword(s, {
        rnd,
        blade: ['straight', 22, 62, 2.8, P.eclipse],
        chip: 5,
        guard: ['bar', 5, P.eclipse],
        grip: [11, P.leather],
        pommel: ['nub', P.eclipse],
      })
      crack(s, rnd, C, 27, 58, '#5a2a8a')
    },
    ({ s }) =>
      sword(s, {
        blade: ['jag', 14, 61, 3, P.abyss],
        guard: ['thorn', 8, P.eclipse],
        grip: [12, P.purpleLeather],
        pommel: ['ball', P.eclipse],
      }),
    ({ s, el }) => {
      sword(s, {
        blade: ['jag', 6, 60, 4, P.abyss],
        bladeOpt: { fuller: true, runes: el.core },
        guard: ['thorn', 12, P.eclipse],
        grip: [13, P.purpleLeather, { rings: P.eclipse }],
        pommel: ['spike', P.eclipse, '#b04dff'],
      })
      abyssEye(s, 60, 3.5)
    },
    ({ s, f, rnd }) => {
      abyssGreatsword(s, rnd, 6, 15)
      for (const [x, y] of [
        [10, 10],
        [50, 14],
        [8, 30],
        [52, 34],
        [12, 48],
        [48, 50],
      ])
        diamond(f, x, y, 1.6, 3.5, P.abyss)
    },
  ],
  HERO: [
    ({ s }) => {
      // 칼집에 든 채 쇠사슬과 부적으로 봉인된 검
      s.poly(
        [
          [C - 3.5, 62],
          [C - 3.5, 16],
          [C - 2, 12],
          [C + 2, 12],
          [C + 3.5, 16],
          [C + 3.5, 62],
        ],
        P.blueLeather,
      )
      s.poly(
        [
          [C - 3.5, 16],
          [C - 2, 12],
          [C + 2, 12],
          [C + 3.5, 16],
          [C + 3.5, 19],
          [C - 3.5, 19],
        ],
        P.iron,
      )
      s.rect(C - 3.5, 57, 7, 4, P.iron, 'vcyl')
      for (const y of [24, 36, 48]) chainBand(s, y, 5)
      seal(s, C, 28)
      guard(s, 'cross', 62, 8, P.iron)
      grip(s, 65, 77, P.paper)
      pommel(s, 'ball', 77, P.iron)
    },
    ({ s, rnd, el }) => {
      sword(s, {
        blade: ['straight', 12, 61, 3, P.sky],
        bladeOpt: { fuller: true },
        guard: ['cross', 9, P.silver],
        grip: [12, P.blueLeather],
        pommel: ['ball', P.silver],
      })
      for (const y of [22, 42]) {
        s.rect(C - 4, y, 8, 3, P.paper, 'vcyl')
        s.set(C + 1, y + 1, '#c0182a')
      }
      crack(s, rnd, C - 1, 28, 40, el.core)
      crack(s, rnd, C + 1, 46, 58, el.core)
    },
    ({ s, el }) =>
      sword(s, {
        blade: ['tapered', 6, 60, 3.5, P.sky],
        bladeOpt: { fuller: true, runes: el.core },
        back: (b) => wings(s, b, 12, 4, P.white),
        guard: ['cross', 10, P.gold],
        gem: '#1fa3ff',
        grip: [13, P.blueLeather, { rings: P.gold }],
        pommel: ['gem', P.gold, '#1fa3ff'],
      }),
    ({ s, f, el }) => {
      sword(s, {
        blade: ['straight', 2, 59, 4, P.sky],
        bladeOpt: { fuller: true, core: el.core },
        back: (b) => wings(s, b, 19, 6, P.white),
        guard: ['cross', 12, P.gold],
        gem: '#1fa3ff',
        gemSize: 4,
        grip: [14, P.blueLeather, { rings: P.gold }],
        pommel: ['spike', P.gold, '#1fa3ff'],
      })
      shards(f, 2, 59, 4, P.sky, el.core)
    },
  ],
  LEEK: [
    ({ s }) => {
      // 시든 대파: 잎이 축 늘어지고 끝이 누렇다
      s.rect(C - 1.5, 54, 3, 24, P.leekWhite)
      for (const [cx, cy, ex, ey] of [
        [C - 2, 38, C - 9, 44],
        [C + 3, 36, C + 10, 46],
        [C, 34, C + 4, 30],
      ]) {
        const pts = qpts([C, 55], [cx, cy], [ex, ey], 12)
        s.tube(pts, (k) => 1.4 - k * 0.6, P.wilt)
        s.set(ex, ey, '#6b4a1a')
        s.set(ex, ey + 1, '#6b4a1a')
      }
      for (let i = 0; i < 4; i++)
        s.line(C - 2 + i * 1.3, 78, C - 3 + i * 2, 82, P.cord[2])
    },
    ({ s }) => {
      s.poly(
        [
          [C - 2.5, 58],
          [C - 3.5, 30],
          [C - 5, 18],
          [C - 1, 28],
          [C, 58],
        ],
        P.leekGreen,
      )
      s.poly(
        [
          [C, 58],
          [C + 1, 24],
          [C + 4, 14],
          [C + 3.5, 30],
          [C + 2.5, 58],
        ],
        P.leekGreen,
      )
      s.poly(
        [
          [C - 1.2, 58],
          [C, 20],
          [C + 1.2, 58],
        ],
        P.leekGreen,
      )
      s.rect(C - 2.5, 58, 5, 22, P.leekWhite)
      for (let i = 0; i < 5; i++)
        s.line(C - 2 + i, 80, C - 4 + i * 2, 85, P.cord[3])
    },
    ({ s }) => {
      blade(s, 'straight', 12, 54, 3, P.leekGreen)
      for (const x of [C - 1, C + 1]) s.line(x, 20, x, 52, P.leekGreen[4])
      leafAt(s, C - 3, 24, 230, 7, P.leekGreen)
      leafAt(s, C + 3, 30, -50, 7, P.leekGreen)
      guard(s, 'cross', 54, 8, P.gold)
      s.rect(C - 2.5, 57, 5, 17, P.leekWhite)
      for (const y of [60, 65, 70])
        s.rect(C - 2.5, y, 5, 1.5, P.redLeather, 'flat')
      for (let i = 0; i < 5; i++)
        s.line(C - 2 + i, 74, C - 4 + i * 2, 80, P.cord[3])
    },
    ({ s, f }) => {
      for (const [x, y, a] of [
        [C - 4, 50, 200],
        [C + 4, 50, -20],
        [C - 4, 44, 215],
        [C + 4, 44, -35],
      ])
        leafAt(s, x, y, a, 13, P.leekGreen)
      blade(s, 'broad', 2, 52, 5, P.leekGreen, {
        fuller: true,
        core: '#eaffc0',
      })
      guard(s, 'curl', 52, 13, P.gold)
      gemSeat(s, 52, 4, P.gold, '#3fd64b')
      s.rect(C - 2.5, 55, 5, 20, P.leekWhite)
      for (const y of [56, 64, 73]) s.rect(C - 3, y, 6, 1.5, P.gold, 'vcyl')
      for (let i = 0; i < 5; i++)
        s.line(C - 2 + i, 75, C - 5 + i * 2.5, 84, P.gold[3])
      for (const [x, y, a] of [
        [10, 10, -60],
        [48, 6, 240],
        [8, 30, -30],
        [52, 28, 210],
      ])
        leafAt(f, x, y, a, 7, P.leekGreen)
    },
  ],

  // ===== 도끼 =====
  WOODCUTTER: [
    ({ s, rnd }) => {
      s.tube(qpts([C + 1, 86], [C - 1.5, 62], [C, 40], 12), 1.4, P.wood)
      s.rect(C - 3.5, 40, 3, 8, P.rustIron)
      s.poly(
        [
          [C + 1.5, 40],
          [C + 7, 38],
          [C + 9.5, 45],
          [C + 7, 52],
          [C + 1.5, 49],
        ],
        P.rustIron,
      )
      rust(s, rnd, 37, 53, 0.3)
      chip(s, rnd, 40, 51, 3, 'r')
    },
    ({ s }) => {
      haft(s, 32, 86, P.wood)
      s.rect(C - 5, 34, 2.5, 8, P.steel)
      s.poly(
        [
          [C + 2.5, 33],
          [C + 8, 31],
          [C + 11, 38],
          [C + 8, 46],
          [C + 2.5, 43],
        ],
        P.steel,
      )
      socket(s, 32, 45, P.iron)
      s.line(C + 10.2, 35, C + 10.2, 42, P.steel[4])
    },
    ({ s }) => {
      haft(s, 22, 86, P.wood, { wrap: P.leather })
      s.poly(
        [
          [C - 2.5, 24],
          [C - 7, 26],
          [C - 8, 30],
          [C - 2.5, 29],
        ],
        P.steel,
      )
      s.poly(
        [
          [C + 2.5, 24],
          [C + 9, 22],
          [C + 15, 26],
          [C + 16.5, 34],
          [C + 13, 43],
          [C + 9, 40],
          [C + 6, 33],
          [C + 2.5, 32],
        ],
        P.steel,
      )
      socket(s, 21, 35, P.iron)
      s.line(C + 15.8, 28, C + 15.5, 38, P.steel[4])
    },
    ({ s }) => {
      haft(s, 10, 88, P.wood, { wrap: P.leather, rings: P.iron, cap: P.iron })
      s.rect(C - 7, 13, 4.5, 9, P.steel)
      s.poly(
        [
          [C + 2.5, 13],
          [C + 8, 11],
          [C + 14, 6],
          [C + 17.5, 12],
          [C + 18, 24],
          [C + 14.5, 32],
          [C + 8, 27],
          [C + 2.5, 25],
        ],
        P.silver,
      )
      socket(s, 10, 28, P.steel)
      s.line(C + 17, 10, C + 17.2, 28, P.silver[4])
    },
  ],
  DWARF: [
    ({ s, rnd }) => {
      haft(s, 34, 86, P.darkwood)
      sym(
        s,
        [
          [C + 2.5, 36],
          [C + 8, 33],
          [C + 10.5, 41],
          [C + 8, 49],
          [C + 2.5, 46],
        ],
        P.rustIron,
      )
      socket(s, 34, 48, P.rustIron)
      rust(s, rnd, 32, 50, 0.3)
      chip(s, rnd, 35, 48, 4)
    },
    ({ s }) => {
      haft(s, 24, 86, P.darkwood, { wrap: P.leather })
      sym(
        s,
        [
          [C + 2.5, 26],
          [C + 9, 22],
          [C + 13.5, 32],
          [C + 9, 42],
          [C + 2.5, 38],
        ],
        P.steel,
      )
      socket(s, 24, 40, P.bronze)
      for (const y of [28, 36]) s.set(C, y, P.gold[4])
    },
    ({ s }) => {
      haft(s, 16, 87, P.darkwood, {
        wrap: P.leather,
        rings: P.gold,
        cap: P.gold,
      })
      s.poly(
        [
          [C - 1.5, 17],
          [C, 7],
          [C + 1.5, 17],
        ],
        P.steel,
        'bevel',
      )
      const cfg = { nt: 24, nb: 38, ht: 13, hb: 49, reach: 12, bulge: 5 }
      for (const side of [1, -1]) moonBlade(s, side, cfg, P.darkSteel)
      socket(s, 20, 42, P.gold)
      for (const y of [25, 31, 37]) s.set(C, y, P.gold[4])
    },
    ({ s }) => {
      haft(s, 10, 88, P.darkwood, {
        wrap: P.leather,
        rings: P.gold,
        cap: P.gold,
      })
      s.poly(
        [
          [C - 2, 12],
          [C, 1],
          [C + 2, 12],
        ],
        P.steel,
        'bevel',
      )
      const cfg = { nt: 20, nb: 40, ht: 6, hb: 54, reach: 16, bulge: 6 }
      for (const side of [1, -1])
        moonBlade(s, side, cfg, P.darkSteel, { band: P.gold })
      socket(s, 15, 46, P.gold)
      for (const y of [20, 27, 34, 41]) {
        s.set(C - 1, y, P.gold[4])
        s.set(C + 1, y, P.gold[4])
      }
    },
  ],
  FROST: [
    ({ s, rnd }) => {
      s.rect(C - 1, 14, 2, 74, P.wood)
      s.poly(
        [
          [C - 1.5, 15],
          [C, 5],
          [C + 1.5, 15],
        ],
        P.iron,
        'bevel',
      )
      for (let i = 0; i < 14; i++)
        s.set(
          C - 1 + Math.floor(rnd() * 3),
          6 + Math.floor(rnd() * 26),
          '#e8f8ff',
        )
    },
    ({ s }) => {
      s.rect(C - 1.2, 12, 2.5, 76, P.darkwood)
      s.poly(
        [
          [C - 1.5, 14],
          [C, 2],
          [C + 1.5, 14],
        ],
        P.ice,
        'bevel',
      )
      s.poly(
        [
          [C + 1.5, 16],
          [C + 6, 14],
          [C + 10, 18],
          [C + 11, 26],
          [C + 9, 32],
          [C + 5, 30],
          [C + 1.5, 28],
        ],
        P.ice,
      )
      s.poly(
        [
          [C - 1.5, 18],
          [C - 6, 16],
          [C - 7, 13],
          [C - 5, 20],
          [C - 1.5, 24],
        ],
        P.ice,
      )
      s.rect(C - 2, 14, 4, 16, P.silver)
    },
    ({ s }) => {
      haft(s, 14, 88, P.darkwood, {
        wrap: P.blueLeather,
        rings: P.silver,
        cap: P.silver,
      })
      s.poly(
        [
          [C - 2, 14],
          [C, 0.5],
          [C + 2, 14],
        ],
        P.ice,
        'bevel',
      )
      const m = moonBlade(
        s,
        1,
        { nt: 16, nb: 32, ht: 9, hb: 41, reach: 12, bulge: 5 },
        P.ice,
      )
      for (let i = 6; i < m.edge.length; i += 7) {
        const [x, y] = m.edge[i]
        s.poly(
          [
            [x - 1, y],
            [x + 0.5, y + 5],
            [x + 1.5, y],
          ],
          P.ice,
          'flat',
        )
      }
      s.poly(
        [
          [C - 2, 18],
          [C - 8, 15],
          [C - 9, 11],
          [C - 6, 20],
          [C - 2, 25],
        ],
        P.ice,
      )
      socket(s, 13, 34, P.silver)
    },
    ({ s, f }) => {
      haft(s, 22, 88, P.darkwood, {
        wrap: P.blueLeather,
        rings: P.silver,
        cap: P.silver,
        capGem: '#6fe3ff',
      })
      diamond(s, C, 11, 2.8, 11, P.ice, 'bevel')
      socket(s, 20, 38, P.silver)
      s.circle(C, 29, 2, ramp('#6fe3ff'))
      for (const [x, y, rx, ry] of [
        [C + 9, 26, 3, 9],
        [C + 15, 20, 2.5, 7],
        [C + 13, 35, 2.5, 6],
        [C - 8, 24, 2.2, 6],
        [C - 12, 31, 1.8, 4.5],
      ])
        diamond(f, x, y, rx, ry, P.ice, 'bevel')
      for (const [x, y] of [
        [8, 8],
        [52, 10],
        [10, 52],
        [50, 50],
      ])
        diamond(f, x, y, 1.4, 3, P.ice)
    },
  ],
  EARTH: [
    ({ s }) => {
      s.tube(qpts([C, 86], [C + 2, 60], [C, 34], 12), 1.4, P.wood)
      s.poly(
        [
          [C - 3, 30],
          [C + 3, 26],
          [C + 10, 29],
          [C + 11, 37],
          [C + 5, 42],
          [C - 2, 40],
          [C - 4, 35],
        ],
        P.stone,
      )
      cordWrap(s, 32, 41, 2)
    },
    ({ s }) => {
      haft(s, 24, 86, P.wood)
      s.poly(
        [
          [C - 3, 24],
          [C + 3, 22],
          [C + 12, 26],
          [C + 14, 34],
          [C + 12, 40],
          [C + 3, 38],
          [C - 3, 36],
        ],
        P.stone,
      )
      for (const y of [27, 33]) s.rect(C - 2.5, y, 5, 1.5, P.cord, 'flat')
    },
    ({ s }) => {
      haft(s, 18, 87, P.wood, {
        wrap: P.leather,
        rings: P.bronze,
        cap: P.bronze,
      })
      s.poly(
        [
          [C - 2.5, 20],
          [C - 9, 20],
          [C - 9, 34],
          [C - 2.5, 34],
        ],
        P.stone,
      )
      s.poly(
        [
          [C + 2.5, 18],
          [C + 12, 14],
          [C + 17, 22],
          [C + 17, 36],
          [C + 12, 42],
          [C + 2.5, 38],
        ],
        P.stone,
      )
      socket(s, 17, 40, P.bronze)
      s.circle(C + 10, 28, 2.6, ramp('#ff9d14'))
    },
    ({ s, f, el }) => {
      haft(s, 12, 88, P.wood, {
        wrap: P.leather,
        rings: P.gold,
        cap: P.gold,
        capGem: '#ff9d14',
      })
      s.poly(
        [
          [C - 2.5, 14],
          [C - 11, 12],
          [C - 12, 32],
          [C - 2.5, 32],
        ],
        P.stone,
      )
      s.poly(
        [
          [C + 2, 12],
          [C + 6, 4],
          [C + 9, 8],
          [C + 13, 1],
          [C + 17, 9],
          [C + 20, 7],
          [C + 21, 32],
          [C + 15, 40],
          [C + 2, 36],
        ],
        P.stone,
      )
      s.line(C + 6, 12, C + 11, 22, el.glow)
      s.line(C + 11, 22, C + 16, 32, el.glow)
      s.line(C - 9, 16, C - 5, 28, el.glow)
      socket(s, 11, 38, P.gold)
      s.circle(C + 12, 24, 3.2, ramp('#ff9d14'))
      for (const [x, y, r] of [
        [8, 46, 2.5],
        [52, 50, 2],
        [50, 14, 1.6],
        [10, 8, 1.8],
        [46, 62, 1.4],
      ])
        f.circle(x, y, r, P.stone)
    },
  ],
  MAGMA: [
    ({ s }) => {
      s.tube(qpts([C, 86], [C - 2, 62], [C, 36], 12), 1.3, P.obsidian)
      s.poly(
        [
          [C - 4, 30],
          [C + 3, 26],
          [C + 9, 30],
          [C + 10, 38],
          [C + 4, 42],
          [C - 3, 40],
        ],
        P.lavaRock,
      )
      s.line(C - 1, 31, C + 3, 36, '#7a2e14')
      s.line(C + 3, 36, C + 7, 34, '#7a2e14')
    },
    ({ s }) => {
      haft(s, 24, 86, P.eclipse, { wrap: P.redLeather })
      s.poly(
        [
          [C - 2.5, 28],
          [C - 9, 30],
          [C - 2.5, 34],
        ],
        P.obsidian,
      )
      s.poly(
        [
          [C + 2.5, 25],
          [C + 7, 22],
          [C + 10, 24],
          [C + 12, 27],
          [C + 13, 31],
          [C + 12, 35],
          [C + 13, 38],
          [C + 10, 42],
          [C + 6, 40],
          [C + 2.5, 37],
        ],
        P.obsidian,
        'bevel',
      )
      for (const [x, y] of [
        [C + 6, 26],
        [C + 9, 32],
        [C + 7, 37],
      ])
        s.set(x, y, P.obsidian[4])
      socket(s, 23, 39, P.eclipse)
    },
    ({ s, el }) => {
      haft(s, 16, 87, P.eclipse, {
        wrap: P.redLeather,
        rings: P.eclipse,
        cap: P.eclipse,
      })
      const cfg = { nt: 24, nb: 40, ht: 13, hb: 51, reach: 13, bulge: 6 }
      for (const side of [1, -1]) {
        moonBlade(s, side, cfg, P.lavaRock, { edge: el.core })
        s.line(C + side * 7, 22, C + side * 10, 30, el.glow)
        s.line(C + side * 10, 30, C + side * 8, 38, el.core)
        s.line(C + side * 8, 38, C + side * 12, 44, el.glow)
      }
      socket(s, 20, 44, P.eclipse)
      s.circle(C, 32, 2, ramp('#ff5a14'))
    },
    ({ s, f, el }) => {
      haft(s, 10, 88, P.eclipse, {
        wrap: P.redLeather,
        rings: P.eclipse,
        cap: P.eclipse,
        capGem: '#ff5a14',
      })
      s.poly(
        [
          [C - 2, 12],
          [C, 0.5],
          [C + 2, 12],
        ],
        ramp('#ff7a1a'),
        'bevel',
      )
      const cfg = { nt: 20, nb: 42, ht: 5, hb: 56, reach: 15, bulge: 6 }
      for (const side of [1, -1]) {
        moonBlade(f, side, cfg, P.lavaRock, { edge: el.core, gap: 2 })
        f.line(C + side * 8, 16, C + side * 12, 26, el.glow)
        f.line(C + side * 12, 26, C + side * 10, 36, el.core)
        f.line(C + side * 10, 36, C + side * 15, 46, el.glow)
        for (const dy of [0, 3]) f.set(C + side * 12, 57 + dy, el.glow)
        f.poly(
          [
            [C + side * 15, 6],
            [C + side * 17, 0.5],
            [C + side * 18, 6],
          ],
          ramp('#ffb21a'),
          'flat',
        )
        for (let y = 22; y < 40; y += 3) s.set(C + side * 3.5, y, el.core)
      }
      socket(s, 16, 46, P.eclipse)
      s.circle(C, 31, 2.4, ramp('#ff5a14'))
    },
  ],
  CRIMSON: [
    ({ s }) => {
      // 붉은 천으로 칭칭 감아 둔 양날 도끼
      haft(s, 20, 87, P.eclipse)
      sym(
        s,
        [
          [C + 2.5, 20],
          [C + 9, 17],
          [C + 13, 22],
          [C + 13, 32],
          [C + 9, 37],
          [C + 2.5, 34],
        ],
        P.redLeather,
      )
      for (let y = 17; y < 38; y += 3)
        s.line(C - 13, y + 2, C + 13, y - 1, P.redLeather[1])
      s.tube(qpts([C + 4, 36], [C + 7, 44], [C + 5, 52], 8), 1, P.redLeather)
    },
    ({ s }) => {
      haft(s, 8, 88, P.eclipse, { wrap: P.redLeather })
      s.poly(
        [
          [C - 1.5, 9],
          [C, 1],
          [C + 1.5, 9],
        ],
        P.crimson,
        'bevel',
      )
      sym(
        s,
        [
          [C + 2.5, 10],
          [C + 10, 5],
          [C + 17, 12],
          [C + 19, 21],
          [C + 17, 30],
          [C + 10, 36],
          [C + 2.5, 30],
        ],
        P.crimson,
      )
      for (let y = 8; y < 34; y++) {
        const x = 18.5 - Math.abs(y - 21) * 0.12
        s.set(C + x, y, P.red[3])
        s.set(C - x, y, P.red[3])
      }
      socket(s, 8, 32, P.gold)
    },
    ({ s }) => {
      haft(s, 8, 89, P.eclipse, {
        wrap: P.redLeather,
        rings: P.gold,
        cap: P.gold,
      })
      s.poly(
        [
          [C - 1.5, 9],
          [C, 0.5],
          [C + 1.5, 9],
        ],
        P.red,
        'bevel',
      )
      const cfg = { nt: 12, nb: 28, ht: 3, hb: 38, reach: 17, bulge: 6 }
      for (const side of [1, -1])
        moonBlade(s, side, cfg, P.crimson, { band: P.red })
      crimsonScales(s, cfg)
      socket(s, 9, 31, P.gold)
      s.circle(C, 20, 2.2, ramp('#ff2238'))
    },
    ({ s, f }) => {
      haft(s, 8, 89, P.eclipse, {
        wrap: P.redLeather,
        rings: P.gold,
        cap: P.gold,
        capGem: '#ff2238',
      })
      s.poly(
        [
          [C - 2, 10],
          [C, 0.5],
          [C + 2, 10],
        ],
        P.red,
        'bevel',
      )
      // 용의 뿔 한 쌍
      for (const side of [-1, 1])
        s.tube(
          qpts([C + side * 2, 14], [C + side * 9, 10], [C + side * 7, 2], 10),
          (k) => 1.6 - k * 1.2,
          P.bone,
        )
      const cfg = { nt: 12, nb: 30, ht: 2, hb: 42, reach: 19, bulge: 6 }
      for (const side of [1, -1])
        moonBlade(f, side, cfg, P.crimson, { band: P.red, gap: 2 })
      crimsonScales(f, cfg, 2)
      for (let y = 18; y < 33; y += 3) {
        s.set(C + 3.5, y, '#ffd0d0')
        s.set(C - 3.5, y, '#ffd0d0')
      }
      socket(s, 9, 33, P.gold)
      s.circle(C, 21, 2.6, ramp('#ff2238'))
      for (const [x, y] of [
        [8, 56],
        [52, 60],
        [10, 68],
        [50, 72],
      ])
        diamond(f, x, y, 1.5, 2.5, P.red)
    },
  ],

  MACKEREL: [
    ({ s }) => {
      // 녹아서 축 늘어진 고등어
      const body = qpts([C, 82], [C - 1, 50], [C + 12, 40], 20)
      s.tube(body, (k) => 1.2 + Math.sin(k * Math.PI) * 3.4, P.paleFish)
      for (let i = 4; i < 18; i += 3)
        s.set(body[i][0] - 1, body[i][1], P.night[1])
      const [hx, hy] = body[body.length - 1]
      s.set(hx - 1, hy - 1, '#ffffff')
      s.set(hx - 1, hy, '#120d17')
      s.poly(
        [
          [C, 80],
          [C - 4, 87],
          [C, 84],
          [C + 4, 87],
        ],
        P.paleFish,
      )
      for (const [x, y] of [
        [C + 6, 52],
        [C - 4, 64],
        [C + 3, 74],
      ])
        s.set(x, y, P.water[3])
    },
    ({ s }) => fish(s, { top: 22, bottom: 72, w: 6, r: P.fish, frost: true }),
    ({ s }) => {
      fish(s, { top: 14, bottom: 66, w: 7, r: P.fish, frost: true })
      s.poly(
        [
          [C + 5, 18],
          [C + 12, 14],
          [C + 16, 22],
          [C + 12, 30],
          [C + 5, 28],
        ],
        P.ice,
      )
      s.rect(C - 2, 71, 4, 12, P.leather)
      s.rect(C - 3, 70, 6, 1.5, P.gold, 'vcyl')
    },
    ({ s, f }) => {
      const cfg = { nt: 22, nb: 36, ht: 11, hb: 47, reach: 14, bulge: 5 }
      for (const side of [1, -1])
        moonBlade(s, side, cfg, P.ice, { edge: '#ffffff' })
      fish(s, { top: 10, bottom: 62, w: 8, r: P.gold })
      s.rect(C - 2, 67, 4, 16, P.redLeather)
      s.rect(C - 3, 66, 6, 1.5, P.gold, 'vcyl')
      f.poly(
        [
          [C - 4, 6],
          [C - 4, 1],
          [C - 2, 3.5],
          [C, 0.5],
          [C + 2, 3.5],
          [C + 4, 1],
          [C + 4, 6],
        ],
        P.gold,
      )
      for (const [x, y] of [
        [8, 24],
        [52, 30],
        [10, 60],
        [50, 62],
      ])
        diamond(f, x, y, 2, 3, P.ice)
    },
  ],

  // ===== 지팡이 =====
  OAK: [
    ({ s }) => {
      s.tube(
        [
          [C, 88],
          [C + 1, 70],
          [C - 1, 52],
          [C + 1, 34],
          [C, 22],
        ],
        1,
        P.wood,
      )
      s.tube(
        [
          [C + 0.5, 40],
          [C + 5, 33],
        ],
        0.6,
        P.wood,
      )
      s.tube(
        [
          [C - 0.5, 30],
          [C - 5, 25],
        ],
        0.6,
        P.wood,
      )
      leafAt(s, C + 5, 33, -70, 5, P.leaf)
    },
    ({ s }) => {
      s.rect(C - 1.5, 16, 3, 72, P.wood)
      s.circle(C, 14, 3.4, P.wood)
      for (const y of [30, 46, 62]) s.set(C + 1, y, P.wood[1])
      s.poly(
        [
          [C - 2, 86],
          [C + 2, 86],
          [C + 1, 89],
          [C - 1, 89],
        ],
        P.bronze,
      )
    },
    ({ s }) => {
      shaft(s, 24, P.wood, { trim: P.bronze, bands: [40, 70] })
      for (const side of [-1, 1])
        s.tube(
          qpts([C, 26], [C + side * 9, 18], [C + side * 3, 7], 10),
          (k) => 1.6 - k * 0.8,
          P.wood,
        )
      s.circle(C, 14, 3, ramp('#7fd85a'))
    },
    ({ s }) => {
      shaft(s, 26, P.darkwood, { trim: P.bronze, bands: [42, 72] })
      for (const [ex, ey, cx] of [
        [-5, 3, -12],
        [5, 3, 12],
        [0, 1, 0],
      ])
        s.tube(
          qpts([C, 28], [C + cx, 16], [C + ex, ey], 12),
          (k) => 1.8 - k * 1.1,
          P.darkwood,
        )
      s.circle(C, 15, 3.6, ramp('#7fd85a'))
      for (const [x, y, a] of [
        [C - 6, 4, 200],
        [C + 6, 4, -20],
        [C - 11, 14, 220],
        [C + 11, 14, -40],
        [C, 1, -90],
      ])
        leafAt(s, x, y, a, 4, P.leaf)
    },
  ],
  APPRENTICE: [
    ({ s }) => {
      s.rect(C - 1, 24, 2, 64, P.paleWood)
      s.circle(C, 20, 4, ramp('#bfe6ff'))
      s.line(C - 2, 17, C, 20, '#3b4a5a')
      s.line(C, 20, C - 1, 23, '#3b4a5a')
    },
    ({ s }) => {
      shaft(s, 22, P.darkwood, { trim: P.bronze })
      s.rect(C - 2.5, 20, 5, 3, P.bronze, 'vcyl')
      s.line(C - 2, 20, C - 3.5, 12, P.bronze[3])
      s.line(C + 2, 20, C + 3.5, 12, P.bronze[2])
      s.poly(
        [
          [C, 7],
          [C + 2.5, 14],
          [C, 19],
          [C - 2.5, 14],
        ],
        ramp('#62c6ff'),
        'bevel',
      )
    },
    ({ s }) => {
      shaft(s, 28, P.darkwood, { trim: P.silver, bands: [44] })
      s.ring(C, 18, 8, 2.2, P.silver, 20, 160)
      s.poly(
        [
          [C, 4],
          [C + 3, 14],
          [C, 23],
          [C - 3, 14],
        ],
        ramp('#62c6ff'),
        'bevel',
      )
    },
    ({ s }) => {
      shaft(s, 32, P.darkwood, { trim: P.silver, bands: [46, 66] })
      s.ring(C, 21, 11, 2.4, P.silver, 15, 165)
      sym(
        s,
        [
          [C + 9, 26],
          [C + 15, 18],
          [C + 12, 28],
        ],
        P.silver,
      )
      s.poly(
        [
          [C, 1],
          [C + 4, 13],
          [C, 27],
          [C - 4, 13],
        ],
        ramp('#62c6ff'),
        'bevel',
      )
      s.rect(C - 2.5, 30, 5, 3, P.silver, 'vcyl')
    },
  ],
  BLOOM: [
    ({ s }) => {
      shaft(s, 22, P.paleWood, { trim: P.bronze })
      s.poly(
        [
          [C, 9],
          [C + 3, 15],
          [C, 21],
          [C - 3, 15],
        ],
        P.pink,
      )
      sym(
        s,
        [
          [C + 1, 21],
          [C + 4, 17],
          [C + 2.5, 22],
        ],
        P.leaf,
      )
    },
    ({ s }) => {
      shaft(s, 24, P.paleWood, { trim: P.gold })
      flower(s, C, 16, 6, P.pink)
      leafAt(s, C + 1, 30, -30, 6, P.leaf)
    },
    ({ s }) => {
      shaft(s, 28, P.paleWood, { trim: P.gold })
      for (let y = 30; y < 86; y++)
        s.set(C + Math.round(Math.sin(y / 3) * 1.8), y, P.leaf[3])
      flower(s, C, 15, 5.5, P.white)
      flower(s, C - 7, 22, 4.5, P.pink)
      flower(s, C + 7, 21, 4.5, P.pink)
      leafAt(s, C + 2, 28, -20, 7, P.leaf)
      leafAt(s, C - 2, 30, 200, 6, P.leaf)
    },
    ({ s, f }) => {
      shaft(s, 34, P.paleWood, { trim: P.gold, bands: [50] })
      for (let y = 36; y < 86; y++)
        s.set(C + Math.round(Math.sin(y / 3) * 1.8), y, P.leaf[3])
      const cy = 24
      for (let i = 0; i < 7; i++) {
        const a = Math.PI + (Math.PI * (i + 0.5)) / 7
        const at = (ang: number, r: number) => [
          C + Math.cos(ang) * r,
          cy + Math.sin(ang) * r,
        ]
        s.poly(
          [
            at(a - 0.5, 2),
            at(a - 0.22, 11),
            at(a, 14),
            at(a + 0.22, 11),
            at(a + 0.5, 2),
          ],
          i % 2 ? P.pink : P.white,
        )
      }
      sym(
        s,
        [
          [C + 1, cy + 4],
          [C + 10, cy + 7],
          [C + 3, cy + 9],
        ],
        P.leaf,
      )
      f.circle(C, cy - 5, 3.2, ramp('#ff74b8'))
      for (const [x, y] of [
        [9, 10],
        [51, 16],
        [47, 4],
        [12, 40],
        [50, 44],
      ])
        diamond(f, x, y, 1.6, 1.6, P.pink, 'flat')
    },
  ],
  LANTERN: [
    ({ s }) => {
      s.tube(
        [
          [C, 88],
          [C + 1, 60],
          [C, 30],
        ],
        1.2,
        P.wood,
      )
      s.rect(C - 1.3, 22, 2.6, 8, P.paper)
      s.set(C + 1, 26, P.paper[4])
      flame(s, C, 15, 1.4)
    },
    ({ s }) => {
      shaft(s, 26, P.darkwood, { trim: P.iron, bands: [50] })
      lantern(s, C, 12, 1, P.iron)
    },
    ({ s }) => {
      shaft(s, 18, P.darkwood, { trim: P.bronze, bands: [44, 70] })
      // 옆으로 뻗은 팔에 등롱을 매단다
      s.rect(C - 1.5, 16, 14, 2.5, P.darkwood, 'vcyl')
      s.rect(C + 10.5, 16, 2.5, 5, P.darkwood)
      s.line(C + 11.7, 21, C + 11.7, 25, P.iron[3])
      lantern(s, C + 11.7, 28, 1.1, P.bronze)
    },
    ({ s, f }) => {
      shaft(s, 16, P.darkwood, { trim: P.gold, bands: [40, 66] })
      s.tube(qpts([C, 18], [C + 8, 8], [C + 16, 14], 10), 1.4, P.darkwood)
      s.line(C + 16, 15, C + 16, 22, P.gold[3])
      lantern(s, C + 16, 26, 1.35, P.gold)
      for (const [x, y] of [
        [8, 14],
        [10, 34],
        [50, 48],
        [44, 6],
      ])
        flame(f, x, y, 1)
    },
  ],

  STARGAZER: [
    ({ s }) => {
      s.rect(C - 1.5, 30, 3, 58, P.wood)
      s.tube(
        [
          [C - 7, 32],
          [C + 8, 14],
        ],
        1.3,
        P.bronze,
      )
      s.tube(
        [
          [C - 4, 28.5],
          [C + 5, 17.5],
        ],
        2,
        P.bronze,
      )
      s.circle(C + 8, 14, 1.6, ramp('#bfe6ff'))
      s.rect(C - 2, 26, 4, 5, P.leather)
    },
    ({ s }) => {
      shaft(s, 24, P.night, { trim: P.gold, bands: [44] })
      s.ring(C - 1, 16, 6.5, 2.6, P.moon, 60, 300)
    },
    ({ s }) => {
      shaft(s, 28, P.night, { trim: P.gold, bands: [44, 66] })
      s.ring(C - 1, 18, 8, 3, P.moon, 60, 300)
      s.poly(star(C + 1, 18, 4.5), P.dawn)
    },
    ({ s, f }) => {
      shaft(s, 34, P.night, { trim: P.gold, bands: [46, 66] })
      s.ring(C - 1, 26, 8, 3, P.moon, 30, 150)
      f.ring(C, 17, 13, 1, P.gold)
      for (let x = -13; x <= 13; x += 0.5)
        f.set(
          C + x,
          17 + Math.sin(((x + 13) / 26) * Math.PI) * 4 - 2,
          P.gold[3],
        )
      for (let y = -13; y <= 13; y += 0.5)
        f.set(
          C + Math.sin(((y + 13) / 26) * Math.PI) * 4 - 2,
          17 + y,
          P.gold[2],
        )
      for (const [x, y] of [
        [C + 13, 17],
        [C - 13, 17],
        [C, 4],
      ])
        f.circle(x, y, 1.4, P.gold)
      f.poly(star(C, 17, 6), P.dawn)
    },
  ],
  MILLENNIUM: [
    ({ s }) => {
      // 머리를 흰 천으로 싸매 마력을 숨긴 지팡이
      shaft(s, 22, P.paleWood, { trim: P.iron })
      s.poly(
        [
          [C - 3, 24],
          [C - 4, 13],
          [C - 2, 8],
          [C + 2, 8],
          [C + 4, 13],
          [C + 3, 24],
        ],
        P.paper,
      )
      for (const y of [12, 17, 22]) s.line(C - 4, y, C + 4, y - 2, P.gold[2])
      seal(s, C, 14)
    },
    ({ s }) => {
      shaft(s, 22, P.white, { trim: P.gold, bands: [52] })
      s.ring(C, 14, 6, 1.8, P.gold, 310, 230)
      s.circle(C, 14, 2.4, ramp('#d0243a'))
      s.rect(C - 2, 20, 4, 3, P.gold, 'vcyl')
    },
    ({ s }) => {
      shaft(s, 28, P.white, { trim: P.gold, bands: [52, 76] })
      s.ring(C, 18, 8.5, 2.2, P.gold, 310, 230)
      s.poly(
        [
          [C - 2.5, 25.5],
          [C + 2.5, 25.5],
          [C + 1.5, 30],
          [C - 1.5, 30],
        ],
        P.gold,
      )
      s.circle(C, 18, 3.2, ramp('#d0243a'))
      for (const side of [-1, 1])
        diamond(s, C + side * 9.5, 12, 1.4, 3, ramp('#7fd4ff'), 'bevel')
      s.tube(qpts([C + 1.5, 30], [C + 4, 36], [C + 2.5, 42], 6), 0.8, P.red)
    },
    ({ s, f }) => {
      shaft(s, 34, P.white, { trim: P.gold, bands: [52, 76] })
      const cy = 22
      const r = 12
      s.ring(C, cy, r, 2.6, P.gold, 310, 230)
      s.poly(
        [
          [C - 2.5, cy + r - 1],
          [C + 2.5, cy + r - 1],
          [C + 1.5, cy + r + 4],
          [C - 1.5, cy + r + 4],
        ],
        P.gold,
      )
      sym(
        s,
        [
          [C + r - 1, cy - 2],
          [C + r + 6, cy - 9],
          [C + r + 3, cy - 1],
          [C + r + 7, cy + 2],
          [C + r, cy + 3],
        ],
        P.white,
      )
      sym(
        s,
        [
          [C + r * 0.7, cy - r * 0.7],
          [C + r * 0.9 + 2, cy - r - 4],
          [C + r * 0.9, cy - r * 0.5],
        ],
        P.gold,
      )
      for (const x of [C - 5, C + 5]) flower(s, x, cy + r + 5, 2.2, P.white)
      for (const side of [-1, 1])
        diamond(
          s,
          C + side * (r + 6),
          cy - 9,
          1.5,
          3.2,
          ramp('#7fd4ff'),
          'bevel',
        )
      s.tube(
        qpts(
          [C + 2, cy + r + 4],
          [C + 6, cy + r + 12],
          [C + 3, cy + r + 20],
          8,
        ),
        0.9,
        P.red,
      )
      f.circle(C, cy - 1, 4.2, ramp('#d0243a'))
      f.ring(C, cy - 1, 6.5, 1, P.gold)
    },
  ],
  VIOLET: [
    ({ s }) => {
      s.rect(C - 1.5, 18, 3, 70, P.wood)
      s.circle(C, 17, 2.4, P.wood)
    },
    ({ s, f }) => violetStaff(s, f, 1),
    ({ s, f }) => violetStaff(s, f, 2),
    ({ s, f }) => violetStaff(s, f, 3),
  ],
  SCRATCHER: [
    ({ s }) => {
      // 가운데가 부러져 꺾인 효자손
      s.rect(C - 1.2, 50, 2.6, 36, P.bamboo)
      s.tube(
        [
          [C, 50],
          [C + 3, 40],
          [C + 6, 30],
        ],
        1.2,
        P.bamboo,
      )
      s.set(C + 1, 49, P.bamboo[0])
      s.tube(qpts([C + 6, 31], [C + 4, 25], [C + 9, 23], 6), 1.3, P.bamboo)
      s.tube(
        [
          [C + 8.5, 23],
          [C + 11, 23.5],
        ],
        0.6,
        P.bamboo,
      )
    },
    ({ s, f }) => scratcher(s, f, 1),
    ({ s, f }) => scratcher(s, f, 2),
    ({ s, f }) => scratcher(s, f, 3),
  ],

  // ===== 활 =====
  HUNTER: [
    ({ s }) => {
      const d = BOW[0]
      const { mid } = bowFrame(s, d, P.wood, {
        thick: 0.5,
        slack: true,
        string: '#a08a5e',
      })
      for (const y of [32, 58]) s.set(d.belly - 2, y, P.wood[1])
      arrow(s, d, mid, { crude: true, shaft: P.wood[3] })
    },
    ({ s }) => {
      const d = BOW[1]
      const { mid } = bowFrame(s, d, P.wood)
      bowGrip(s, d, mid, P.leather)
      arrow(s, d, mid)
    },
    ({ s }) => {
      const d = BOW[2]
      const { mid } = bowFrame(s, d, P.wood, { thick: 1.5 })
      for (const [y, dir] of [
        [d.top, -1],
        [d.bottom, 1],
      ])
        s.tube(
          [
            [d.tipX, y],
            [d.tipX + 3, y + dir * 1.5],
            [d.tipX + 4, y - dir * 1],
          ],
          0.8,
          P.bronze,
        )
      bowGrip(s, d, mid, P.leather)
      arrow(s, d, mid, { head: P.steel })
    },
    ({ s }) => {
      const d = BOW[3]
      const { mid } = bowFrame(s, d, P.darkwood, { thick: 1.6 })
      for (const [y, dir] of [
        [d.top, -1],
        [d.bottom, 1],
      ])
        s.tube(
          [
            [d.tipX, y],
            [d.tipX + 3, y + dir * 2],
            [d.tipX + 5, y - dir * 1],
          ],
          1,
          P.bone,
        )
      bowGrip(s, d, mid, P.leather)
      s.tube(
        qpts(
          [d.belly, mid + 4],
          [d.belly - 2, mid + 10],
          [d.belly + 1, mid + 15],
          6,
        ),
        1,
        P.paleWood,
      )
      arrow(s, d, mid, { head: P.steel })
    },
  ],
  MILITIA: [
    ({ s, rnd }) => {
      crossbow(s, {
        top: 34,
        bottom: 80,
        py: 36,
        span: 12,
        wood: P.wood,
        prod: P.paleWood,
      })
      rust(s, rnd, 20, 50, 0.1)
      s.erase(C + 11, 40)
    },
    ({ s }) =>
      crossbow(s, {
        top: 28,
        bottom: 84,
        py: 30,
        span: 15,
        wood: P.wood,
        prod: P.steel,
      }),
    ({ s }) => {
      crossbow(s, {
        top: 22,
        bottom: 86,
        py: 24,
        span: 18,
        wood: P.darkwood,
        prod: P.steel,
        bolt: P.steel,
      })
      s.ring(C, 12, 3, 1, P.steel)
      s.circle(C + 4, 62, 2.6, P.steel)
      for (const y of [40, 56]) s.rect(C - 2.5, y, 5, 1.5, P.iron, 'vcyl')
    },
    ({ s }) => {
      crossbow(s, {
        top: 22,
        bottom: 86,
        py: 30,
        span: 20,
        wood: P.darkwood,
        prod: P.silver,
        bolt: P.steel,
      })
      s.rect(C - 3.5, 12, 7, 14, P.wood)
      for (const y of [14, 20]) s.rect(C - 3.5, y, 7, 1.5, P.iron, 'vcyl')
      s.tube(qpts([C + 3, 30], [C + 12, 40], [C + 9, 58], 12), 1, P.steel)
      for (const y of [44, 60]) s.rect(C - 3, y, 6, 1.5, P.iron, 'vcyl')
    },
  ],
  RANGER: [
    ({ s }) => {
      const d = BOW[1]
      const { mid, upper, lower } = bowFrame(s, d, P.wood, { thick: 0.8 })
      for (const pts of [upper, lower])
        for (let i = 1; i < pts.length; i += 3)
          s.set(pts[i][0] + 1, pts[i][1], P.leaf[3])
      arrow(s, d, mid)
    },
    ({ s }) => {
      const d = BOW[2]
      const { mid } = bowFrame(s, d, P.leaf)
      bowGrip(s, d, mid, P.greenLeather)
      leafAt(s, d.tipX, d.top + 2, -30, 6, P.leaf)
      leafAt(s, d.tipX, d.bottom - 2, 30, 6, P.leaf)
      arrow(s, d, mid, { fletch: P.leaf })
    },
    ({ s }) => {
      const d = BOW[2]
      const { mid } = bowFrame(s, d, P.verdant, { thick: 1.5 })
      for (const [y, a] of [
        [d.top, -60],
        [d.bottom, 60],
      ])
        leafAt(s, d.tipX - 1, y, a, 9, P.verdant)
      bowGrip(s, d, mid, P.greenLeather)
      s.circle(d.belly + 0.2, mid, 1.6, ramp('#3fd64b'))
      arrow(s, d, mid, { fletch: P.leaf, head: P.silver })
    },
    ({ s, f, el }) => {
      const d = BOW[3]
      const { mid, upper, lower } = bowFrame(s, d, P.darkwood, {
        thick: 1.8,
        string: el.core,
      })
      for (const pts of [upper, lower])
        for (let i = 2; i < pts.length - 1; i += 3)
          leafAt(
            s,
            pts[i][0] - 1,
            pts[i][1],
            180 + (pts === upper ? 20 : -20),
            5,
            P.leaf,
          )
      flower(s, d.belly - 3, mid - 12, 2, P.white)
      flower(s, d.belly - 3, mid + 12, 2, P.pink)
      bowGrip(s, d, mid, P.greenLeather)
      magicArrow(f, d, mid, el)
      for (const [x, y, a] of [
        [50, 10, 200],
        [52, 30, 160],
        [50, 60, 220],
        [6, 20, -30],
      ])
        leafAt(f, x, y, a, 5, P.leaf)
    },
  ],
  GALE: [
    ({ s }) => {
      const d = BOW[1]
      const { mid } = bowFrame(s, d, P.paleWood, { thick: 0.9 })
      for (const dy of [4, 8]) {
        s.line(d.belly, mid + 4, d.belly + 1, mid + dy + 4, P.cord[3])
        s.poly(
          [
            [d.belly, mid + dy + 4],
            [d.belly + 2, mid + dy + 6],
            [d.belly + 1, mid + dy + 11],
            [d.belly - 1, mid + dy + 7],
          ],
          P.white,
          'flat',
        )
      }
      arrow(s, d, mid)
    },
    ({ s }) => {
      const d = BOW[2]
      const { mid } = bowFrame(s, d, P.mint, { string: '#d6fff3' })
      bowGrip(s, d, mid, P.mint)
      arrow(s, d, mid, { fletch: P.white })
    },
    ({ s }) => {
      const d = BOW[2]
      const { mid } = bowFrame(s, d, P.mint, { thick: 1.5, string: '#d6fff3' })
      for (const [y, dir] of [
        [d.top + 2, -1],
        [d.bottom - 2, 1],
      ]) {
        for (let i = 0; i < 2; i++)
          s.poly(
            [
              [d.tipX + 1, y],
              [d.tipX + 5 + i * 3, y + dir * (3 + i * 3)],
              [d.tipX + 8 + i * 3, y + dir * (8 + i * 3)],
              [d.tipX + 3, y + dir * 2],
            ],
            P.white,
          )
      }
      bowGrip(s, d, mid, P.mint)
      s.circle(d.belly + 0.2, mid, 1.6, ramp('#4ef0cb'))
      arrow(s, d, mid, { fletch: P.white, head: P.silver })
    },
    ({ s, f, el }) => {
      const d = BOW[3]
      const { mid, upper, lower } = bowFrame(s, d, P.silver, {
        thick: 1.4,
        string: el.core,
      })
      // 활대가 그대로 날개가 된다
      for (const [pts, dir] of [
        [upper, -1],
        [lower, 1],
      ] as [Point[], number][]) {
        for (let i = 2; i < pts.length - 1; i += 2) {
          const [x, y] = pts[i]
          const len = 6 + (pts.length - i) * 0.35
          s.poly(
            [
              [x, y - 1],
              [x - len, y + dir * len * 0.6 - 1],
              [x - len + 2, y + dir * len * 0.6 + 1.5],
              [x, y + 1],
            ],
            P.white,
          )
        }
      }
      bowGrip(s, d, mid, P.mint)
      magicArrow(f, d, mid, el)
      for (const [x, y] of [
        [50, 8],
        [52, 70],
        [48, 40],
      ])
        f.poly(
          [
            [x, y],
            [x + 3, y - 2],
            [x + 6, y + 1],
            [x + 2, y + 2],
          ],
          P.white,
          'flat',
        )
    },
  ],
  THUNDER: [
    ({ s, rnd }) => {
      const d = BOW[1]
      const { mid } = bowFrame(s, d, P.rustIron, { thick: 1 })
      rust(s, rnd, 0, 90, 0.25)
      arrow(s, d, mid)
    },
    ({ s }) => {
      const d = BOW[2]
      const { mid } = bowFrame(s, d, P.steel, { thick: 1.4 })
      bowGrip(s, d, mid, P.leather)
      arrow(s, d, mid, { head: P.steel })
    },
    ({ s }) => {
      const d = BOW[2]
      const { mid } = bowFrame(s, d, P.darkSteel, {
        thick: 1.6,
        string: '#fff59a',
      })
      for (const [y, dir] of [
        [d.top - 1, 1],
        [d.bottom + 1, -1],
      ])
        s.poly(
          [
            [d.tipX, y],
            [d.tipX + 4, y + dir * 4],
            [d.tipX + 2, y + dir * 5],
            [d.tipX + 7, y + dir * 11],
            [d.tipX + 1, y + dir * 6],
            [d.tipX + 3, y + dir * 5],
          ],
          P.yellow,
          'flat',
        )
      bowGrip(s, d, mid, P.yellow)
      s.circle(d.belly + 0.2, mid, 1.6, ramp('#ffe014'))
      arrow(s, d, mid, { fletch: P.yellow, head: P.silver })
    },
    ({ s, f, el }) => {
      const d = BOW[3]
      const mid = (d.top + d.bottom) / 2
      s.line(d.tipX, d.top + 1, d.tipX, d.bottom - 1, el.core)
      // 활대가 번개 두 줄기로 바뀐다
      for (const dir of [-1, 1]) {
        const pts = [
          [d.belly, mid],
          [d.belly - 3, mid + dir * 8],
          [d.belly + 2, mid + dir * 12],
          [d.belly - 1, mid + dir * 22],
          [d.belly + 6, mid + dir * 28],
          [d.belly + 5, mid + dir * 36],
          [d.tipX, mid + dir * 41],
        ]
        s.tube(pts, 1.6, P.yellow)
      }
      s.rect(d.belly - 2.5, mid - 6, 5, 12, P.darkSteel)
      s.circle(d.belly, mid, 2, ramp('#ffe014'))
      magicArrow(f, d, mid, el)
      for (const [x, y] of [
        [8, 14],
        [50, 20],
        [10, 70],
        [52, 64],
      ])
        f.tube(
          [
            [x, y],
            [x + 2, y + 3],
            [x, y + 4],
            [x + 2, y + 7],
          ],
          0.6,
          P.yellow,
        )
    },
  ],
  TWINDRAGON: [
    ({ s }) => {
      // 천으로 활대를 감싸 둔 활
      const d = BOW[1]
      const { mid, upper, lower } = bowFrame(s, d, P.paper, {
        thick: 1.6,
        slack: true,
      })
      for (const pts of [upper, lower])
        for (let i = 1; i < pts.length; i += 2)
          s.set(pts[i][0] + 0.5, pts[i][1], P.paper[1])
      seal(s, d.belly, mid - 3)
    },
    ({ s }) => {
      // 용의 뿔로 만든 활
      const d = BOW[2]
      const { mid, upper, lower } = bowFrame(s, d, P.obsidian, { thick: 1.6 })
      for (const pts of [upper, lower])
        for (const k of [4, 9, 13])
          s.rect(pts[k][0] - 1.8, pts[k][1] - 0.7, 3.6, 1.4, P.gold, 'vcyl')
      bowGrip(s, d, mid, P.blueLeather)
      arrow(s, d, mid, { head: P.steel })
    },
    ({ s }) => {
      const d = BOW[2]
      const { mid, upper, lower } = bowFrame(s, d, P.night, { thick: 1.7 })
      for (const pts of [upper, lower])
        for (const k of [5, 11])
          s.rect(pts[k][0] - 1.8, pts[k][1] - 0.7, 3.6, 1.4, P.gold, 'vcyl')
      dragonHead(s, d.tipX - 1, d.top, 1, P.gold, 1)
      dragonHead(s, d.tipX - 1, d.bottom, -1, P.gold, 1)
      bowGrip(s, d, mid, P.blueLeather)
      s.circle(d.belly + 0.2, mid, 1.8, ramp('#2f7bff'))
      arrow(s, d, mid, { head: P.silver, fletch: P.blueLeather })
    },
    ({ s, f, el }) => {
      const d = BOW[3]
      const { mid, upper, lower } = bowFrame(s, d, P.night, {
        thick: 1.9,
        string: el.core,
      })
      for (const pts of [upper, lower])
        for (const k of [5, 11])
          s.rect(pts[k][0] - 1.8, pts[k][1] - 0.7, 3.6, 1.4, P.gold, 'vcyl')
      dragonHead(s, d.tipX - 1, d.top, 1, P.gold, 1.3)
      dragonHead(s, d.tipX - 1, d.bottom, -1, P.gold, 1.3)
      bowGrip(s, d, mid, P.blueLeather)
      s.circle(d.belly + 0.2, mid, 2, ramp('#2f7bff'))
      magicArrow(f, d, mid, el)
      // 활 끝에서 풀려나 화살을 감는 푸른 용
      for (const dir of [-1, 1])
        spiritDragon(
          f,
          [d.tipX + 2, dir < 0 ? d.top + 4 : d.bottom - 4],
          [50, mid + dir * 20],
          [16, mid + dir * 7],
          el.glow,
          1,
        )
    },
  ],

  SLINGSHOT: [
    ({ s }) => {
      // 한쪽 가지가 부러지고 고무줄이 끊어졌다
      s.rect(C - 1.5, 50, 3, 34, P.wood)
      s.tube(qpts([C, 51], [C - 2, 44], [C - 9, 34], 10), 1.4, P.wood)
      s.tube(
        [
          [C, 51],
          [C + 3, 46],
        ],
        1.4,
        P.wood,
      )
      s.line(C - 9, 35, C - 6, 44, '#ff3b5c')
      s.line(C - 6, 44, C - 7, 50, '#ff3b5c')
    },
    ({ s, f }) => slingshot(s, f, 1),
    ({ s, f }) => slingshot(s, f, 2),
    ({ s, f }) => slingshot(s, f, 3),
  ],

  // ===== 단검 =====
  THIEF: [
    ({ s, rnd }) => {
      blade(s, 'knife', 46, 64, 2.2, P.iron)
      rust(s, rnd, 46, 64, 0.2)
      chip(s, rnd, 48, 63, 3, 'r')
      s.rect(C - 2, 64, 4, 1.5, P.iron, 'flat')
      s.poly(
        [
          [C - 2, 66],
          [C + 2, 66],
          [C + 2.5, 78],
          [C - 2.5, 78],
        ],
        P.wood,
      )
    },
    ({ s }) =>
      dagger(s, {
        blade: ['clip', 32, 62, 2.7, P.steel],
        guard: ['bar', 4, P.iron],
        grip: [12, P.leather],
        pommel: ['ball', P.iron],
      }),
    ({ s }) => {
      dagger(s, {
        blade: ['tapered', 20, 60, 2.2, P.silver],
        bladeOpt: { fuller: true },
        guard: ['cross', 5, P.steel],
        grip: [13, P.leather, { rings: P.steel }],
        pommel: ['gem', P.steel, '#9fb4cc'],
      })
      s.ring(C, 62, 4, 1.2, P.steel, 0, 180)
    },
    ({ s }) => {
      // 엇갈린 쌍단검
      for (const deg of [-22, 22]) {
        const parts: [Point[], Ramp, ShadeMode][] = [
          [bladePts('clip', 18, 56, 3), P.silver, 'bevel'],
          [
            [
              [C - 5, 56],
              [C + 5, 56],
              [C + 5, 58.5],
              [C - 5, 58.5],
            ],
            P.steel,
            'vcyl',
          ],
          [
            [
              [C - 1.5, 59],
              [C + 1.5, 59],
              [C + 1.5, 72],
              [C - 1.5, 72],
            ],
            P.leather,
            'cyl',
          ],
          [
            [
              [C, 72],
              [C + 2.5, 74],
              [C, 76],
              [C - 2.5, 74],
            ],
            P.steel,
            'cyl',
          ],
        ]
        for (const [pts, r, mode] of parts)
          s.poly(rot(pts, deg, C, 54), r, mode)
      }
    },
  ],
  SKINNER: [
    ({ s, rnd }) => {
      blade(s, 'crescent', 42, 62, 2, P.rustIron)
      rust(s, rnd, 40, 62, 0.3)
      s.poly(
        [
          [C - 2, 62],
          [C + 2, 62],
          [C + 2.5, 76],
          [C - 2.5, 76],
        ],
        P.wood,
      )
    },
    ({ s }) =>
      dagger(s, {
        blade: ['drop', 30, 62, 3, P.steel],
        guard: ['bar', 4, P.bronze],
        grip: [12, P.darkwood],
        pommel: ['ball', P.bronze],
      }),
    ({ s }) => {
      dagger(s, {
        blade: ['drop', 22, 60, 3.4, P.steel],
        guard: ['down', 6, P.bronze],
        grip: [13, P.darkwood, { rings: P.bronze }],
        pommel: ['ball', P.bronze],
      })
      for (let y = 30; y < 56; y += 3)
        s.poly(
          [
            [C - 3.4, y],
            [C - 5.5, y + 1.5],
            [C - 3.4, y + 3],
          ],
          P.steel,
          'flat',
        )
    },
    ({ s }) => {
      // 앞으로 휘어진 쿠크리
      s.poly(
        [
          [C - 3, 60],
          [C - 4, 44],
          [C - 2, 30],
          [C + 2, 20],
          [C + 7, 14],
          [C + 10, 16],
          [C + 9, 22],
          [C + 5, 30],
          [C + 3, 44],
          [C + 3, 60],
        ],
        P.silver,
        'bevel',
      )
      s.erase(C + 3, 56)
      s.erase(C + 2, 57)
      s.erase(C + 3, 57)
      s.rect(C - 4, 60, 8, 2.5, P.bronze, 'vcyl')
      grip(s, 63, 77, P.darkwood, { rings: P.bronze, half: 2 })
      s.poly(
        [
          [C - 3, 77],
          [C + 3, 77],
          [C + 4, 81],
          [C - 4, 81],
        ],
        P.bronze,
      )
    },
  ],
  VENOM: [
    ({ s }) => {
      s.rect(C - 2, 58, 4, 22, P.bone)
      s.poly(
        qpts([C - 2, 58], [C - 3, 46], [C + 2, 38], 8).concat(
          qpts([C + 2, 38], [C + 1, 48], [C + 2, 58], 8),
        ),
        P.bone,
      )
      cordWrap(s, 57, 63)
    },
    ({ s }) =>
      dagger(s, {
        blade: ['fang', 32, 62, 2.7, P.venom],
        guard: ['bar', 4, P.leaf],
        grip: [12, P.greenLeather],
        pommel: ['ball', P.leaf],
      }),
    ({ s }) => {
      dagger(s, {
        blade: ['fang', 22, 60, 3.3, P.venom],
        guard: ['thorn', 7, P.leaf],
        grip: [13, P.greenLeather],
        pommel: null,
      })
      // 뱀 머리 손잡이 끝
      s.poly(
        [
          [C - 3, 74],
          [C + 3, 74],
          [C + 4, 78],
          [C + 1, 82],
          [C - 1, 82],
          [C - 4, 78],
        ],
        P.leaf,
      )
      s.set(C - 2, 77, '#ffe014')
      s.set(C + 2, 77, '#ffe014')
    },
    ({ s, f, el }) => {
      dagger(s, {
        blade: ['fang', 12, 58, 4, P.venom],
        bladeOpt: { fuller: true, core: el.core },
        guard: ['thorn', 10, P.leaf],
        grip: [14, P.greenLeather],
        pommel: null,
      })
      s.poly(
        [
          [C - 3.5, 73],
          [C + 3.5, 73],
          [C + 4.5, 78],
          [C + 1, 83],
          [C - 1, 83],
          [C - 4.5, 78],
        ],
        P.leaf,
      )
      s.set(C - 2, 76, '#ff2238')
      s.set(C + 2, 76, '#ff2238')
      // 칼날을 감고 올라가는 뱀
      for (let y = 18; y < 58; y++)
        s.set(C + Math.sin(y / 3.2) * 5, y, P.leaf[(y % 3) + 1])
      s.poly(
        [
          [C + 3, 16],
          [C + 7, 14],
          [C + 8, 18],
          [C + 4, 19],
        ],
        P.leaf,
      )
      droplets(
        f,
        [
          [C + 6, 6, 1.4],
          [C - 8, 20, 1.2],
          [C + 10, 34, 1.4],
          [C - 10, 46, 1.2],
        ],
        ramp(el.glow),
      )
    },
  ],
  MOON: [
    ({ s }) => {
      blade(s, 'crescent', 46, 64, 2, P.steel)
      s.poly(
        [
          [C - 2, 64],
          [C + 2, 64],
          [C + 2.5, 76],
          [C - 2.5, 76],
        ],
        P.wood,
      )
    },
    ({ s }) =>
      dagger(s, {
        blade: ['crescent', 32, 62, 2.6, P.moon],
        guard: ['bar', 4, P.silver],
        grip: [12, P.blueLeather],
        pommel: ['ball', P.silver],
      }),
    ({ s }) => {
      s.ring(C, 63, 6, 2, P.silver, 180, 360)
      dagger(s, {
        blade: ['crescent', 22, 60, 3.3, P.moon],
        guard: ['wave', 7, P.silver],
        gem: '#8cb0ff',
        grip: [13, P.blueLeather, { rings: P.silver }],
        pommel: ['gem', P.silver, '#8cb0ff'],
      })
    },
    ({ s, f }) => {
      s.circle(C, 60, 9, P.moon)
      dagger(s, {
        blade: ['crescent', 12, 58, 4, P.moon],
        guard: ['wave', 10, P.silver],
        gem: '#8cb0ff',
        grip: [14, P.blueLeather, { rings: P.silver }],
        pommel: ['spike', P.silver, '#8cb0ff'],
      })
      for (const [x, y] of [
        [10, 14],
        [50, 22],
        [8, 40],
        [52, 46],
      ])
        f.ring(x, y, 3, 1.4, P.moon, 100, 280)
    },
  ],
  GHOST: [
    ({ s }) => {
      dagger(s, {
        blade: ['straight', 34, 62, 2.6, P.iron],
        guard: ['bar', 4, P.iron],
        grip: [12, P.eclipse],
        pommel: ['nub', P.iron],
      })
      s.tube(qpts([C + 1.5, 66], [C + 6, 70], [C + 4, 78], 6), 0.7, P.eclipse)
    },
    ({ s }) =>
      dagger(s, {
        blade: ['straight', 30, 62, 2.8, P.ghost],
        guard: ['bar', 5, P.darkSteel],
        grip: [12, P.eclipse],
        pommel: ['ball', P.darkSteel],
      }),
    ({ s }) =>
      dagger(s, {
        blade: ['ghost', 20, 60, 3.4, P.ghost],
        bladeOpt: { fuller: true },
        guard: ['thorn', 7, P.darkSteel],
        grip: [13, P.eclipse, { rings: P.darkSteel }],
        pommel: ['gem', P.darkSteel, '#1fffc4'],
      }),
    ({ s, f, el }) => {
      dagger(s, {
        blade: ['ghost', 8, 58, 4.4, P.ghost],
        bladeOpt: { fuller: true, core: el.core },
        guard: ['thorn', 10, P.darkSteel],
        grip: [14, P.eclipse, { rings: P.darkSteel }],
        pommel: null,
      })
      // 해골 손잡이 끝
      s.circle(C, 77, 3.2, P.bone)
      s.set(C - 1, 77, '#120d17')
      s.set(C + 1, 77, '#120d17')
      s.rect(C - 1.5, 79.5, 3, 1.5, P.bone, 'flat')
      for (const [x, y] of [
        [10, 18],
        [50, 12],
        [8, 42],
        [52, 38],
      ])
        f.poly(
          [
            [x, y - 5],
            [x + 2, y],
            [x + 1, y + 2],
            [x - 1, y + 2],
            [x - 2, y],
          ],
          P.ghost,
        )
    },
  ],
  // 레전더리: 금빛 없이 검정과 빨강을 섞은 날, 잿빛 일식
  // 레전더리: 금빛도 동그라미도 없이, 검정과 빨강을 섞은 얇은 초승달 날
  ECLIPSE: [
    ({ s }) => {
      // 붉은 봉인을 두른 검은 칼집
      s.poly(
        [
          [C - 2.4, 62],
          [C - 2.4, 40],
          [C, 35],
          [C + 2.4, 40],
          [C + 2.4, 62],
        ],
        P.blackLeather,
      )
      for (const y of [46, 55]) s.rect(C - 3, y, 6, 1.6, P.redBlack, 'vcyl')
      seal(s, C, 48)
      guard(s, 'bar', 62, 3.5, P.darkSteel)
      grip(s, 65, 75, P.blackLeather)
      s.poly(
        [
          [C - 1.5, 75],
          [C + 1.5, 75],
          [C, 78],
        ],
        P.darkSteel,
      )
    },
    ({ s }) => {
      blade(s, 'clip', 38, 62, 1.9, P.blackSteel)
      bladeEdge(s, bladePts('clip', 38, 62, 1.9), 62, P.red[3])
      guard(s, 'bar', 62, 3.5, P.darkSteel)
      grip(s, 65, 76, P.blackLeather)
      s.poly(
        [
          [C - 1.5, 76],
          [C + 1.5, 76],
          [C, 79],
        ],
        P.darkSteel,
      )
    },
    ({ s }) => {
      lunarBlade(s, 38, 60, 2.2)
      guard(s, 'thorn', 60, 5, P.darkSteel)
      diamond(s, C, 61.3, 1.8, 2.4, P.redBlack, 'bevel')
      grip(s, 63, 75, P.blackLeather, { rings: P.redBlack })
      s.poly(
        [
          [C - 2, 75],
          [C + 2, 75],
          [C, 80],
        ],
        P.darkSteel,
      )
    },
    ({ s, f }) => {
      lunarBlade(s, 34, 58, 2.6)
      guard(s, 'thorn', 58, 7, P.darkSteel)
      diamond(s, C, 59.3, 2, 3, P.redBlack, 'bevel')
      grip(s, 61, 74, P.blackLeather, { rings: P.redBlack })
      s.poly(
        [
          [C - 2, 74],
          [C + 2, 74],
          [C, 81],
        ],
        P.darkSteel,
      )
      for (const [x, y, dir] of [
        [12, 22, -1],
        [48, 30, 1],
        [14, 46, -1],
      ])
        crescentShard(f, x, y, 4, dir, P.redBlack)
    },
  ],

  BUTTER: [
    ({ s }) => {
      // 휘어진 플라스틱 칼
      const pts = bladePts('round', 44, 62, 2.2)
      s.poly(rot(pts, 18, C, 58), P.plastic, 'bevel')
      s.rect(C - 1.8, 62, 3.6, 16, P.plastic)
      for (let y = 46; y < 58; y += 2) s.erase(C + 3.5 + (y - 46) * 0.3, y)
    },
    ({ s }) => {
      blade(s, 'round', 30, 62, 2.6, P.steel)
      s.poly(
        [
          [C - 2, 38],
          [C + 2.6, 37],
          [C + 3, 42],
          [C - 2.2, 43],
        ],
        P.butter,
      )
      s.rect(C - 2.6, 62, 5.2, 2, P.steel, 'vcyl')
      s.rect(C - 2, 64, 4, 16, P.pink)
    },
    ({ s }) => {
      blade(s, 'round', 20, 60, 3.2, P.silver)
      s.poly(
        [
          [C - 2.5, 30],
          [C + 3.2, 29],
          [C + 3.6, 35],
          [C - 2.8, 36],
        ],
        P.butter,
      )
      for (let y = 44; y < 58; y += 3) s.set(C, y, P.silver[1])
      s.rect(C - 3.2, 60, 6.4, 2, P.silver, 'vcyl')
      s.rect(C - 2, 62, 4, 18, P.white)
      s.rect(C - 2.5, 78, 5, 1.5, P.gold, 'vcyl')
    },
    ({ s, f }) => {
      blade(s, 'round', 6, 58, 5, P.gold, { fuller: true, core: '#fff6cf' })
      guard(s, 'curl', 58, 11, P.gold)
      gemSeat(s, 58, 3.5, P.gold, '#ffe14d')
      grip(s, 61, 76, P.white, { rings: P.gold })
      pommel(s, 'spike', 76, P.gold, '#ffe14d')
      f.rect(C - 9, 12, 7, 5, P.butter, 'vcyl')
      f.rect(C + 3, 20, 6, 4, P.butter, 'vcyl')
    },
  ],
}

// ---------- 여러 모습이 같은 틀을 쓰는 무기 ----------

function dagger(s: Sprite, o: DaggerOptions) {
  const [kind, top, base, w, r] = o.blade
  blade(s, kind, top, base, w, r, o.bladeOpt)
  if (o.edge)
    bladeEdge(s, bladePts(kind, top, base, w), base, o.edgeColor ?? P.red[3])
  const [gtype, L, gr] = o.guard
  guard(s, gtype, base, L, gr)
  if (o.gem) gemSeat(s, base, 2.5, gr, o.gem)
  const [glen, grr, gopt] = o.grip
  grip(s, base + 3, base + 3 + glen, grr, gopt)
  if (o.pommel) {
    const [pk, pr, pc] = o.pommel
    pommel(s, pk, base + 3 + glen, pr, pc)
  }
}

// 칼날 테두리(아래쪽 변 제외)를 한 줄로 긋는다
function bladeEdge(s: Sprite, pts: Point[], base: number, color: string) {
  for (let i = 0; i < pts.length; i++) {
    const [ax, ay] = pts[i]
    const [bx, by] = pts[(i + 1) % pts.length]
    if (ay !== base || by !== base) s.line(ax, ay, bx, by, color)
  }
}

// 검은 초승달 날에 붉은 날선과 붉은 결
function lunarBlade(s: Sprite, top: number, base: number, w: number) {
  const pts = bladePts('crescent', top, base, w)
  s.poly(pts, P.blackSteel, 'bevel')
  bladeEdge(s, pts, base, P.red[3])
  for (let y = top + 6; y < base - 3; y += 2) {
    const k = (y - top) / (base - top)
    s.set(C - w * 2.2 * Math.sin(k * Math.PI) + w * 0.6, y, P.redBlack[3])
  }
}

// 동그라미가 아닌 뾰족한 초승달 조각. dir -1이면 왼쪽으로 볼록
// 가늘고 뾰족한 초승달 파편. dir -1이면 왼쪽으로 휜다
function crescentShard(
  f: Sprite,
  x: number,
  y: number,
  size: number,
  dir: number,
  r: Ramp,
) {
  f.poly(
    [
      [x, y - size * 1.4],
      [x + dir * size * 0.9, y - size * 0.2],
      [x + dir * size * 0.5, y + size * 1.2],
      [x + dir * size * 0.35, y - size * 0.1],
    ],
    r,
    'flat',
  )
}

function abyssGreatsword(s: Sprite, rnd: Rnd, w: number, L: number) {
  sword(s, {
    blade: ['great', 2, 59, w, P.abyss],
    bladeOpt: { fuller: true, core: '#c07bff' },
    after: (b) => {
      // 날 양쪽의 톱니
      for (let y = 10; y < b - 4; y += 6)
        sym(
          s,
          [
            [C + w, y],
            [C + w + 2.2, y + 2],
            [C + w, y + 4],
          ],
          P.abyss,
          'flat',
        )
      sym(
        s,
        [
          [C + w, b - 12],
          [C + w + 4, b - 9],
          [C + w + 3, b - 6],
          [C + w, b - 7],
        ],
        P.eclipse,
      )
    },
    back: (b) => {
      for (const side of [-1, 1])
        s.tube(
          qpts(
            [C + side * 4, b],
            [C + side * (L + 2), b - 2],
            [C + side * (L - 1), b - 20],
            12,
          ),
          (k) => 1.8 - k * 1.4,
          P.eclipse,
        )
    },
    guard: ['thorn', L, P.eclipse],
    grip: [16, P.purpleLeather, { rings: P.eclipse, half: 1.8 }],
    pommel: ['spike', P.eclipse, '#b04dff'],
  })
  crack(s, rnd, C - w * 0.5, 10, 56, '#c07bff')
  crack(s, rnd, C + w * 0.5, 10, 56, '#c07bff')
  abyssEye(s, 59, 4.5)
}

function crimsonScales(s: Sprite, cfg: MoonConfig, gap = 0) {
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const y = cfg.nt + 1 + i * ((cfg.nb - cfg.nt) / 4)
      const x = C + side * (7 + (i % 2) * 2 + gap)
      for (const dx of [0, 1, 2])
        s.set(x + side * dx, y + (dx === 1 ? 1 : 0), P.red[3])
    }
  }
}

function flame(s: Sprite, x: number, y: number, k: number) {
  s.poly(
    [
      [x, y - 4 * k],
      [x + 2 * k, y],
      [x + 1.2 * k, y + 2 * k],
      [x - 1.2 * k, y + 2 * k],
      [x - 2 * k, y],
    ],
    ramp('#ff8a2a'),
    'flat',
  )
  s.poly(
    [
      [x, y - 2 * k],
      [x + 1 * k, y + 0.5 * k],
      [x, y + 1.6 * k],
      [x - 1 * k, y + 0.5 * k],
    ],
    ramp('#ffe066'),
    'flat',
  )
}

// 등롱: y는 몸통 윗변, k는 크기
function lantern(s: Sprite, x: number, y: number, k: number, frame: Ramp) {
  const w = 3.6 * k
  const h = 8.5 * k
  s.poly(
    [
      [x - w - 0.5, y],
      [x + w + 0.5, y],
      [x + w * 0.4, y - 3 * k],
      [x - w * 0.4, y - 3 * k],
    ],
    frame,
  )
  s.ring(x, y - 3.6 * k, 1.4 * k, 0.8, frame)
  s.rect(x - w, y, w * 2, h, ramp('#ffb347'), 'vcyl')
  flame(s, x, y + h * 0.55, k)
  for (const dx of [-w, w - 1]) s.rect(x + dx, y, 1, h, frame, 'flat')
  s.rect(x - w - 0.5, y + h - 1, w * 2 + 1, 1.5, frame, 'vcyl')
  s.poly(
    [
      [x - w * 0.5, y + h + 0.5],
      [x + w * 0.5, y + h + 0.5],
      [x, y + h + 2.5 * k],
    ],
    frame,
  )
}

// 용머리. 활 끝(x, y)에서 바깥을 본다. dir 1이면 위 끝, -1이면 아래 끝
function dragonHead(
  s: Sprite,
  x: number,
  y: number,
  dir: number,
  r: Ramp,
  k: number,
) {
  s.poly(
    [
      [x, y + dir * 2 * k],
      [x + 2 * k, y - dir * 1.5 * k],
      [x + 6 * k, y - dir * 1 * k],
      [x + 8 * k, y + dir * 0.5 * k],
      [x + 5 * k, y + dir * 2.5 * k],
      [x + 2 * k, y + dir * 3 * k],
    ],
    r,
  )
  s.line(x + 1.5 * k, y - dir * 1.5 * k, x - 1.5 * k, y - dir * 5 * k, r[3])
  s.line(x + 3 * k, y - dir * 1.5 * k, x + 1 * k, y - dir * 5.5 * k, r[2])
  s.set(x + 4.5 * k, y, '#ff2238')
}

// 푸른 기운으로 된 용: 꼬리(p0)에서 머리(p2)로 굵어지는 몸, 비늘, 왼쪽을 보는 머리
function spiritDragon(
  f: Sprite,
  p0: Point,
  p1: Point,
  p2: Point,
  color: string,
  k = 1,
) {
  const r = ramp(color)
  const body = qpts(p0, p1, p2, 24)
  f.tube(body, (t) => 0.5 + t * 1.8 * k, r)
  for (let i = 3; i < body.length - 2; i += 3)
    f.set(body[i][0], body[i][1] - 1, r[4])
  const [hx, hy] = p2
  f.poly(
    [
      [hx + 3 * k, hy - 3 * k],
      [hx - 3 * k, hy - 2.5 * k],
      [hx - 7 * k, hy - 0.5 * k],
      [hx - 7 * k, hy + 1 * k],
      [hx - 3 * k, hy + 2.5 * k],
      [hx + 3 * k, hy + 2.5 * k],
    ],
    r,
  )
  f.line(hx + 2 * k, hy - 3 * k, hx + 6 * k, hy - 7 * k, r[4])
  f.line(hx, hy - 2.5 * k, hx + 3 * k, hy - 6.5 * k, r[3])
  f.line(hx - 6 * k, hy + 1.5 * k, hx - 9 * k, hy + 4 * k, r[4])
  f.set(hx - 3 * k, hy - 1 * k, '#ffffff')
}

function abyssEye(s: Sprite, y: number, size: number) {
  s.poly(
    [
      [C - size, y + 1.3],
      [C, y - size * 0.55],
      [C + size, y + 1.3],
      [C, y + size * 0.8 + 1],
    ],
    '#e8d8ff',
  )
  s.circle(C, y + 1.3, size * 0.4, ramp('#b04dff'))
  s.set(C, y + 1, '#000000')
}

function fish(s: Sprite, { top, bottom, w, r, frost }: FishOptions) {
  const mid = top + (bottom - top) * 0.45
  s.poly(
    [
      ...qpts([C, top], [C + w * 1.6, mid], [C, bottom], 16),
      ...qpts([C, bottom], [C - w * 1.6, mid], [C, top], 16),
    ],
    r,
  )
  for (let y = top + 6; y < bottom - 4; y += 3)
    for (let k = -2; k <= 2; k++)
      s.set(
        C + k * 1.2 - 1 + ((y / 3) % 2),
        y + (k % 2),
        r === P.gold ? P.gold[1] : P.night[1],
      )
  s.set(C - 2, top + 5, '#ffffff')
  s.set(C - 2, top + 6, '#120d17')
  s.poly(
    [
      [C, bottom - 1],
      [C - 5, bottom + 6],
      [C, bottom + 3],
      [C + 5, bottom + 6],
    ],
    r,
  )
  if (frost)
    for (const [x, y] of [
      [C + w, mid - 6],
      [C - w, mid + 5],
    ])
      diamond(s, x, y, 1.5, 2, P.ice, 'flat')
}

function violetStaff(s: Sprite, f: Sprite, t: number) {
  const wood = P.darkwood
  const top = t === 1 ? 26 : t === 2 ? 30 : 34
  const hook = t === 1 ? 6 : t === 2 ? 9 : 12
  s.rect(C - 1.5, top, 3, 88 - top, wood)
  s.poly(
    [
      [C - 2, 86],
      [C + 2, 86],
      [C + 1, 89],
      [C - 1, 89],
    ],
    P.gold,
  )
  s.tube(
    [
      [C, top + 1],
      ...qpts(
        [C, top],
        [C - 1, top - hook * 1.4],
        [C + hook * 0.7, top - hook * 1.5],
        10,
      ),
      ...qpts(
        [C + hook * 0.7, top - hook * 1.5],
        [C + hook * 1.7, top - hook * 1.2],
        [C + hook * 1.1, top - hook * 0.4],
        8,
      ),
    ],
    1.6,
    wood,
  )
  for (const y of t >= 2 ? [top + 6, top + 9, 64] : [top + 6])
    s.rect(C - 2, y, 4, 2, P.violet, 'vcyl')
  if (t >= 2) {
    for (const y of [top + 5, top + 11, 62, 67])
      s.rect(C - 2.2, y, 4.4, 1, P.gold, 'vcyl')
    s.poly(
      [
        [C + 2, top + 7],
        [C + 6, top + 12],
        [C + 4, top + 16],
        [C + 2, top + 10],
      ],
      P.pink,
    )
    s.poly(
      [
        [C + 4, top + 12],
        [C + 7, top + 18],
        [C + 5, top + 20],
      ],
      P.violet,
    )
  }
  // 갈고리 끝 금 장식
  s.circle(C + hook * 1.1, top - hook * 0.4, 1.3, P.gold)
  const ox = C + hook * 0.8
  const oy = top - hook * 0.7
  if (t === 1) s.circle(ox, oy, 2.2, ramp('#b070ff'))
  if (t === 2) {
    s.line(ox, top - hook * 1.35, ox, oy - 3, P.gold[3])
    s.circle(ox, oy, 3, ramp('#b070ff'))
  }
  if (t === 3) {
    s.tube(
      qpts([C, top - 4], [C - 8, top - 10], [C - 6, top - 18], 8),
      1.1,
      wood,
    )
    f.circle(ox, oy, 4, ramp('#b070ff'))
    f.set(ox - 1, oy - 1, '#ffb8e6')
    f.ring(ox, oy, 6.5, 1, P.gold)
    // 위로 쏘아 올리는 마력 화살: 보라 바탕에 분홍, 흰 심지
    ;[
      [ox - 14, oy - 4],
      [ox + 8, oy - 12],
      [ox - 6, oy - 16],
      [ox + 12, oy + 6],
    ].forEach(([x, y], i) => magicBolt(f, x, y, i))
  }
}

// 보랏빛 마력 화살 한 발. 번갈아 보라·분홍이고 가운데는 흰 심지
function magicBolt(f: Sprite, x: number, y: number, i: number) {
  f.poly(
    [
      [x, y - 5],
      [x + 1.5, y],
      [x, y + 3],
      [x - 1.5, y],
    ],
    i % 2 ? P.pink : P.violet,
  )
  f.line(x, y - 3, x, y + 1, '#ffffff')
}

function scratcher(s: Sprite, f: Sprite, t: number) {
  const hand = t >= 2 ? P.gold : P.bamboo
  const top = [30, 20, 14, 10][t]
  s.rect(C - 1.2, top + 8, 2.6, 86 - top - 8, t >= 2 ? P.red : P.bamboo)
  for (const y of [top + 24, top + 44, top + 64])
    if (y < 86) s.rect(C - 1.6, y, 3.4, 1, t >= 2 ? P.gold : P.bamboo, 'flat')
  s.tube(qpts([C, top + 9], [C - 3, top + 1], [C + 4, top - 1], 8), 1.8, hand)
  for (let i = 0; i < 4; i++)
    s.tube(
      [
        [C + 3 + i * 0.4, top - 1 + i * 1.5],
        [C + 6 + i * 0.3, top + i * 1.5],
      ],
      0.6,
      hand,
    )
  s.rect(C - 2, 78, 4, 9, P.redLeather)
  if (t >= 2) s.circle(C + 1, top + 2, 1.4, ramp('#ff2238'))
  if (t === 3) {
    f.circle(C + 7, top - 5, 2.2, ramp('#2f8cff'))
    f.circle(C - 6, top - 2, 1.8, ramp('#1ed47e'))
    f.ring(C + 1, top + 2, 8, 1, P.gold, 200, 340)
  }
}

function slingshot(s: Sprite, f: Sprite, t: number) {
  const frame = t === 3 ? P.gold : t === 2 ? P.steel : P.wood
  const fork = [40, 30, 24, 20][t]
  s.rect(C - 1.5, fork + 10, 3, 84 - fork - 10, t >= 2 ? P.darkwood : P.wood)
  s.tube(
    qpts([C, fork + 11], [C - 2, fork + 4], [C - 9, fork - 6], 10),
    1.5,
    frame,
  )
  s.tube(
    qpts([C, fork + 11], [C + 2, fork + 4], [C + 9, fork - 6], 10),
    1.5,
    frame,
  )
  s.line(C - 9, fork - 5, C, fork + 4, '#ff3b5c')
  s.line(C + 9, fork - 5, C, fork + 4, '#ff3b5c')
  s.rect(C - 2, 70, 4, 14, P.redLeather)
  if (t === 3) {
    f.circle(C, fork - 3, 3.4, ramp('#ff7a1a'))
    for (let i = 1; i < 5; i++)
      f.set(C - i, fork - 3 + i * 1.5, i % 2 ? '#ffd23a' : '#ff7a1a')
  } else {
    s.circle(C, fork + 3, 2.2, P.stone)
  }
  if (t >= 2) s.circle(C, fork + 11, 1.6, ramp(t === 3 ? '#ff4f9a' : '#9fb4cc'))
}

// ---------- +20: 한 층 더 ----------
// 일반 무기는 마법 대신 금 상감·보석·각인으로 "명장의 작품"이 된다.
// 나머지는 각성 모습(+16) 위에 왕관·후광·날개·떠다니는 조각을 더한다.

// 기울어진 고리. 아래 반쪽은 앞(front), 위 반쪽은 뒤(back) 색
function ellipse(
  f: Sprite,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  front: string,
  back: string,
) {
  for (let a = 0; a < 360; a += 2) {
    const r = a * DEG
    f.set(
      cx + Math.cos(r) * rx,
      cy + Math.sin(r) * ry,
      Math.sin(r) > 0 ? front : back,
    )
  }
}

function inlay(s: Sprite, ys: number[], dx: number, color: string) {
  for (const y of ys) {
    s.set(C - dx, y, color)
    s.set(C + dx, y, color)
  }
}

const ASCEND: Record<string, DrawForm> = {
  // ===== 검 =====
  GREATSWORD: ({ s }) =>
    sword(s, {
      blade: ['great', 1, 58, 6, P.silver],
      bladeOpt: { fuller: true, core: P.gold[3] },
      after: (b) => {
        sym(
          s,
          [
            [C + 6, b - 15],
            [C + 12, b - 12],
            [C + 11, b - 9.5],
            [C + 6, b - 9],
          ],
          P.gold,
        )
        inlay(s, [10, 18, 26, 34, 42], 3, P.gold[3])
      },
      guard: ['down', 17, P.gold],
      gem: '#5fa8ff',
      gemSize: 4,
      grip: [19, P.leather, { rings: P.gold, half: 1.8 }],
      pommel: ['spike', P.gold, '#5fa8ff'],
    }),
  WANDERER: ({ s }) =>
    sword(s, {
      blade: ['tapered', 1, 58, 3.6, P.silver],
      bladeOpt: { fuller: true, core: P.gold[3] },
      back: (b) => {
        // 칼코등이에 묶은 푸른 망토 자락
        s.tube(
          qpts([C + 3, b + 1], [C + 12, b - 4], [C + 22, b + 3], 12),
          (k) => 1.8 - k * 0.8,
          P.blueLeather,
        )
        s.tube(
          qpts([C + 3, b + 3], [C + 10, b + 4], [C + 18, b + 11], 12),
          (k) => 1.4 - k * 0.7,
          P.blueLeather,
        )
      },
      guard: ['curl', 14, P.gold],
      gem: '#2f6fe0',
      gemSize: 4,
      grip: [15, P.blueLeather, { rings: P.gold }],
      pommel: ['spike', P.gold, '#2f6fe0'],
    }),
  AZURE: (a) => {
    DRAW.AZURE[3](a)
    const stream = []
    for (let y = 8; y < 56; y += 2) stream.push([C - Math.sin(y / 5) * 11, y])
    a.f.tube(stream, 0.9, P.water)
    for (const side of [-1, 1]) {
      a.f.tube(
        qpts([C + side * 4, 14], [C + side * 16, 12], [C + side * 14, 3], 10),
        (k) => 1.8 - k * 1,
        P.water,
      )
      a.f.tube(
        qpts([C + side * 14, 3], [C + side * 10, 2], [C + side * 11, 6], 6),
        0.8,
        P.water,
      )
    }
  },
  VERDANT: (a) => {
    DRAW.VERDANT[3](a)
    for (const [x, y, ang] of [
      [C - 5, 57, 200],
      [C + 5, 57, -20],
      [C - 5, 54, 225],
      [C + 5, 54, -45],
    ])
      leafAt(a.s, x, y, ang, 12, P.leaf)
    flower(a.f, 12, 22, 2.4, P.white)
    flower(a.f, 48, 14, 2.4, P.pink)
    for (const side of [-1, 1]) {
      const branch = qpts([C, 50], [C + side * 18, 34], [C + side * 14, 10], 12)
      a.s.tube(branch, (k) => 1.4 - k * 0.8, P.darkwood)
      for (let i = 3; i < branch.length; i += 3)
        leafAt(a.s, branch[i][0], branch[i][1], side > 0 ? -30 : 210, 5, P.leaf)
    }
  },
  DAWN: ({ s, f }) => {
    // 빛의 십자: 칼코등이가 사방으로 뻗는 빛살이 되고, 양옆에 빛의 칼날이 선다
    sword(s, {
      blade: ['broad', 1, 58, 5.5, P.lightCore],
      bladeOpt: { fuller: true, core: '#ffffff' },
      back: (b) => {
        wings(s, b, 15, 6, P.lightCore)
        s.poly(
          [
            [C, b - 10],
            [C + 3, b - 2],
            [C + 22, b + 1.3],
            [C + 3, b + 4.5],
            [C, b + 13],
            [C - 3, b + 4.5],
            [C - 22, b + 1.3],
            [C - 3, b - 2],
          ],
          P.gold,
        )
      },
      guard: ['cross', 14, P.gold],
      gem: '#fff2b0',
      gemSize: 4,
      grip: [15, P.redLeather, { rings: P.gold }],
      pommel: ['spike', P.gold, '#ffb31a'],
    })
    // 칼날 양옆으로 떠오르는 빛 조각
    for (const side of [-1, 1])
      for (const [dx, y] of [
        [10, 8],
        [12, 20],
        [10, 32],
        [12, 44],
      ])
        diamond(f, C + side * dx, y, 1.3, 3.2, P.lightCore)
  },

  ABYSS: ({ s, f, rnd }) => {
    abyssGreatsword(s, rnd, 7.2, 18)
    // 가시 왕관
    for (let i = 0; i < 7; i++) {
      const ang = (-160 + i * 23.3) * DEG
      const len = i % 2 ? 9 : 14
      f.poly(
        [
          [C + Math.cos(ang - 0.15) * 7, 16 + Math.sin(ang - 0.15) * 7],
          [C + Math.cos(ang) * (7 + len), 16 + Math.sin(ang) * (7 + len)],
          [C + Math.cos(ang + 0.15) * 7, 16 + Math.sin(ang + 0.15) * 7],
        ],
        P.abyss,
      )
    }
    for (const [x, y] of [
      [6, 40],
      [54, 44],
      [8, 60],
      [52, 64],
    ])
      diamond(f, x, y, 1.8, 4, P.abyss)
  },

  HERO: ({ s, el }) => {
    // 날개 대신 곧고 긴 성검. 칼코등이 한가운데 금빛 별
    sword(s, {
      blade: ['straight', 1, 57, 4.4, P.sky],
      bladeOpt: { fuller: true, core: el.core },
      back: (b) => {
        // 칼날을 감싸는 커다란 빛의 칼날
        s.poly(bladePts('straight', 0, b + 2, 8.5), P.lightCore, 'bevel')
        s.poly(
          bladePts('straight', 3, b, 6.5),
          ['#8fd0ff', '#bfe6ff', '#e6f6ff', '#ffffff', '#ffffff'],
          'bevel',
        )
      },
      after: () => {
        for (const y of [14, 22, 30, 38, 46]) {
          s.set(C - 2.2, y, P.gold[3])
          s.set(C + 2.2, y, P.gold[3])
        }
      },
      guard: ['down', 15, P.gold],
      grip: [16, P.blueLeather, { rings: P.gold }],
      pommel: ['gem', P.gold, '#1fa3ff'],
    })
    s.poly(star(C, 58.5, 9, 0.4), P.gold)
    s.circle(C, 58.5, 2.8, ramp('#1fa3ff'))
    s.poly(star(C, 79, 3, 0.45), P.gold)
  },

  LEEK: (a) => {
    DRAW.LEEK[3](a)
    for (const [x, y, ang] of [
      [C - 4, 46, 235],
      [C + 4, 46, -55],
    ])
      leafAt(a.f, x, y, ang, 16, P.gold)
    a.f.poly(
      [
        [C - 7, 30],
        [C - 7, 22],
        [C - 4, 26],
        [C, 19],
        [C + 4, 26],
        [C + 7, 22],
        [C + 7, 30],
      ],
      P.gold,
    )
    a.f.circle(C, 26.5, 1.3, ramp('#3fd64b'))
  },

  // ===== 도끼 =====
  WOODCUTTER: (a) => {
    DRAW.WOODCUTTER[3](a)
    const { s } = a
    s.line(C + 16.5, 9, C + 16.8, 29, P.gold[3])
    s.line(C + 15.5, 10, C + 15.8, 28, P.gold[2])
    s.rect(C - 7, 15, 4.5, 2, P.gold, 'vcyl')
    s.rect(C - 7, 19, 4.5, 2, P.gold, 'vcyl')
    s.circle(C, 19, 1.8, ramp('#5fa8ff'))
    for (let i = 0; i < 4; i++)
      s.line(C - 1 + i * 0.7, 90 - 2, C - 3 + i * 2, 89, P.leather[3])
  },
  DWARF: (a) => {
    DRAW.DWARF[3](a)
    const { s } = a
    for (const side of [-1, 1]) {
      s.tube(
        qpts([C + side * 2, 16], [C + side * 10, 8], [C + side * 7, 1], 10),
        (k) => 1.8 - k * 1.3,
        P.bone,
      )
      for (const y of [22, 30, 38])
        s.poly(
          [
            [C + side * 10, y],
            [C + side * 11.5, y + 1.5],
            [C + side * 10, y + 3],
            [C + side * 8.5, y + 1.5],
          ],
          P.gold,
          'flat',
        )
    }
    s.circle(C, 30, 2.4, ramp('#ff9d14'))
  },
  FROST: (a) => {
    DRAW.FROST[3](a)
    for (let i = 0; i < 6; i++) {
      const ang = (i * 60 + 90) * DEG
      const ex = C + Math.cos(ang) * 18
      const ey = 22 + Math.sin(ang) * 18
      a.f.line(
        C + Math.cos(ang) * 12,
        22 + Math.sin(ang) * 12,
        ex,
        ey,
        P.ice[3],
      )
      for (const side of [-1, 1]) {
        const b = ang + side * 0.6
        const mx = C + Math.cos(ang) * 15
        const my = 22 + Math.sin(ang) * 15
        a.f.line(
          mx,
          my,
          mx + Math.cos(b) * 3.5,
          my + Math.sin(b) * 3.5,
          P.ice[4],
        )
      }
    }
  },
  EARTH: (a) => {
    DRAW.EARTH[3](a)
    for (const [x, h] of [
      [8, 16],
      [14, 10],
      [48, 18],
      [54, 11],
      [20, 7],
    ])
      a.s.poly(
        [
          [x - 3, 89],
          [x - 1, 89 - h],
          [x + 1, 89 - h - 2],
          [x + 3, 89],
        ],
        P.stone,
      )
    for (const [x, y] of [
      [C + 8, 4],
      [C + 15, 5],
    ])
      diamond(a.s, x, y, 1.5, 4, ramp('#ff9d14'), 'bevel')
  },
  MAGMA: (a) => {
    DRAW.MAGMA[3](a)
    for (let i = 0; i < 7; i++) {
      const x = C - 18 + i * 6
      const h = 5 + (i % 2) * 4
      a.f.poly(
        [
          [x - 2, 60],
          [x, 60 - h],
          [x + 2, 60],
        ],
        ramp(i % 2 ? '#ffd23a' : '#ff5a14'),
        'flat',
      )
    }
    for (const [x, y, r] of [
      [8, 6, 2.2],
      [52, 10, 1.8],
      [12, 30, 1.6],
      [50, 34, 2],
      [20, 2, 1.4],
    ]) {
      a.f.circle(x, y, r, P.lavaRock)
      a.f.set(x + 0.5, y + r - 0.5, '#ffd23a')
      a.f.line(x, y + r + 1, x + (x < C ? 2 : -2), y + r + 6, '#ff5a14')
    }
  },
  CRIMSON: (a) => {
    DRAW.CRIMSON[3](a)
    const { s, f } = a
    // 자루 양옆으로 펼친 용의 날개
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++)
        s.tube(
          [
            [C + side * 2, 52],
            [C + side * (12 + i * 3), 46 - i * 7],
          ],
          0.7,
          P.bone,
        )
      s.poly(
        [
          [C + side * 2, 52],
          [C + side * 12, 46],
          [C + side * 15, 39],
          [C + side * 18, 32],
          [C + side * 21, 25],
          [C + side * 16, 32],
          [C + side * 12, 40],
          [C + side * 4, 56],
        ],
        P.crimson,
        'flat',
      )
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const y = 4 + i * 10
        const x = C + side * (22 + Math.sin(i) * 2)
        f.poly(
          [
            [x - 2, y + 6],
            [x, y],
            [x + 2, y + 6],
          ],
          ramp(i % 2 ? '#ff7a1a' : '#ff2238'),
          'flat',
        )
      }
    }
  },

  MACKEREL: (a) => {
    DRAW.MACKEREL[3](a)
    for (const [x, y, dir] of [
      [8, 40, 1],
      [12, 52, 1],
      [50, 44, -1],
      [46, 56, -1],
      [10, 66, 1],
    ]) {
      a.f.poly(
        [
          [x, y],
          [x + dir * 4, y - 1.5],
          [x + dir * 6, y],
          [x + dir * 4, y + 1.5],
        ],
        P.fish,
        'flat',
      )
      a.f.poly(
        [
          [x, y],
          [x - dir * 2, y - 1.5],
          [x - dir * 2, y + 1.5],
        ],
        P.fish,
        'flat',
      )
    }
    a.s.poly(
      [
        [C - 1, 8],
        [C, 1],
        [C + 1, 8],
      ],
      P.gold,
    )
  },

  // ===== 지팡이 =====
  OAK: (a) => {
    DRAW.OAK[3](a)
    for (let i = 0; i < 9; i++) {
      const ang = Math.PI + (Math.PI * (i + 0.5)) / 9
      leafAt(
        a.s,
        C + Math.cos(ang) * 10,
        16 + Math.sin(ang) * 10,
        (ang * 180) / Math.PI,
        5,
        P.leaf,
      )
    }
    flower(a.s, C - 9, 20, 1.8, P.white)
    flower(a.s, C + 9, 20, 1.8, P.pink)
    a.f.circle(C, 15, 4.2, ramp('#9cff6a'))
  },
  APPRENTICE: (a) => {
    DRAW.APPRENTICE[3](a)
    a.s.ring(C, 25, 14, 1.6, P.gold, 20, 160)
    for (const [x, y, deg] of [
      [10, 14, -15],
      [50, 18, 12],
      [12, 40, 8],
      [48, 44, -10],
    ]) {
      a.f.poly(
        rot(
          [
            [x - 3, y - 4],
            [x + 3, y - 4],
            [x + 3, y + 4],
            [x - 3, y + 4],
          ],
          deg,
          x,
          y,
        ),
        P.paper,
        'flat',
      )
      for (const dy of [-2, 0, 2]) a.f.set(x, y + dy, P.paper[1])
    }
    for (const [x, y] of [
      [C - 10, 6],
      [C + 10, 6],
    ])
      diamond(a.f, x, y, 1.3, 3, ramp('#62c6ff'), 'bevel')
  },
  BLOOM: (a) => {
    DRAW.BLOOM[3](a)
    for (let i = 0; i < 9; i++)
      diamond(
        a.f,
        6 + i * 6,
        46 - i * 5 + (i % 2) * 3,
        1.4,
        1.4,
        i % 2 ? P.pink : P.white,
        'flat',
      )
    for (const [x, y] of [
      [48, 30],
      [10, 12],
    ]) {
      a.f.poly(
        [
          [x, y],
          [x - 3, y - 3],
          [x - 3, y + 1],
        ],
        P.pink,
        'flat',
      )
      a.f.poly(
        [
          [x, y],
          [x + 3, y - 3],
          [x + 3, y + 1],
        ],
        P.pink,
        'flat',
      )
    }
    flower(a.s, C - 12, 32, 3, P.white)
    flower(a.s, C + 12, 32, 3, P.pink)
  },
  LANTERN: (a) => {
    DRAW.LANTERN[3](a)
    // 등롱 위로 별 모양 불꽃이 솟고, 도깨비불이 꼬리를 문다
    a.f.poly(star(C + 16, 12, 5, 0.4), ramp('#ffd23a'))
    for (let i = 0; i < 7; i++)
      flame(a.f, 6 + i * 3, 60 - i * 7, 0.8 + (i % 2) * 0.3)
  },

  STARGAZER: (a) => {
    DRAW.STARGAZER[3](a)
    for (const [x, y] of [
      [10, 8],
      [50, 30],
      [14, 46],
    ]) {
      a.f.poly(star(x, y, 2.6), P.dawn)
      a.f.line(x + 2, y - 2, x + 9, y - 8, P.night[4])
      a.f.line(x + 3, y - 1, x + 8, y - 5, P.night[3])
    }
  },
  MILLENNIUM: (a) => {
    DRAW.MILLENNIUM[3](a)
    for (const [x, y, r] of [
      [8, 84, 2.4],
      [16, 80, 2],
      [44, 82, 2.4],
      [52, 78, 2],
      [22, 86, 1.8],
      [38, 86, 1.8],
      [12, 70, 1.6],
      [48, 66, 1.6],
    ]) {
      a.s.line(x, y + r, x, y + r + 3, P.leaf[3])
      flower(a.s, x, y, r, P.white)
    }
    for (const [x, y] of [
      [10, 20],
      [48, 12],
      [52, 40],
      [6, 46],
    ])
      diamond(a.f, x, y, 1.2, 1.2, P.white, 'flat')
  },
  VIOLET: (a) => {
    DRAW.VIOLET[3](a)
    const ox = C + 9.6
    const oy = 34 - 8.4
    void ox
    void oy
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 4; i++) {
        const x = 8 + i * 13 + row * 4
        const y = 4 + row * 10 + (i % 2) * 3
        magicBolt(a.f, x, y, i + row)
        a.f.line(x, y + 4, x, y + 8, (i + row) % 2 ? P.pink[2] : P.violet[2])
      }
    }
  },
  SCRATCHER: (a) => {
    DRAW.SCRATCHER[3](a)
    a.f.poly(
      [
        [C - 4, 6],
        [C - 4, 1],
        [C - 2, 3.5],
        [C, 0.5],
        [C + 2, 3.5],
        [C + 4, 1],
        [C + 4, 6],
      ],
      P.gold,
    )
    a.f.circle(C, 4, 1, ramp('#ff2238'))
    for (const dx of [0, 4, 8])
      a.f.line(C + 12 + dx, 14, C + 8 + dx, 26, '#ff7aa8')
    for (const [x, y] of [
      [C - 10, 16],
      [C + 22, 8],
    ])
      a.f.poly(star(x, y, 2.4), P.dawn)
  },

  // ===== 활 =====
  HUNTER: (a) => {
    DRAW.HUNTER[3](a)
    const d = BOW[3]
    const mid = (d.top + d.bottom) / 2
    for (const [y, dir] of [
      [d.top, -1],
      [d.bottom, 1],
    ])
      a.s.tube(
        [
          [d.tipX, y],
          [d.tipX + 3, y + dir * 2],
          [d.tipX + 5, y - dir],
        ],
        1,
        P.gold,
      )
    for (const dy of [-16, -8, 8, 16]) a.s.set(d.belly - 1, mid + dy, P.gold[3])
    for (const dy of [6, 10])
      a.s.poly(
        [
          [d.belly - 4, mid + dy],
          [d.belly - 7, mid + dy + 3],
          [d.belly - 5, mid + dy + 7],
        ],
        P.redLeather,
        'flat',
      )
  },
  MILITIA: (a) => {
    DRAW.MILITIA[3](a)
    const { s } = a
    s.rect(C + 3, 34, 6, 2.5, P.darkSteel)
    s.circle(C + 9, 35.2, 1.4, ramp('#5fa8ff'))
    for (const x of [C - 18, C + 18]) s.circle(x, 33, 1.4, P.gold)
    for (const y of [44, 60, 76]) s.rect(C - 3, y, 6, 1.5, P.gold, 'vcyl')
  },
  RANGER: (a) => {
    DRAW.RANGER[3](a)
    const d = BOW[3]
    for (let i = 0; i < 5; i++) {
      leafAt(a.f, d.tipX + 4, d.top + 6 + i * 5, -10 - i * 8, 7, P.leaf)
      leafAt(a.f, d.tipX + 4, d.bottom - 6 - i * 5, 10 + i * 8, 7, P.leaf)
    }
  },
  GALE: (a) => {
    DRAW.GALE[3](a)
    const d = BOW[3]
    const mid = (d.top + d.bottom) / 2
    for (const dir of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const x = d.belly - 4 - i * 2
        const y = mid + dir * (8 + i * 6)
        a.f.poly(
          [
            [x, y],
            [x - 8, y + dir * 6],
            [x - 6, y + dir * 8],
            [x + 1, y + dir * 2],
          ],
          P.mint,
        )
      }
    }
  },
  THUNDER: (a) => {
    DRAW.THUNDER[3](a)
    const { f } = a
    for (const [x, y, dir] of [
      [C + 10, 2, 1],
      [C + 10, 88, -1],
    ])
      f.tube(
        [
          [x, y],
          [x + 4, y + dir * 4],
          [x + 1, y + dir * 6],
          [x + 5, y + dir * 11],
        ],
        0.8,
        P.yellow,
      )
    for (const [x, y, r] of [
      [10, 6, 4],
      [16, 4, 5],
      [23, 6, 4],
    ])
      f.circle(x, y, r, P.darkSteel)
    f.tube(
      [
        [16, 9],
        [13, 15],
        [17, 16],
        [12, 24],
      ],
      0.8,
      P.yellow,
    )
  },
  TWINDRAGON: (a) => {
    DRAW.TWINDRAGON[3](a)
    const d = BOW[3]
    const mid = (d.top + d.bottom) / 2
    // 두 용이 활 전체를 크게 휘감고 화살촉 앞에서 머리를 맞댄다
    for (const dir of [-1, 1])
      spiritDragon(
        a.f,
        [C + 13, dir < 0 ? 3 : 87],
        [62, mid + dir * 24],
        [12, mid + dir * 5],
        '#5ff2ff',
        1.35,
      )
  },

  SLINGSHOT: (a) => {
    DRAW.SLINGSHOT[3](a)
    const tail = qpts([C, 17], [C - 10, 8], [C - 22, 4], 14)
    a.f.tube(tail, (k) => 2.6 - k * 2.2, ramp('#ffb21a'))
    a.f.circle(C, 17, 4, ramp('#ff7a1a'))
  },

  // ===== 단검 =====
  THIEF: ({ s }) => {
    for (const deg of [-22, 22]) {
      const parts: [Point[], Ramp, ShadeMode][] = [
        [bladePts('clip', 10, 54, 3.4), P.silver, 'bevel'],
        [
          [
            [C - 6, 54],
            [C + 6, 54],
            [C + 7, 55.5],
            [C + 6, 57],
            [C - 6, 57],
            [C - 7, 55.5],
          ],
          P.gold,
          'vcyl',
        ],
        [
          [
            [C - 1.6, 57.5],
            [C + 1.6, 57.5],
            [C + 1.6, 72],
            [C - 1.6, 72],
          ],
          P.eclipse,
          'cyl',
        ],
        [
          [
            [C, 72],
            [C + 3, 74.5],
            [C, 77],
            [C - 3, 74.5],
          ],
          P.gold,
          'cyl',
        ],
      ]
      for (const [pts, r, mode] of parts) s.poly(rot(pts, deg, C, 52), r, mode)
      const [gx, gy] = rot([[C, 55.5]], deg, C, 52)[0]
      s.circle(gx, gy, 1.2, ramp('#b04dff'))
    }
    s.tube(qpts([C, 60], [C - 4, 70], [C + 2, 82], 8), 0.8, P.eclipse)
  },
  SKINNER: ({ s }) => {
    s.poly(
      [
        [C - 3.5, 60],
        [C - 4.5, 42],
        [C - 2.5, 26],
        [C + 2, 14],
        [C + 8, 6],
        [C + 12, 8],
        [C + 11, 16],
        [C + 6, 26],
        [C + 3.5, 42],
        [C + 3.5, 60],
      ],
      P.silver,
      'bevel',
    )
    for (let y = 20; y < 58; y++)
      s.set(C - 3 + (y < 30 ? (30 - y) * 0.3 : 0), y, P.gold[3])
    s.erase(C + 3.5, 56)
    s.erase(C + 2.5, 57)
    s.erase(C + 3.5, 57)
    s.rect(C - 5, 60, 10, 2.5, P.gold, 'vcyl')
    grip(s, 63, 78, P.darkwood, { rings: P.gold, half: 2.2 })
    s.poly(
      [
        [C - 3.5, 78],
        [C + 3.5, 78],
        [C + 5, 83],
        [C - 5, 83],
      ],
      P.gold,
    )
    s.circle(C, 80.5, 1.2, ramp('#ff2238'))
  },
  VENOM: (a) => {
    DRAW.VENOM[3](a)
    // 코브라처럼 펼친 머리
    a.f.poly(
      [
        [C + 2, 8],
        [C + 9, 4],
        [C + 13, 10],
        [C + 10, 18],
        [C + 4, 16],
      ],
      P.leaf,
    )
    a.f.set(C + 7, 9, '#ff2238')
    a.f.set(C + 10, 10, '#ff2238')
    for (const [x, y] of [
      [C - 10, 30],
      [C + 11, 40],
      [C - 12, 52],
      [C + 13, 62],
    ])
      a.f.poly(
        [
          [x, y - 3],
          [x + 1.8, y + 1],
          [x, y + 3],
          [x - 1.8, y + 1],
        ],
        ramp('#a6ff14'),
        'cyl',
      )
  },
  MOON: (a) => {
    DRAW.MOON[3](a)
    a.f.circle(C - 6, 10, 6, P.moon)
    a.f.circle(C - 3, 8, 5, P.moon[0])
    for (const [x, y] of [
      [48, 6],
      [52, 60],
      [6, 66],
    ])
      a.f.poly(star(x, y, 2.4), P.white)
  },
  GHOST: (a) => {
    DRAW.GHOST[3](a)
    for (const [x0, y0, dx, dy] of [
      [4, 10, 2.6, 3],
      [56, 14, -2.6, 3],
    ]) {
      for (let i = 0; i < 9; i++)
        a.f.ring(x0 + dx * i, y0 + dy * i, 1.8, 0.8, P.iron)
    }
    a.f.circle(C - 14, 60, 2.6, P.bone)
    a.f.set(C - 15, 60, '#120d17')
    a.f.set(C - 13, 60, '#120d17')
  },
  ECLIPSE: ({ s, f }) => {
    // 개기월식: 검은 초승달 날 뒤로 같은 방향의 붉은 잔상이 두 겹 남는다
    for (const [dx, dy] of [
      [-5, -6],
      [-9, -11],
    ])
      f.poly(
        bladePts('crescent', 30 + dy, 54 + dy, 2.2).map(([x, y]) => [
          x + dx,
          y,
        ]),
        P.redBlack,
        'bevel',
      )
    lunarBlade(s, 28, 58, 3)
    guard(s, 'thorn', 58, 9, P.darkSteel)
    diamond(s, C, 59.3, 2.2, 3.4, P.redBlack, 'bevel')
    grip(s, 61, 74, P.blackLeather, { rings: P.redBlack })
    s.poly(
      [
        [C - 2.2, 74],
        [C + 2.2, 74],
        [C, 83],
      ],
      P.darkSteel,
    )
    for (const [x, y, dir] of [
      [8, 14, -1],
      [52, 20, 1],
      [10, 40, -1],
      [50, 48, 1],
    ])
      crescentShard(f, x, y, 4.5, dir, P.redBlack)
    for (const [x, y] of [
      [20, 6],
      [44, 8],
      [6, 62],
      [54, 66],
    ])
      f.poly(
        [
          [x, y - 4],
          [x + 1, y],
          [x, y + 4],
          [x - 1, y],
        ],
        P.blackSteel,
        'flat',
      )
  },

  BUTTER: (a) => {
    DRAW.BUTTER[3](a)
    const { f } = a
    f.rect(C - 14, 30, 7, 5, P.butter, 'vcyl')
    f.rect(C + 8, 36, 7, 5, P.butter, 'vcyl')
    f.poly(
      [
        [C + 6, 4],
        [C + 14, 4],
        [C + 15, 7],
        [C + 14, 14],
        [C + 6, 14],
        [C + 5, 7],
      ],
      P.paleWood,
    )
    f.rect(
      C + 7,
      7,
      6,
      6,
      ['#d9b98a', '#f3dfba', '#fff2d8', '#fff8ea', '#ffffff'],
      'flat',
    )
  },
}

for (const [code, draw] of Object.entries(ASCEND)) DRAW[code][4] = draw

// ---------- 추가 무기 24종: 종류마다 일반 3 · 희귀 1, 검을 뺀 종류마다 에픽 1 ----------
// 다섯 모습을 함수 하나로 그린다. t는 0(+1) 1(+6) 2(+11) 3(+16) 4(+20)
// 일반 무기는 녹슨 쇠 → 쇠 → 강철 → 은으로 좋아지고, +20에서 금 상감과 보석이 붙는다 (마법은 없다)

const COMMON_METAL = [P.rustIron, P.iron, P.steel, P.silver, P.silver]
const COMMON_TRIM = [P.iron, P.iron, P.bronze, P.bronze, P.gold]

// 모습 t(0~4)를 받아 그리는 함수
type FormDraw = (args: DrawArgs, t: number) => void

function forms(draw: FormDraw): DrawForm[] {
  return [0, 1, 2, 3, 4].map((t) => (a) => draw(a, t))
}

Object.assign(DRAW, {
  RAPIER: forms(rapier),
  SCIMITAR: forms(scimitar),
  GUARDSMAN: forms(guardsman),
  EMBER: forms(ember),
  NORTHMAN: forms(northman),
  MINER: forms(miner),
  CLEAVER: forms(cleaver),
  TIDE: forms(tide),
  SHEPHERD: forms(shepherd),
  PILGRIM: forms(pilgrim),
  TOTEM: forms(totem),
  MUSHROOM: forms(mushroom),
  YEOMAN: forms(yeoman),
  HORSEBOW: forms(horsebow),
  BAMBOO: forms(bamboo),
  ICICLE: forms(icicle),
  STILETTO: forms(stiletto),
  KRIS: forms(kris),
  PARRY: forms(parry),
  SCARAB: forms(scarabDagger),
  STAG: forms(stag),
  HOURGLASS: forms(hourglass),
  PHOENIX: forms(phoenix),
  STARFALL: forms(starfall),
})

// ===== 검 =====

function rapier({ s, rnd }: DrawArgs, t: number) {
  const trim = [P.iron, P.iron, P.silver, P.silver, P.gold][t]
  const glen = 11 + t
  sword(s, {
    rnd,
    blade: [
      'tapered',
      [24, 12, 6, 2, 1][t],
      61,
      1.3 + t * 0.15,
      COMMON_METAL[t],
    ],
    bladeOpt:
      t >= 2
        ? { fuller: true, core: t === 4 ? P.gold[3] : undefined }
        : undefined,
    rust: t === 0 ? 0.3 : 0,
    chip: t === 0 ? 2 : 0,
    guard: [t === 0 ? 'bar' : 'swept', 4 + t * 1.5, trim],
    grip: [
      glen,
      [P.cord, P.leather, P.redLeather, P.redLeather, P.redLeather][t],
      t >= 3 ? { rings: trim } : undefined,
    ],
    pommel: [
      t >= 3 ? 'gem' : t >= 1 ? 'ball' : 'nub',
      trim,
      t === 4 ? '#d0243a' : '#9fb4cc',
    ],
  })
  if (t === 0) return
  // 손등을 감싸는 고리
  s.tube(
    qpts(
      [C + 4 + t, 62],
      [C + 8 + t, 62 + glen * 0.5],
      [C + 1.5, 61 + 4 + glen],
      10,
    ),
    0.6,
    trim,
  )
  if (t >= 2) s.ring(C, 64, 3.5 + t * 0.5, 1.2, trim, 200, 340)
  if (t >= 3)
    for (const side of [-1, 1]) s.ring(C + side * 5, 63, 2.2, 0.9, trim)
}

function scimitar({ s, rnd }: DrawArgs, t: number) {
  const trim = [P.iron, P.bronze, P.bronze, P.gold, P.gold][t]
  const top = [30, 18, 10, 5, 3][t]
  const w = 2.2 + t * 0.35
  const glen = 10 + t
  sword(s, {
    rnd,
    blade: ['curve', top, 61, w, COMMON_METAL[t]],
    rust: t === 0 ? 0.3 : 0,
    chip: t === 0 ? 3 : 0,
    guard: [t === 0 ? 'bar' : 'down', 4 + t * 1.5, trim],
    gem: t >= 3 ? '#c0392b' : undefined,
    grip: [
      glen,
      t >= 2 ? P.redLeather : P.leather,
      t >= 2 ? { rings: trim } : undefined,
    ],
    pommel: [t >= 3 ? 'gem' : t >= 1 ? 'ball' : 'nub', trim, '#c0392b'],
  })
  // 끝장식에 매단 술
  const py = 61 + 3 + glen
  if (t >= 1)
    s.tube(
      qpts([C + 1, py + 3], [C + 5, py + 5], [C + 3, py + 9], 8),
      0.8,
      t >= 3 ? P.red : P.cord,
    )
  // +20: 칼날 안쪽을 따라 금 상감
  if (t === 4)
    for (const [x, y] of qpts(
      [C + w * 1.7 - 0.5, top + 6],
      [C + w * 2.8 - 2.5, top + (61 - top) * 0.55],
      [C + w - 2, 58],
      30,
    ))
      s.set(x, y, P.gold[3])
}

function guardsman({ s, rnd }: DrawArgs, t: number) {
  const trim = [P.iron, P.bronze, P.bronze, P.gold, P.gold][t]
  const top = [34, 26, 20, 15, 12][t]
  sword(s, {
    rnd,
    blade: [
      t === 0 ? 'broken' : 'leaf',
      top,
      60,
      3 + t * 0.35,
      COMMON_METAL[t],
    ],
    bladeOpt:
      t >= 2
        ? { fuller: true, core: t === 4 ? P.gold[3] : undefined }
        : undefined,
    rust: t === 0 ? 0.35 : 0,
    chip: t === 0 ? 3 : 0,
    guard: ['bar', 4 + t, trim],
    grip: [10 + t, P.darkwood, { rings: t >= 1 ? trim : undefined, half: 1.8 }],
    pommel: [t >= 3 ? 'gem' : 'ball', trim, t === 4 ? '#2f6fe0' : '#c0392b'],
  })
  // 칼날 밑동의 방패 문장 (+11~)
  if (t >= 2)
    s.poly(
      [
        [C - 2.5, 51],
        [C + 2.5, 51],
        [C + 2.5, 54],
        [C, 57],
        [C - 2.5, 54],
      ],
      trim,
    )
  if (t === 4) inlay(s, [top + 10, top + 16, top + 22, top + 28], 2, P.gold[3])
}

function ember({ s, f, el, rnd }: DrawArgs, t: number) {
  const top = [22, 14, 7, 2, 1][t]
  const base = t >= 3 ? 59 : 61
  const w = [2.6, 3, 3.8, 4.6, 5][t]
  const trim = t >= 3 ? P.gold : t >= 1 ? P.bronze : P.iron
  sword(s, {
    rnd,
    blade: [t === 0 ? 'straight' : 'broad', top, base, w, P.darkSteel],
    bladeOpt:
      t >= 2 ? { fuller: true, core: t >= 3 ? el.core : el.glow } : undefined,
    chip: t === 0 ? 3 : 0,
    // 칼코등이 양옆에서 피어오르는 불꽃 (+11~)
    back:
      t >= 2
        ? (b) => {
            for (const side of [-1, 1])
              flame(s, C + side * (8 + t * 2), b - 1, 1 + t * 0.2)
          }
        : undefined,
    guard: [t === 0 ? 'bar' : 'cross', 4 + t * 2, trim],
    gem: t >= 1 ? '#ff8a2a' : undefined,
    gemSize: t >= 3 ? 4 : 3,
    grip: [
      11 + t,
      t === 0 ? P.leather : P.redLeather,
      t >= 2 ? { rings: trim } : undefined,
    ],
    pommel: [t >= 2 ? 'spike' : t === 1 ? 'ball' : 'nub', trim, '#ff8a2a'],
  })
  // 칼날 속 불씨 금: +1은 식어서 어둡고 +6부터 빛난다
  for (const dx of [-w * 0.5, w * 0.5])
    crack(
      s,
      rnd,
      C + dx,
      top + w * 2 + 2,
      base - 2,
      t === 0 ? '#7a2e14' : el.glow,
    )
  if (t >= 3)
    for (const side of [-1, 1])
      for (const y of [18, 38])
        flame(f, C + side * (w + 4), y + (side > 0 ? 8 : 0), 1.1)
  if (t === 4) {
    flame(f, C, 6, 2)
    for (const [x, y] of [
      [8, 60],
      [52, 66],
    ])
      flame(f, x, y, 0.8)
  }
}

// ===== 도끼 =====

function northman({ s, rnd }: DrawArgs, t: number) {
  const metal = COMMON_METAL[t]
  const trim = COMMON_TRIM[t]
  const top = [32, 24, 18, 12, 10][t]
  const k = 1 + t * 0.15
  if (t === 0) s.tube(qpts([C, 86], [C + 1.5, 60], [C, top], 12), 1.4, P.wood)
  else
    haft(s, top, 87, t >= 2 ? P.darkwood : P.wood, {
      wrap: P.leather,
      rings: t >= 2 ? trim : undefined,
      cap: t >= 3 ? trim : undefined,
      capGem: t === 4 ? '#2f6fe0' : undefined,
    })
  // 아래로 길게 늘어진 수염 날
  const x = (d: number) => C + d * k
  const y = (d: number) => top + d * k
  s.poly(
    [
      [C + 2, y(2)],
      [x(8), y(0)],
      [x(11), y(3)],
      [x(12.5), y(14)],
      [x(11), y(25)],
      [x(8), y(23)],
      [x(6), y(14)],
      [C + 2, y(11)],
    ],
    metal,
  )
  s.line(x(11.8), y(4), x(12.3), y(14), metal[4])
  s.line(x(12.3), y(14), x(10.8), y(24), metal[4])
  // 반대편 작은 망치 머리 (+16~)
  if (t >= 3) s.rect(C - 6 - t * 0.5, y(3), 4 + t * 0.5, 6, metal)
  socket(s, top, y(13), t >= 2 ? trim : metal)
  if (t === 0) {
    rust(s, rnd, top, top + 26, 0.3)
    chip(s, rnd, top + 2, top + 24, 3, 'r')
  }
  // 매듭 무늬 각인 (+11~), +20은 금으로 채운다
  if (t >= 2)
    for (let i = 0; i < 3 + t; i++)
      s.set(x(7.5 + (i % 2)), y(4 + i * 3.2), t === 4 ? P.gold[3] : metal[1])
}

function miner({ s, rnd }: DrawArgs, t: number) {
  const top = [34, 28, 22, 18, 16][t]
  const span = 13 + t * 2
  const metal = COMMON_METAL[t]
  const trim = COMMON_TRIM[t]
  if (t === 0) s.tube(qpts([C, 86], [C - 1.5, 62], [C, top], 12), 1.4, P.wood)
  else
    haft(s, top, 87, t >= 3 ? P.darkwood : P.wood, {
      wrap: t >= 2 ? P.leather : undefined,
      rings: t >= 2 ? trim : undefined,
      cap: t >= 3 ? trim : undefined,
      capGem: t === 4 ? '#62c6ff' : undefined,
    })
  // 양끝이 뾰족한 곡괭이 머리. +16부터 한쪽 끝은 넓적한 끌
  const head = qpts([C - span, top + 8], [C, top - 6], [C + span, top + 8], 20)
  s.tube(head, (k) => 0.7 + Math.sin(k * Math.PI) * (1.6 + t * 0.15), metal)
  if (t >= 3)
    s.poly(
      [
        [C + span - 3, top + 4],
        [C + span + 1, top + 6],
        [C + span, top + 11],
        [C + span - 3, top + 9],
      ],
      metal,
    )
  socket(s, top - 1, top + 6, t >= 2 ? trim : metal)
  if (t === 0) {
    rust(s, rnd, top - 6, top + 12, 0.35)
    chip(s, rnd, top - 2, top + 8, 2)
  }
  // 곡괭이 끝에 매단 광부 등불 (+11~)
  if (t >= 2) {
    s.line(C - span + 1, top + 8, C - span + 1, top + 12, P.iron[3])
    lantern(s, C - span + 1, top + 15, 0.55, t === 4 ? P.gold : P.iron)
  }
  // 자루에 박힌 광석 (+16~)
  if (t >= 3)
    diamond(
      s,
      C,
      top + 2,
      1.6,
      2.4,
      ramp(t === 4 ? '#ffd23a' : '#62c6ff'),
      'bevel',
    )
  if (t === 4)
    head.forEach(([hx, hy], i) => {
      if (i % 3 === 0 && Math.abs(hx - C) > 3) s.set(hx, hy, P.gold[3])
    })
}

function cleaver({ s, rnd }: DrawArgs, t: number) {
  const metal = COMMON_METAL[t]
  const trim = COMMON_TRIM[t]
  if (t === 0) {
    // 짧은 손잡이의 고기칼
    s.poly(
      [
        [C - 3, 40],
        [C + 10, 38],
        [C + 11, 56],
        [C - 3, 55],
      ],
      metal,
    )
    s.rect(C - 2, 55, 4, 22, P.wood)
    for (const y of [60, 68]) s.set(C, y, P.iron[3])
    rust(s, rnd, 38, 56, 0.3)
    chip(s, rnd, 40, 55, 3, 'r')
    for (const [dx, dy] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ])
      s.erase(C + 6 + dx, 41 + dy)
    return
  }
  const top = [0, 24, 18, 14, 12][t]
  const wdt = 12 + t * 1.5
  const h = 18 + t * 2
  haft(s, top - 2, 87, t >= 3 ? P.darkwood : P.wood, {
    wrap: t >= 2 ? P.leather : undefined,
    rings: t >= 2 ? trim : undefined,
    cap: t >= 3 ? trim : undefined,
    capGem: t === 4 ? '#d0243a' : undefined,
  })
  // 등 쪽의 뼈 찍는 뿔 (+11~)
  if (t >= 2)
    s.poly(
      [
        [C - 2.5, top + 4],
        [C - 7 - t, top + 7],
        [C - 2.5, top + 10],
      ],
      metal,
    )
  // 네모난 칼날. 위쪽 모서리에 거는 구멍
  s.poly(
    [
      [C + 2, top],
      [C + wdt, top - 2],
      [C + wdt + 1.5, top + h],
      [C + 2, top + h - 2],
    ],
    metal,
  )
  s.line(C + wdt + 0.8, top, C + wdt + 1.8, top + h - 1, metal[4])
  for (const [dx, dy] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ])
    s.erase(C + wdt - 4 + dx, top + 2 + dy)
  socket(s, top - 1, top + h, trim)
  for (const y of [top + 3, top + h / 2, top + h - 4])
    s.set(C, y, t === 4 ? P.gold[4] : trim[4])
  // +20: 칼등에 금 줄
  if (t === 4) s.line(C + 3, top + 0.5, C + wdt - 1, top - 1, P.gold[3])
}

function tide({ s, f, el, rnd }: DrawArgs, t: number) {
  const top = [30, 22, 14, 10, 8][t]
  const metal = [P.rustIron, P.iron, P.steel, P.water, P.water][t]
  const trim = [P.rustIron, P.iron, P.silver, P.silver, P.gold][t]
  if (t === 0)
    s.tube(qpts([C, 86], [C + 1.5, 60], [C, top + 4], 12), 1.4, P.wood)
  else
    haft(s, top + 4, 87, t >= 2 ? P.darkwood : P.wood, {
      wrap: t >= 2 ? P.blueLeather : P.cord,
      rings: t >= 2 ? trim : undefined,
      cap: t >= 2 ? trim : undefined,
      capGem: t >= 3 ? '#1fc8c8' : undefined,
    })
  // 닻 고리와 가로대
  s.ring(C, top - 1, 2.5 + t * 0.3, 1.2, trim)
  s.rect(C - 5 - t, top + 3, 10 + t * 2, 2, trim, 'vcyl')
  // 오른쪽은 닻 갈고리처럼 넓은 날, 왼쪽은 작은 갈고리
  const cfg = {
    nt: top + 8,
    nb: top + 22 + t * 2,
    ht: top + 4,
    hb: top + 30 + t * 3,
    reach: 9 + t * 2,
    bulge: 4 + t * 0.5,
  }
  moonBlade(s, 1, cfg, metal, {
    band: t >= 2 ? P.water : undefined,
    edge: t >= 3 ? el.core : undefined,
  })
  s.poly(
    [
      [C - 2.5, top + 10],
      [C - 7 - t, top + 8],
      [C - 9 - t, top + 4],
      [C - 6 - t, top + 13],
      [C - 2.5, top + 16],
    ],
    metal,
  )
  socket(s, top + 5, top + 24 + t * 2, trim)
  if (t === 0) rust(s, rnd, top - 4, top + 34, 0.3)
  // 자루에 감은 밧줄과 따개비 (+6~10)
  if (t >= 1) cordWrap(s, top + 26 + t * 2, top + 32 + t * 2)
  if (t === 1)
    for (const [x, y, r] of [
      [C + 8, top + 18, 1],
      [C + 10, top + 22, 0.8],
    ])
      s.circle(x, y, r, P.bone)
  if (t >= 2) s.circle(C, top + 14, 1.8, ramp('#1fc8c8'))
  if (t >= 3) {
    // 도끼머리를 휘감는 물줄기와 떠 있는 물방울
    const stream = []
    for (let y = 4; y < 60; y += 2) stream.push([C + Math.sin(y / 6) * 16, y])
    f.tube(stream, 0.9, P.water)
    droplets(
      f,
      [
        [10, 10, 1.4],
        [50, 16, 1.8],
        [8, 46, 1.2],
        [52, 52, 1.6],
      ],
      P.water,
    )
  }
  if (t === 4) {
    // 양옆으로 솟는 파도 왕관
    for (const side of [-1, 1]) {
      f.tube(
        qpts(
          [C + side * 3, top + 2],
          [C + side * 16, top - 2],
          [C + side * 14, top - 7],
          10,
        ),
        (k) => 1.8 - k,
        P.water,
      )
      f.tube(
        qpts(
          [C + side * 14, top - 7],
          [C + side * 10, top - 8],
          [C + side * 11, top - 4],
          6,
        ),
        0.8,
        P.water,
      )
    }
    for (const [x, y] of [
      [14, 70],
      [46, 74],
      [20, 80],
    ])
      diamond(f, x, y, 1.2, 1.2, P.white, 'flat')
  }
}

// ===== 지팡이 =====

function shepherd({ s }: DrawArgs, t: number) {
  if (t === 0) {
    // 끝이 갈라진 부러진 막대
    s.tube(
      [
        [C, 88],
        [C + 1, 66],
        [C - 1, 44],
        [C, 30],
      ],
      1.1,
      P.wood,
    )
    s.tube(
      [
        [C, 31],
        [C + 1.5, 27],
      ],
      0.7,
      P.wood,
    )
    s.tube(
      [
        [C - 0.5, 31],
        [C - 1.5, 28],
      ],
      0.6,
      P.wood,
    )
    return
  }
  const wood = [P.wood, P.paleWood, P.wood, P.darkwood, P.darkwood][t]
  const trim = COMMON_TRIM[t]
  const hook = 6 + t * 1.2
  const top = 34 - t * 2
  shaft(s, top, wood, { trim, bands: t >= 2 ? [top + 16, 70] : [] })
  // 양의 목에 거는 갈고리
  const hx = C + hook * 0.9
  const hy = top - hook * 2.1
  const crook = [
    ...qpts([C, top + 1], [C - 1, top - hook * 2.2], [hx, hy], 12),
    ...qpts(
      [hx, hy],
      [C + hook * 1.9, top - hook * 1.8],
      [C + hook * 1.5, top - hook * 0.9],
      10,
    ),
  ]
  s.tube(crook, 1.5, wood)
  const [ex, ey] = crook[crook.length - 1]
  if (t >= 3) s.circle(ex, ey, 1.4, trim)
  // 갈고리 안쪽에 매단 방울 (+11~)
  if (t >= 2) {
    s.line(hx, hy + 1.5, hx, hy + hook * 0.9, P.cord[3])
    s.circle(hx, hy + hook * 0.9 + 1.5, 1.6 + (t - 2) * 0.3, trim)
  }
  // 잃어버린 양을 찾았다는 붉은 끈 (+16~)
  if (t >= 3)
    s.tube(
      qpts([C + 1.5, top + 2], [C + 6, top + 8], [C + 3, top + 16], 8),
      0.8,
      P.redLeather,
    )
  if (t === 4) {
    s.circle(ex, ey, 1.6, ramp('#2f6fe0'))
    inlay(s, [top + 24, top + 32, top + 40], 1, P.gold[3])
  }
}

function pilgrim({ s }: DrawArgs, t: number) {
  const metal = [P.rustIron, P.iron, P.bronze, P.bronze, P.gold][t]
  const top = 30 - t * 2
  const R = 5 + t * 1.2
  const cy = top - R
  shaft(s, top, t >= 3 ? P.darkwood : P.wood, {
    trim: metal,
    bands: t >= 2 ? [top + 14, 66] : [],
  })
  // 위가 뾰족한 고리 (+11~)
  if (t >= 2)
    s.poly(
      [
        [C - 2, cy - R + 1],
        [C, cy - R - 4 - t],
        [C + 2, cy - R + 1],
      ],
      metal,
    )
  s.ring(C, cy, R, 1.6, metal)
  // 큰 고리에 꿴 작은 고리들. 걸을 때마다 짤랑거린다
  const n = [1, 2, 4, 6, 6][t]
  for (let i = 0; i < n; i++) {
    const a = (n === 1 ? 0.3 : 0.15 + (i / (n - 1)) * 0.7) * Math.PI
    s.ring(C + Math.cos(a) * R, cy + Math.sin(a) * R + 2, 1.7, 0.8, metal)
  }
  // 고리 가운데 장식 (+16~)
  if (t >= 3) {
    s.rect(C - 0.5, cy - R + 1, 1, R * 2 - 1, metal, 'flat')
    s.circle(C, cy, 1.8, t === 4 ? ramp('#d0243a') : metal)
  }
}

function totem({ s }: DrawArgs, t: number) {
  if (t === 0) {
    s.tube(
      [
        [C, 88],
        [C - 1, 60],
        [C + 1, 40],
        [C, 30],
      ],
      1.2,
      P.wood,
    )
    cordWrap(s, 32, 36, 1)
    hangFeather(s, C - 2, 34, 8, P.white)
    hangFeather(s, C + 2, 33, 7, P.white)
    return
  }
  const faces = t === 1 ? 1 : 2
  const top = [0, 26, 18, 16, 16][t]
  const wood = t >= 2 ? P.darkwood : P.wood
  shaft(s, top + faces * 10, wood, {
    trim: COMMON_TRIM[t],
    bands: t >= 2 ? [62] : [],
  })
  // 깎아 붙인 날개 (+11~)
  if (t >= 2)
    sym(
      s,
      [
        [C + 3.5, top + 2],
        [C + 9 + t, top - 1],
        [C + 10 + t, top + 3],
        [C + 3.5, top + 7],
      ],
      t === 4 ? P.gold : P.wood,
    )
  for (let i = 0; i < faces; i++) totemFace(s, top + i * 10, t)
  // 꼭대기의 새 머리 (+16~)
  if (t >= 3) {
    s.poly(
      [
        [C - 3, top],
        [C + 3, top],
        [C + 2, top - 5],
        [C, top - 7],
        [C - 2, top - 5],
      ],
      t === 4 ? P.gold : P.wood,
    )
    s.poly(
      [
        [C - 1, top - 3],
        [C + 1, top - 3],
        [C, top + 1],
      ],
      P.bronze,
    )
  }
  // 아래 얼굴 양옆에 매단 깃털
  for (const side of [-1, 1])
    hangFeather(
      s,
      C + side * 4.5,
      top + faces * 10 - 3,
      8 + t,
      t === 4 ? (side < 0 ? P.blueLeather : P.redLeather) : P.white,
    )
}

// 토템의 얼굴 한 층 (높이 10)
function totemFace(s: Sprite, y: number, t: number) {
  s.rect(C - 3.5, y, 7, 9.5, P.wood)
  const eye = t === 4 ? '#3fd6c0' : '#120d17'
  s.set(C - 2, y + 3, eye)
  s.set(C + 2, y + 3, eye)
  for (let dx = -1; dx <= 1; dx++)
    s.set(C + dx, y + 6, t >= 2 ? P.red[2] : P.wood[0])
  for (let dx = -3; dx <= 3; dx++)
    s.set(C + dx, y + 9, t === 4 ? P.gold[3] : P.wood[1])
}

function hangFeather(s: Sprite, x: number, y: number, len: number, r: Ramp) {
  s.line(x, y, x, y + 2, P.cord[3])
  s.poly(
    [
      [x, y + 2],
      [x + 1.4, y + 2 + len * 0.4],
      [x, y + 2 + len],
      [x - 1.4, y + 2 + len * 0.4],
    ],
    r,
    'flat',
  )
  s.line(x, y + 3, x, y + 1 + len, r[1])
}

// 버섯 갓. y는 갓 밑동
function cap(
  s: Sprite,
  x: number,
  y: number,
  r: number,
  shell: Ramp,
  spot: string,
) {
  s.poly(
    [
      ...qpts([x - r, y], [x - r * 0.9, y - r * 1.3], [x, y - r * 1.2], 8),
      ...qpts([x, y - r * 1.2], [x + r * 0.9, y - r * 1.3], [x + r, y], 8),
    ],
    shell,
  )
  for (let dx = -r + 1; dx < r; dx++) s.set(x + dx, y, P.paper[2])
  for (const [dx, dy] of [
    [-0.45, -0.5],
    [0.2, -0.85],
    [0.5, -0.35],
  ])
    s.circle(x + dx * r, y + dy * r, Math.max(0.7, r * 0.15), spot)
}

function mushroom({ s, f, el }: DrawArgs, t: number) {
  if (t === 0) {
    s.tube(
      [
        [C, 88],
        [C + 1, 64],
        [C - 1, 44],
        [C, 30],
      ],
      1.1,
      P.wood,
    )
    cap(s, C, 30, 4, P.stone, P.paper[1])
    return
  }
  const top = t >= 3 ? 34 : 32
  shaft(s, top, t >= 2 ? P.darkwood : P.paleWood, {
    trim: t >= 3 ? P.silver : P.bronze,
    bands: t >= 2 ? [58] : [],
  })
  const shell = ramp(t >= 3 ? '#2fae9a' : '#3d9c7a')
  const spot = t >= 2 ? el.core : P.paper[3]
  // 갓 여러 개가 모여 자란다. 작은 갓을 먼저 그리고 큰 갓을 위에 덮는다
  const caps = [
    [C - 8, top + 10, 3.5],
    [C + 8, top + 16, 3.8],
    [C - 9, top + 24, 2.8],
    [C + 9, top + 4, 2.6],
  ].slice(0, [0, 0, 2, 4, 4][t])
  for (const [x, y, r] of caps) {
    s.tube(
      [
        [C, y + 4],
        [x, y],
      ],
      0.7,
      P.paleWood,
    )
    cap(s, x, y, r, shell, spot)
  }
  cap(s, C, top, 6 + t * 1.3, shell, spot)
  // 자루를 타고 내려가는 작은 버섯 (+16~)
  if (t >= 3)
    for (const [x, y, r] of [
      [C - 2.5, 50, 1.8],
      [C + 2.5, 62, 1.6],
      [C - 2.5, 72, 1.4],
    ])
      cap(s, x, y, r, shell, spot)
  // 흩날리는 포자 (+16~), 갓 위를 맴도는 포자 고리 (+20)
  if (t >= 3)
    for (const [x, y] of [
      [8, 14],
      [50, 8],
      [12, 36],
      [48, 30],
      [6, 56],
      [54, 50],
    ])
      f.circle(x, y, 1.2, ramp(el.glow))
  if (t === 4) {
    ellipse(f, C, top - (6 + t * 1.3) * 1.3 - 3, 14, 3, el.core, el.glow)
    for (const [x, y] of [
      [16, 4],
      [44, 2],
      [4, 30],
      [56, 22],
    ])
      f.circle(x, y, 1, el.core)
  }
}

// ===== 활 =====

const LONGBOW: BowShape[] = [
  { top: 14, bottom: 76, belly: 25, tipX: 36, nock: 9 },
  { top: 8, bottom: 82, belly: 24, tipX: 36, nock: 8 },
  { top: 5, bottom: 85, belly: 23, tipX: 36, nock: 7 },
  { top: 3, bottom: 87, belly: 22, tipX: 36, nock: 6 },
  { top: 2, bottom: 88, belly: 22, tipX: 36, nock: 6 },
]

function yeoman({ s, rnd }: DrawArgs, t: number) {
  const d = LONGBOW[t]
  const { mid } = bowFrame(s, d, t >= 2 ? P.paleWood : P.wood, {
    thick: 0.9 + t * 0.2,
    bend: 4,
    slack: t === 0,
  })
  if (t === 0) {
    crack(s, rnd, d.belly - 1, mid - 18, mid - 8, P.wood[0])
    arrow(s, d, mid, { crude: true, shaft: P.wood[3] })
    return
  }
  // 뿔로 감싼 활 끝 (+11~)
  if (t >= 2)
    for (const [y, dir] of [
      [d.top, -1],
      [d.bottom, 1],
    ])
      s.poly(
        [
          [d.tipX - 1.5, y - dir],
          [d.tipX + 1.5, y - dir],
          [d.tipX, y + dir * 2.5],
        ],
        t === 4 ? P.gold : P.bone,
      )
  bowGrip(s, d, mid, t >= 3 ? P.greenLeather : P.leather)
  if (t >= 3)
    for (const dy of [-6, 5])
      s.rect(d.belly - 2, mid + dy, 4.4, 1, t === 4 ? P.gold : P.bronze, 'vcyl')
  if (t === 4) s.circle(d.belly + 0.2, mid, 1.4, ramp('#2f6fe0'))
  arrow(s, d, mid, {
    head: t >= 2 ? P.steel : P.iron,
    fletch: t >= 3 ? P.redLeather : P.white,
  })
}

const HORSEBOW: BowShape[] = [
  { top: 26, bottom: 64, belly: 27, tipX: 37, nock: 11 },
  { top: 20, bottom: 70, belly: 24, tipX: 38, nock: 9 },
  { top: 16, bottom: 74, belly: 22, tipX: 38, nock: 8 },
  { top: 12, bottom: 78, belly: 21, tipX: 38, nock: 7 },
  { top: 12, bottom: 78, belly: 21, tipX: 38, nock: 7 },
]

function horsebow({ s, rnd }: DrawArgs, t: number) {
  const d = HORSEBOW[t]
  const { mid, upper, lower } = bowFrame(
    s,
    d,
    t === 0 ? P.bone : t === 1 ? P.wood : P.darkwood,
    { thick: 1 + t * 0.2, bend: 9, slack: t === 0 },
  )
  // 과녁 쪽으로 꺾인 활 끝
  for (const [y, dir] of [
    [d.top, -1],
    [d.bottom, 1],
  ])
    s.tube(
      qpts([d.tipX, y], [d.tipX, y + dir * 4], [d.tipX - 5, y + dir * 6], 8),
      0.9,
      t === 4 ? P.gold : P.bone,
    )
  if (t === 0) {
    crack(s, rnd, d.belly - 1, mid - 14, mid - 4, P.bone[0])
    arrow(s, d, mid, { crude: true, shaft: P.wood[3] })
    return
  }
  bowGrip(s, d, mid, t >= 2 ? P.redLeather : P.leather)
  // 손잡이에 매단 붉은 술 (+11~)
  if (t >= 2)
    s.tube(
      qpts(
        [d.belly - 1, mid + 4],
        [d.belly - 4, mid + 9],
        [d.belly - 2, mid + 14],
        6,
      ),
      0.9,
      P.red,
    )
  if (t >= 3)
    for (const pts of [upper, lower])
      for (const k of [6, 12])
        s.rect(
          pts[k][0] - 1.8,
          pts[k][1] - 0.7,
          3.6,
          1.4,
          t === 4 ? P.gold : P.bronze,
          'vcyl',
        )
  if (t === 4) s.circle(d.belly + 0.2, mid, 1.5, ramp('#d0243a'))
  arrow(s, d, mid, {
    head: t >= 2 ? P.steel : P.iron,
    fletch: t >= 3 ? P.redLeather : P.white,
  })
}

function bamboo({ s }: DrawArgs, t: number) {
  const d = [BOW[1], BOW[1], BOW[2], BOW[3], BOW[3]][t]
  const { mid, upper, lower } = bowFrame(s, d, P.bamboo, {
    thick: 0.8 + t * 0.25,
    slack: t === 0,
    string: t === 0 ? '#a08a5e' : undefined,
  })
  // 대나무 마디
  for (const pts of [upper, lower])
    for (let i = 3; i < pts.length - 1; i += 4)
      s.set(pts[i][0] - 0.5, pts[i][1], P.bamboo[0])
  if (t === 0) {
    arrow(s, d, mid, { crude: true, shaft: P.bamboo[3] })
    return
  }
  // 마디마다 감은 끈 (+11~) → 붉은 옻칠 띠 (+16~) → 금 띠 (+20)
  if (t >= 2)
    for (const pts of [upper, lower])
      for (const k of [5, 11])
        s.rect(
          pts[k][0] - 1.8,
          pts[k][1] - 0.7,
          3.6,
          1.4,
          [P.cord, P.cord, P.cord, P.red, P.gold][t],
          'vcyl',
        )
  bowGrip(s, d, mid, t >= 3 ? P.redLeather : P.cord)
  if (t === 4) s.circle(d.belly + 0.2, mid, 1.4, ramp('#1ed47e'))
  arrow(s, d, mid, {
    shaft: P.bamboo[3],
    head: t >= 2 ? P.steel : P.iron,
    fletch: t >= 3 ? P.white : P.paper,
  })
}

function icicle({ s, f, el, rnd }: DrawArgs, t: number) {
  const d = [BOW[1], BOW[2], BOW[2], BOW[3], BOW[3]][t]
  const { mid, upper, lower } = bowFrame(s, d, t === 0 ? P.wood : P.ice, {
    thick: 1 + t * 0.2,
    string: t >= 3 ? el.core : '#e8fbff',
  })
  if (t === 0) {
    // 활대에 낀 성에
    for (const pts of [upper, lower])
      for (const [x, y] of pts)
        if (rnd() < 0.4) s.set(x + (rnd() < 0.5 ? -1 : 1), y, '#e8f8ff')
    arrow(s, d, mid)
    return
  }
  // 활대에 매달린 고드름 (+11~)
  if (t >= 2) {
    for (const pts of [upper, lower]) {
      for (let i = 3; i < pts.length - 2; i += 3) {
        const [x, y] = pts[i]
        s.poly(
          [
            [x - 1.5, y],
            [x - 0.5, y + 4 + (i % 2) * 2],
            [x + 0.5, y],
          ],
          P.ice,
          'flat',
        )
      }
    }
  }
  bowGrip(s, d, mid, P.silver)
  if (t >= 2) s.circle(d.belly + 0.2, mid, 1.7, ramp('#6fe3ff'))
  if (t >= 3) {
    magicArrow(f, d, mid, el)
    for (const [x, y, rx, ry] of [
      [50, 10, 1.8, 4.5],
      [8, 22, 1.5, 3.5],
      [52, 66, 2, 5],
      [10, 74, 1.4, 3],
    ])
      diamond(f, x, y, rx, ry, P.ice, 'bevel')
  } else {
    arrow(s, d, mid, { head: P.ice, fletch: P.white })
  }
  // 활 둘레를 맴도는 눈 결정 (+20)
  if (t === 4)
    for (const [x, y, r] of [
      [48, 30, 6],
      [12, 52, 5],
    ])
      snowflake(f, x, y, r, P.ice)
}

function snowflake(f: Sprite, x: number, y: number, r: number, color: Ramp) {
  for (let i = 0; i < 6; i++) {
    const a = (i * 60 + 90) * DEG
    f.line(x, y, x + Math.cos(a) * r, y + Math.sin(a) * r, color[3])
    const mx = x + Math.cos(a) * r * 0.6
    const my = y + Math.sin(a) * r * 0.6
    for (const side of [-1, 1])
      f.line(
        mx,
        my,
        mx + Math.cos(a + side * 0.7) * r * 0.35,
        my + Math.sin(a + side * 0.7) * r * 0.35,
        color[4],
      )
  }
}

// ===== 단검 =====

function stiletto({ s, rnd }: DrawArgs, t: number) {
  if (t === 0) {
    blade(s, 'tapered', 44, 64, 1.1, P.rustIron)
    rust(s, rnd, 44, 64, 0.3)
    s.rect(C - 1.5, 64, 3, 1.5, P.iron, 'flat')
    s.poly(
      [
        [C - 1.8, 66],
        [C + 1.8, 66],
        [C + 2, 78],
        [C - 2, 78],
      ],
      P.wood,
    )
    return
  }
  const trim = [P.iron, P.iron, P.darkSteel, P.silver, P.gold][t]
  const gem = t === 4 ? '#d0243a' : '#9fb4cc'
  dagger(s, {
    blade: [
      'tapered',
      [0, 30, 22, 14, 10][t],
      61,
      1.3 + t * 0.15,
      COMMON_METAL[t],
    ],
    bladeOpt:
      t >= 2
        ? { fuller: true, core: t === 4 ? P.gold[3] : undefined }
        : undefined,
    guard: ['cross', 4 + t, trim],
    gem: t >= 3 ? gem : undefined,
    grip: [
      12 + Math.floor(t / 2),
      t >= 2 ? P.blackLeather : P.leather,
      t >= 2 ? { rings: trim } : undefined,
    ],
    pommel: [t >= 3 ? 'gem' : 'ball', trim, gem],
  })
}

function kris({ s, rnd }: DrawArgs, t: number) {
  const top = [42, 30, 22, 14, 10][t]
  const base = t === 0 ? 64 : 61
  const w = t === 0 ? 1.6 : 2.4 + t * 0.3
  blade(
    s,
    t === 0 ? 'straight' : 'wave',
    top,
    base,
    w,
    t === 0 ? P.rustIron : t === 1 ? P.iron : P.darkSteel,
  )
  if (t === 0) rust(s, rnd, top, base, 0.3)
  // 강철에 섞인 물결 무늬 (+11~), +20은 금
  if (t >= 2)
    for (let y = Math.ceil(top + w * 2 + 1); y < base - 1; y++)
      if (y % 3 === 0)
        s.set(
          C + Math.sin(y / 2.4) * (w - 1),
          y,
          t === 4 ? P.gold[3] : P.silver[3],
        )
  // 한쪽이 넓은 칼코등이와 앞으로 굽은 손잡이
  const trim = [P.iron, P.wood, P.bronze, P.bronze, P.gold][t]
  s.poly(
    [
      [C - 3, base],
      [C + 5 + t, base - 1],
      [C + 6 + t, base + 1.5],
      [C - 3, base + 2.5],
    ],
    trim,
  )
  s.poly(
    [
      [C - 1.8, base + 2.5],
      [C + 1.8, base + 2.5],
      [C + 2.2, base + 11],
      [C + 5, base + 14],
      [C + 3, base + 16],
      [C - 1, base + 13],
      [C - 2, base + 9],
    ],
    t >= 2 ? P.darkwood : P.wood,
  )
  if (t >= 3)
    s.rect(C - 2.2, base + 2.5, 4.4, 1.5, t === 4 ? P.gold : P.bronze, 'vcyl')
  if (t === 4) s.circle(C + 3.5, base + 14, 1.2, ramp('#d0243a'))
}

function parry({ s, rnd }: DrawArgs, t: number) {
  const trim = [P.iron, P.iron, P.steel, P.silver, P.gold][t]
  const gem = t === 4 ? '#d0243a' : '#9fb4cc'
  const top = [42, 32, 26, 20, 16][t]
  const base = 61
  blade(
    s,
    t === 0 ? 'straight' : 'tapered',
    top,
    base,
    2 + t * 0.2,
    COMMON_METAL[t],
    t >= 2
      ? { fuller: true, core: t === 4 ? P.gold[3] : undefined }
      : undefined,
  )
  if (t === 0) {
    rust(s, rnd, top, base, 0.3)
    chip(s, rnd, top + 2, base - 2, 2)
  }
  // 손을 덮는 세모난 막이 (+11~). +16부터 상대 칼끝을 거는 구멍을 뚫었다
  if (t >= 2) {
    s.poly(
      [
        [C - 6 - t, base + 0.5],
        [C + 6 + t, base + 0.5],
        [C + 3, base - 5 - t],
        [C - 3, base - 5 - t],
      ],
      trim,
    )
    if (t >= 3)
      for (const dx of [-5, 5])
        for (const dy of [2, 3]) s.erase(C + dx, base - dy)
  }
  guard(s, t >= 3 ? 'curl' : t === 0 ? 'bar' : 'cross', base, 5 + t * 1.5, trim)
  if (t === 1) s.ring(C + 4, base + 1, 2.4, 1, trim)
  if (t >= 3) gemSeat(s, base - 3, 2.5, trim, gem)
  grip(
    s,
    base + 3,
    base + 15,
    t === 0 ? P.cord : P.leather,
    t >= 2 ? { rings: trim } : {},
  )
  pommel(s, t >= 3 ? 'gem' : 'ball', base + 15, trim, gem)
}

// 풍뎅이: 둥근 등딱지, 머리, 다리 여섯
function scarab(s: Sprite, x: number, y: number, k: number, shell: Ramp) {
  for (const side of [-1, 1])
    for (const dy of [-1, 1, 3])
      s.line(
        x + side * 1.5 * k,
        y + dy * k,
        x + side * 3.5 * k,
        y + (dy + 1) * k,
        P.eclipse[2],
      )
  s.circle(x, y + k, 2.6 * k, shell)
  s.line(x, y - k, x, y + 3.4 * k, shell[0])
  s.circle(x, y - 2.4 * k, 1.3 * k, P.eclipse)
}

function scarabDagger({ s, f, el, rnd }: DrawArgs, t: number) {
  const top = [42, 30, 22, 14, 10][t]
  const base = t === 0 ? 63 : 61
  // 풍뎅이가 등 뒤로 굴리는 해 (+20)
  if (t === 4) sunRays(s, base, 22, 11, P.gold)
  blade(
    s,
    t === 0 ? 'straight' : t >= 3 ? 'broad' : 'leaf',
    top,
    base,
    2 + t * 0.4,
    [P.bronze, P.bronze, P.dawn, P.dawn, P.lightCore][t],
    t >= 2 ? { fuller: true, core: t >= 3 ? el.core : P.gold[1] } : undefined,
  )
  if (t === 0) rust(s, rnd, top, base, 0.25)
  // 날개를 펼친 풍뎅이 칼코등이 (+16~)
  if (t >= 3)
    sym(
      s,
      [
        [C + 2, base],
        [C + 8 + t, base - 4],
        [C + 11 + t, base - 2],
        [C + 6, base + 2.5],
      ],
      P.gold,
    )
  guard(s, 'bar', base, t === 0 ? 3.5 : 4 + t, t === 0 ? P.bronze : P.gold)
  grip(
    s,
    base + 3,
    base + 14,
    t === 0 ? P.cord : P.blueLeather,
    t >= 2 ? { rings: P.gold } : {},
  )
  // 손잡이 끝의 풍뎅이
  if (t === 0) pommel(s, 'ball', base + 14, P.bronze)
  else
    scarab(
      s,
      C,
      base + 17,
      0.9 + t * 0.15,
      ramp(t >= 2 ? '#2fb7a0' : '#3d6a4a'),
    )
  // 떠다니는 금모래 (+16~)
  if (t >= 3)
    for (const [x, y] of [
      [10, 20],
      [50, 14],
      [8, 44],
      [52, 40],
      [14, 66],
      [48, 70],
    ])
      diamond(f, x, y, 1, 1, P.gold, 'flat')
}

// ===== 추가 에픽 =====

// 사슴뿔 한 가닥. 끝 좌표를 돌려준다
function antler(
  s: Sprite,
  x: number,
  y: number,
  dir: number,
  k: number,
  r: Ramp,
) {
  const beam = qpts(
    [x, y],
    [x + dir * 6 * k, y - 4 * k],
    [x + dir * 5 * k, y - 14 * k],
    10,
  )
  s.tube(beam, (q) => 1.4 - q * 0.8, r)
  for (const i of [3, 6, 9]) {
    const [bx, by] = beam[i]
    s.tube(
      [
        [bx, by],
        [bx + dir * (2 + i * 0.25) * k, by - 3 * k],
      ],
      0.6,
      r,
    )
  }
  return beam[beam.length - 1]
}

function stag({ s, f, el }: DrawArgs, t: number) {
  if (t === 0) {
    // 막대에 사슴뿔 조각을 묶었다
    s.tube(qpts([C, 86], [C - 1.5, 62], [C, 34], 12), 1.4, P.wood)
    antler(s, C + 1, 44, 1, 1, P.bone)
    cordWrap(s, 38, 46, 2)
    return
  }
  const top = [0, 26, 18, 12, 10][t]
  haft(s, top, 87, t >= 2 ? P.darkwood : P.wood, {
    wrap: t >= 2 ? P.greenLeather : P.leather,
    rings: t >= 2 ? P.bronze : undefined,
    cap: t >= 3 ? P.gold : undefined,
    capGem: t >= 3 ? '#3fd64b' : undefined,
  })
  // 머리 위로 솟는 사슴뿔 (+11~)
  if (t >= 2)
    for (const side of [-1, 1])
      antler(
        s,
        C + side * 2,
        top + 4,
        side,
        0.6 + Math.min(t, 3) * 0.15,
        P.bone,
      )
  // 뿔을 깎아 만든 날: 외날(+6~10) → 양날(+11~)
  const cfg = {
    nt: top + 8,
    nb: top + 22 + t * 2,
    ht: top + 2,
    hb: top + 30 + t * 3,
    reach: 8 + t * 2.5,
    bulge: 4 + t,
  }
  for (const side of t >= 2 ? [1, -1] : [1])
    moonBlade(s, side, cfg, P.bone, {
      edge: t >= 2 ? el.core : P.iron[4],
      band: t >= 3 ? P.leaf : undefined,
    })
  socket(s, top + 2, top + 26 + t * 2, t >= 2 ? P.bronze : P.leather)
  if (t >= 2) s.circle(C, top + 14, 1.8 + t * 0.2, ramp('#3fd64b'))
  if (t >= 3)
    for (const [x, y, a] of [
      [10, 12, -40],
      [50, 8, 200],
      [8, 40, -20],
      [52, 36, 210],
      [12, 62, -60],
    ])
      leafAt(f, x, y, a, 5, P.leaf)
  // 왕관처럼 커진 뿔과 뿔 끝에 맺힌 숲의 빛 (+20)
  if (t === 4) {
    for (const side of [-1, 1]) {
      const [tx, ty] = antler(f, C + side * 7, top + 8, side, 1.1, P.bone)
      f.circle(tx, ty, 1.6, ramp(el.glow))
    }
  }
}

function hourglass({ s, f, el }: DrawArgs, t: number) {
  const frame = [P.wood, P.bronze, P.gold, P.gold, P.gold][t]
  const cy = [26, 20, 18, 18, 18][t]
  const h = 6 + Math.min(t, 3) * 1.2
  const w = 4 + Math.min(t, 3) * 0.8
  const sand = ramp('#e8c46a')
  if (t === 0)
    s.tube(
      [
        [C, 88],
        [C + 1, 64],
        [C - 1, 44],
        [C, cy + h],
      ],
      1.1,
      P.wood,
    )
  else
    shaft(s, cy + h + 1.5, t >= 2 ? P.night : P.darkwood, {
      trim: frame,
      bands: t >= 2 ? [52, 72] : [],
    })
  // 모래시계 뒤의 시계 고리와 눈금 (+11~)
  if (t >= 2) {
    s.ring(C, cy, h + 6, 1.2, frame)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2
      s.set(C + Math.cos(a) * (h + 3.5), cy + Math.sin(a) * (h + 3.5), frame[4])
    }
  }
  // 시계 바늘 같은 날개 (+16~)
  if (t >= 3)
    sym(
      s,
      [
        [C + w + 1.5, cy - 2],
        [C + w + 9, cy - 8],
        [C + w + 6, cy - 1],
        [C + w + 9, cy + 2],
        [C + w + 1.5, cy + 2],
      ],
      P.white,
    )
  // 유리 두 칸과 위아래 받침, 양옆 기둥
  const glass = ['#4a6070', '#8fb8cc', '#c9e8f4', '#eef9ff', '#ffffff']
  s.poly(
    [
      [C - w, cy - h],
      [C + w, cy - h],
      [C + 0.7, cy],
      [C - 0.7, cy],
    ],
    glass,
    'flat',
  )
  s.poly(
    [
      [C - 0.7, cy],
      [C + 0.7, cy],
      [C + w, cy + h],
      [C - w, cy + h],
    ],
    glass,
    'flat',
  )
  if (t === 0) {
    // 깨진 유리와 쏟아진 모래
    s.line(C - w + 1, cy - h + 1, C + 1, cy - 2, glass[0])
    s.poly(
      [
        [C - w + 1, cy + h],
        [C + w - 1, cy + h],
        [C, cy + h - 3],
      ],
      sand,
    )
    for (const [x, y] of [
      [C + w + 2, cy + h + 3],
      [C + w + 3, cy + h + 6],
      [C - w - 2, cy + h + 5],
    ])
      s.set(x, y, sand[3])
  } else {
    s.poly(
      [
        [C - w * 0.45, cy - h * 0.4],
        [C + w * 0.45, cy - h * 0.4],
        [C, cy],
      ],
      sand,
    )
    s.poly(
      [
        [C - w * 0.85, cy + h],
        [C + w * 0.85, cy + h],
        [C, cy + h * 0.35],
      ],
      sand,
    )
    s.line(C, cy, C, cy + h * 0.4, t >= 2 ? el.core : sand[3])
  }
  s.rect(C - w - 1.5, cy - h - 1.5, w * 2 + 3, 1.6, frame, 'vcyl')
  s.rect(C - w - 1.5, cy + h, w * 2 + 3, 1.6, frame, 'vcyl')
  for (const side of [-1, 1])
    s.rect(C + side * (w + 1) - 0.5, cy - h, 1, h * 2, frame, 'flat')
  // 떠다니는 모래 알갱이 (+16~)
  if (t >= 3)
    for (const [x, y] of [
      [8, 10],
      [52, 14],
      [10, 36],
      [50, 40],
      [14, 60],
      [46, 64],
    ])
      diamond(f, x, y, 1.1, 1.1, sand, 'flat')
  // 거꾸로 위로 흐르는 모래와 둘레를 도는 시간의 고리 (+20)
  if (t === 4) {
    for (let y = cy - h - 2; y > 1; y--)
      f.set(C + Math.sin(y / 2) * 1.2, y, y % 2 ? sand[3] : el.core)
    ellipse(f, C, cy, 18, 4, el.core, el.alt ?? el.glow)
  }
}

// 활대를 따라 돋은 깃털. pts는 활대 점, dir은 위(-1)·아래(1)
function featherFan(
  s: Sprite,
  pts: Point[],
  dir: number,
  colors: Ramp[],
  size: number,
) {
  for (let i = 2; i < pts.length - 1; i += 2) {
    const [x, y] = pts[i]
    const len = size + (pts.length - i) * 0.3
    s.poly(
      [
        [x, y - 1],
        [x - len, y + dir * len * 0.5 - 1],
        [x - len + 2, y + dir * len * 0.5 + 1.5],
        [x, y + 1],
      ],
      colors[(i / 2) % colors.length],
    )
  }
}

function phoenix({ s, f, el }: DrawArgs, t: number) {
  const d = [BOW[1], BOW[2], BOW[2], BOW[3], BOW[3]][t]
  const limb = [P.eclipse, P.red, P.red, P.gold, P.gold][t]
  const { mid, upper, lower } = bowFrame(s, d, limb, {
    thick: 1 + t * 0.2,
    slack: t === 0,
    string: t >= 3 ? el.core : undefined,
  })
  if (t === 0) {
    // 타다 남은 활에 매달린 깃털 하나
    hangFeather(s, d.tipX - 4, mid - 6, 12, ramp('#c0582a'))
    return
  }
  const fire = [ramp('#ff2238'), ramp('#ff7a1a'), ramp('#ffd23a')]
  // 활 끝에 매단 붉은 깃(+6~10) → 활대를 따라 돋은 불꽃 깃털(+11~)
  if (t === 1)
    for (const [y, dir] of [
      [d.top, 1],
      [d.bottom, -1],
    ])
      hangFeather(s, d.tipX - 1, dir > 0 ? y + 1 : y - 10, 8, P.red)
  if (t >= 2)
    for (const [pts, dir] of [
      [upper, -1],
      [lower, 1],
    ] as [Point[], number][])
      featherFan(s, pts, dir, fire, t >= 3 ? 6 : 4)
  bowGrip(s, d, mid, t >= 3 ? P.redLeather : P.leather)
  if (t >= 2) s.circle(d.belly + 0.2, mid, 1.8, ramp('#ff7a1a'))
  if (t >= 3) {
    magicArrow(f, d, mid, el)
    for (const [x, y] of [
      [8, 12],
      [52, 18],
      [10, 76],
      [50, 70],
    ])
      flame(f, x, y, 1)
  } else {
    arrow(s, d, mid, { head: P.steel, fletch: P.red })
  }
  // 활 끝마다 솟는 불꽃 볏과 화살을 따라 남는 불길 (+20)
  if (t === 4) {
    for (const [y, dir] of [
      [d.top, -1],
      [d.bottom, 1],
    ])
      for (let i = 0; i < 3; i++)
        flame(f, d.tipX - 2 + i * 3, y + dir * (2 + i), 1 + (i % 2) * 0.4)
    for (let x = d.nock + 6; x < d.belly - 2; x += 3)
      flame(f, x, Math.round(mid) - 2, 0.6)
  }
}

function starfall({ s, f, el, rnd }: DrawArgs, t: number) {
  if (t === 0) {
    // 막대에 묶은 운석 조각
    s.poly(
      [
        [C - 2, 66],
        [C + 2, 66],
        [C + 2.5, 82],
        [C - 2.5, 82],
      ],
      P.wood,
    )
    s.poly(
      [
        [C - 4, 52],
        [C - 1, 46],
        [C + 4, 48],
        [C + 5, 56],
        [C + 1, 62],
        [C - 3, 60],
      ],
      P.obsidian,
    )
    for (const [x, y] of [
      [C - 1, 51],
      [C + 2, 55],
      [C, 58],
    ])
      s.set(x, y, P.night[4])
    cordWrap(s, 61, 67)
    return
  }
  const top = [0, 32, 22, 14, 10][t]
  const base = 61
  const w = 2.4 + t * 0.4
  blade(
    s,
    ['drop', 'drop', 'tapered', 'leaf', 'leaf'][t],
    top,
    base,
    w,
    t >= 2 ? P.night : P.darkSteel,
    t >= 2 ? { fuller: true, core: t >= 3 ? el.core : el.glow } : undefined,
  )
  // 운철에 박힌 별빛
  for (let y = top + 3; y < base - 1; y++)
    for (let x = -w; x <= w; x++)
      if (s.get(C + x, y) && rnd() < 0.06 + t * 0.02)
        s.set(C + x, y, t >= 2 ? '#ffffff' : P.night[4])
  // 칼코등이: 막대(+6~10) → 물결(+11~15) → 별(+16~)
  if (t >= 3) {
    s.poly(star(C, base + 1.5, 6 + t * 0.5), P.gold)
    s.circle(C, base + 1.5, 1.8, ramp('#5d6cff'))
  } else {
    guard(
      s,
      t === 2 ? 'wave' : 'bar',
      base,
      4 + t * 1.5,
      t === 2 ? P.silver : P.iron,
    )
    if (t === 2) gemSeat(s, base, 2.5, P.silver, '#5d6cff')
  }
  grip(
    s,
    base + 3,
    base + 15,
    P.blueLeather,
    t >= 2 ? { rings: t >= 3 ? P.gold : P.silver } : {},
  )
  pommel(
    s,
    t >= 2 ? 'gem' : 'ball',
    base + 15,
    t >= 3 ? P.gold : P.silver,
    '#5d6cff',
  )
  // 떠다니는 작은 별 (+16~)
  if (t >= 3)
    for (const [x, y] of [
      [10, 14],
      [50, 22],
      [8, 44],
      [52, 50],
    ])
      f.poly(star(x, y, 2.4), P.white)
  // 칼끝으로 떨어지는 별똥별과 별자리 선 (+20)
  if (t === 4) {
    const tail = qpts([56, 2], [44, 4], [C + 3, top - 1], 14)
    f.tube(tail, (k) => 0.4 + k * 1.4, ramp(el.glow))
    f.poly(star(C + 3, top - 1, 3.5), P.white)
    for (const [[x1, y1], [x2, y2]] of [
      [
        [6, 64],
        [12, 58],
      ],
      [
        [12, 58],
        [8, 50],
      ],
      [
        [48, 66],
        [54, 60],
      ],
    ])
      f.line(x1, y1, x2, y2, el.glow)
  }
}
