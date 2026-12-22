// 작은 격자에 점을 찍어 무기를 도트 그림으로 그린다.
// 그림 좌표는 늘 가로 60 × 세로 90이다. zoom을 주면 격자를 그만큼 키우고 세로로 늘려 그린다.
// 카드 크기는 같으므로 길이는 그대로이고 폭과 장식만 작아 보인다 (카메라를 뒤로 뺀 효과).
// 다 그린 뒤 비어 있는 바깥 칸에 1칸짜리 외곽선을 두르고, 캔버스 그림(data URL)으로 바꾼다.

export const W = 60
export const H = 90
export const C = 30 // 가운데 x
const OUTLINE = '#120d17'

// 색 단계 5개: [가장 어두움, 어두움, 중간, 밝음, 하이라이트]
export type Ramp = readonly string[]
// 그림 좌표 한 점 [x, y]
export type Point = readonly number[]
// 칠하는 방법. cyl: 원기둥처럼 가운데가 밝다, bevel: 칼날, vcyl: 위가 밝다, flat: 한 색
export type ShadeMode = 'cyl' | 'bevel' | 'vcyl' | 'flat'
// 굵기. 숫자거나, 곡선 위치(0~1)에 따라 굵기를 돌려주는 함수
type Width = number | ((k: number) => number)

// ramp: [가장 어두움, 어두움, 중간, 밝음, 하이라이트]
export class Sprite {
  readonly w: number
  readonly h: number
  readonly ox: number
  readonly sy: number
  readonly px: (string | null)[]

  constructor(zoom = 1) {
    this.w = Math.round(W * zoom)
    this.h = Math.round(H * zoom)
    this.ox = (this.w - W) / 2
    this.sy = this.h / H
    this.px = new Array(this.w * this.h).fill(null)
  }

  // 그림 좌표 → 격자 좌표
  mx(x: number) {
    return x + this.ox
  }

  my(y: number) {
    return y * this.sy
  }

  // 그림 좌표 한 칸이 세로로 늘어나도 빈틈이 없게 덮는다
  set(x: number, y: number, color: string) {
    const y0 = Math.floor(this.my(y))
    const y1 = Math.max(y0 + 1, Math.floor(this.my(Math.floor(y) + 1)))
    for (let iy = y0; iy < y1; iy++) this.put(this.mx(x), iy, color)
  }

  erase(x: number, y: number) {
    const y0 = Math.floor(this.my(y))
    const y1 = Math.max(y0 + 1, Math.floor(this.my(Math.floor(y) + 1)))
    for (let iy = y0; iy < y1; iy++) this.put(this.mx(x), iy, null, true)
  }

  get(x: number, y: number) {
    return this.at(Math.floor(this.mx(x)), Math.floor(this.my(y)))
  }

  put(x: number, y: number, color: string | null, erase = false) {
    const ix = Math.floor(x)
    const iy = Math.floor(y)
    if ((!color && !erase) || ix < 0 || iy < 0 || ix >= this.w || iy >= this.h)
      return
    this.px[iy * this.w + ix] = color ?? null
  }

