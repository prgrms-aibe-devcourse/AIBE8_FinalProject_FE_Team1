import { useSyncExternalStore } from 'react'

// 로그인한 회원이 바뀐 횟수 (#207). 대장간 화면은 이 값이 바뀌면 처음부터 다시 받는다.
// 화면을 열어 둔 채 로그인하거나 로그아웃·다른 계정으로 바꾸면, 이전 회원의 골드·무기가 남지 않게 한다.
// 도메인끼리는 서로 import하지 않아서(member → game) 회원이 바뀐 것은 Workbench가 resetForgeSession으로 알려 준다
let generation = 0
const listeners = new Set<() => void>()

// 로그인한 회원이 바뀌면 부른다 (Workbench, 오목의 resetOmokBattle과 같은 자리)
export function resetForgeSession() {
  generation++
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

// [React] useSyncExternalStore: React 밖의 값(generation)을 읽고, 바뀌면 이 훅을 쓰는 화면을 다시 그린다
export function useForgeSession() {
  return useSyncExternalStore(subscribe, () => generation)
}
