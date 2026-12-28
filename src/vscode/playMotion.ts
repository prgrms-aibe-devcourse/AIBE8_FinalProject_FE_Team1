// 요소 하나에 한 번 재생하는 움직임 (Web Animations API: element.animate). 강화 버튼과 결투가 같이 쓴다
export type Motion = {
  keyframes: Keyframe[]
  options: KeyframeAnimationOptions
}

// 좌우로 흔들림
export const SHAKE: Keyframe[] = [
  { transform: 'translateX(0)' },
  { transform: 'translateX(-6px)' },
  { transform: 'translateX(6px)' },
  { transform: 'translateX(-6px)' },
  { transform: 'translateX(6px)' },
  { transform: 'translateX(0)' },
]

// 움직임을 줄이라고 컴퓨터에 설정한 사람인지
export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// 움직임을 줄이라고 설정한 사람에게는 재생하지 않는다
export function play(element: HTMLElement | null, motion: Motion) {
  if (element === null || prefersReducedMotion()) {
    return
  }
  element.animate(motion.keyframes, motion.options)
}