  at(x: number, y: number) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null
    return this.px[y * this.w + x]
  }

  isEmpty() {
    return this.px.every((p) => p === null)
  }

  // 다각형 채우기. mode에 따라 줄마다 왼쪽은 밝게, 오른쪽은 어둡게 칠한다
  poly(pts: readonly Point[], ramp: Ramp | string, mode: ShadeMode = 'cyl') {
    const mapped = pts.map(([x, y]) => [this.mx(x), this.my(y)])
    const ys = mapped.map((p) => p[1])
    const top = Math.min(...ys)
    const bottom = Math.max(...ys)
    for (let y = Math.floor(top); y < Math.ceil(bottom); y++) {
      const sy = y + 0.5
      const xs: number[] = []
      for (let i = 0; i < mapped.length; i++) {
        const [ax, ay] = mapped[i]
        const [bx, by] = mapped[(i + 1) % mapped.length]
        if ((ay <= sy && by > sy) || (by <= sy && ay > sy))
          xs.push(ax + ((sy - ay) * (bx - ax)) / (by - ay))
      }
      xs.sort((a, b) => a - b)
      for (let k = 0; k + 1 < xs.length; k += 2) {
        let s = Math.ceil(xs[k] - 0.5)
        let e = Math.floor(xs[k + 1] - 0.5)
        if (e < s) s = e = Math.floor((xs[k] + xs[k + 1]) / 2)
        const ty = (sy - top) / Math.max(1, bottom - top)
        for (let x = s; x <= e; x++)
          this.put(x, y, shadeAt(ramp, x - s, e - s + 1, ty, mode))
      }
    }
  }

  rect(
    x: number,
    y: number,
    w: number,
    h: number,
    ramp: Ramp | string,
    mode: ShadeMode = 'cyl',
  ) {
    this.poly(
      [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
      ],
      ramp,
      mode,
    )
  }

  // 공처럼 왼쪽 위에서 빛을 받는 원. 중심만 옮기고 반지름은 그대로라 늘려 그려도 둥글다
  circle(cx: number, cy: number, r: number, ramp: Ramp | string) {
    const X = this.mx(cx)
    const Y = this.my(cy)
    for (let y = Math.floor(Y - r); y <= Math.ceil(Y + r); y++) {
      for (let x = Math.floor(X - r); x <= Math.ceil(X + r); x++) {
        const dx = (x + 0.5 - X) / r
        const dy = (y + 0.5 - Y) / r
        if (dx * dx + dy * dy > 1) continue
        const light = -(dx * 0.6 + dy * 0.8)
        this.put(
          x,
          y,
          typeof ramp === 'string'
            ? ramp
            : light > 0.55
              ? ramp[4]
              : light > 0.1
                ? ramp[3]
                : light > -0.35
                  ? ramp[2]
                  : ramp[1],
        )
      }
    }
  }

  // 고리. from~to는 각도(도), 0이 오른쪽, 90이 아래
  ring(
    cx: number,
    cy: number,
    r: number,
    thick: number,
    ramp: Ramp | string,
    from = 0,
    to = 360,
  ) {
    const X = this.mx(cx)
    const Y = this.my(cy)
    for (let y = Math.floor(Y - r - 1); y <= Math.ceil(Y + r + 1); y++) {
      for (let x = Math.floor(X - r - 1); x <= Math.ceil(X + r + 1); x++) {
        const dx = x + 0.5 - X
        const dy = y + 0.5 - Y
        const d = Math.hypot(dx, dy)
        if (d > r || d < r - thick) continue
        let a = (Math.atan2(dy, dx) * 180) / Math.PI
        if (a < 0) a += 360
        const inRange = from <= to ? a >= from && a <= to : a >= from || a <= to
        if (!inRange) continue
        const light = -(dx * 0.6 + dy * 0.8) / r
        const outer = d > r - thick / 2
        this.put(
          x,
          y,
          typeof ramp === 'string'
            ? ramp
            : light > 0.4
              ? ramp[4]
              : light > 0
                ? ramp[3]
                : outer
                  ? ramp[2]
                  : ramp[1],
        )
      }
    }
  }

  line(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    color: string,
    thick = 1,
  ) {
    const [X0, Y0, X1, Y1] = [
      this.mx(x0),
      this.my(y0),
      this.mx(x1),
      this.my(y1),
    ]
    const n = Math.max(
      1,
      Math.ceil(Math.max(Math.abs(X1 - X0), Math.abs(Y1 - Y0)) * 2),
    )
    for (let i = 0; i <= n; i++) {
      const x = X0 + ((X1 - X0) * i) / n
      const y = Y0 + ((Y1 - Y0) * i) / n
      for (let dy = 0; dy < thick; dy++)
        for (let dx = 0; dx < thick; dx++)
          this.put(x + dx - (thick - 1) / 2, y + dy - (thick - 1) / 2, color)
    }
  }

  // 굵기가 변하는 곡선 (활대, 나뭇가지). 굵기는 늘리지 않는다
  tube(pts: readonly Point[], width: Width, ramp: Ramp) {
    const samples = resample(
      pts.map(([x, y]): Point => [this.mx(x), this.my(y)]),
      0.5,
    )
    samples.forEach(([x, y], i) => {
      const w =
        typeof width === 'function' ? width(i / (samples.length - 1)) : width
      for (let yy = Math.floor(y - w); yy <= Math.ceil(y + w); yy++) {
        for (let xx = Math.floor(x - w); xx <= Math.ceil(x + w); xx++) {
          const dx = xx + 0.5 - x
          const dy = yy + 0.5 - y
          if (dx * dx + dy * dy > w * w) continue
          const light = -(dx * 0.8 + dy * 0.6) / Math.max(w, 0.8)
          this.put(
            xx,
            yy,
            light > 0.45 ? ramp[3] : light > -0.3 ? ramp[2] : ramp[1],
          )
        }
      }
    })
    samples.forEach(([x, y], i) => {
      const w =
        typeof width === 'function' ? width(i / (samples.length - 1)) : width
      if (w >= 1.4) this.put(x - w * 0.45, y - w * 0.3, ramp[4])
    })
  }

  // 빈 칸 중 상하좌우에 그림이 있는 칸에 외곽선
  outline(color = OUTLINE) {
    const add: number[] = []
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.px[y * this.w + x]) continue
        if (
          this.at(x - 1, y) ||
          this.at(x + 1, y) ||
          this.at(x, y - 1) ||
          this.at(x, y + 1)
        )
          add.push(y * this.w + x)
      }
    }
    for (const i of add) this.px[i] = color
    return this
  }

  toDataURL() {
    const canvas = document.createElement('canvas')
    canvas.width = this.w
    canvas.height = this.h
    const g = canvas.getContext('2d')
    if (g === null) {
      throw new Error('캔버스 2D를 쓸 수 없어 무기 그림을 그리지 못했습니다')
    }
    const img = g.createImageData(this.w, this.h)
    this.px.forEach((c, i) => {
      if (!c) return
      const [r, gg, b] = rgb(c)
      img.data.set([r, gg, b, 255], i * 4)
    })
    g.putImageData(img, 0, 0)
    return canvas.toDataURL()
  }
}

function shadeAt(
  ramp: Ramp | string,
  i: number,
  n: number,
  ty: number,
  mode: ShadeMode,
) {
  if (typeof ramp === 'string') return ramp
  if (mode === 'flat') return ramp[2]
  if (mode === 'vcyl')
    return ty < 0.25
      ? ramp[4]
      : ty < 0.5
        ? ramp[3]
        : ty < 0.8
          ? ramp[2]
          : ramp[1]
  if (n === 1) return ramp[3]
  if (n === 2) return i === 0 ? ramp[3] : ramp[1]
  if (n === 3) return [ramp[3], ramp[2], ramp[1]][i]
  const t = i / (n - 1)
  if (mode === 'bevel') {
    // 칼날: 왼쪽 면은 밝고 가운데 등줄기에서 꺾여 오른쪽 면은 어둡다
    if (i === 0) return ramp[4]
    if (t < 0.5) return t > 0.38 ? ramp[4] : ramp[3]
    return t < 0.9 ? ramp[2] : ramp[1]
  }
  return t < 0.15
    ? ramp[2]
    : t < 0.35
      ? ramp[3]
      : t < 0.5
        ? ramp[4]
        : t < 0.8
          ? ramp[2]
          : ramp[1]
}

// 2차 베지어를 점 목록으로
export function qpts(p0: Point, p1: Point, p2: Point, n = 10): Point[] {
  const out: Point[] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const a = (1 - t) * (1 - t)
    const b = 2 * (1 - t) * t
    const c = t * t
    out.push([
      a * p0[0] + b * p1[0] + c * p2[0],
      a * p0[1] + b * p1[1] + c * p2[1],
    ])
  }
  return out
}

export function mirror(pts: readonly Point[]): Point[] {
  return pts.map(([x, y]): Point => [2 * C - x, y]).reverse()
}

function resample(pts: readonly Point[], step: number): Point[] {
  const out: Point[] = []
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i]
    const [bx, by] = pts[i + 1]
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / step))
    for (let k = 0; k < n; k++)
      out.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n])
  }
  out.push(pts[pts.length - 1])
  return out
}

const rgbCache = new Map<string, [number, number, number]>()
function rgb(hex: string): [number, number, number] {
  const cached = rgbCache.get(hex)
  if (cached !== undefined) {
    return cached
  }
  const n = parseInt(hex.slice(1), 16)
  const value: [number, number, number] = [n >> 16, (n >> 8) & 255, n & 255]
  rgbCache.set(hex, value)
  return value
}

export function ramp(hex: string): Ramp {
  return [
    shade(hex, -0.72),
    shade(hex, -0.42),
    hex,
    shade(hex, 0.4),
    shade(hex, 0.8),
  ]
}

export function shade(hex: string, amount: number) {
  const [r, g, b] = rgb(hex)
  const target = amount < 0 ? 0 : 255
  const p = Math.abs(amount)
  const mix = (c: number) => Math.round((target - c) * p + c)
  return `#${((1 << 24) + (mix(r) << 16) + (mix(g) << 8) + mix(b)).toString(16).slice(1)}`
}
