import { useEffect, useState } from 'react'

// 브라우저 저장소(localStorage)에 넣을 때 다른 사이트 값과 섞이지 않게 붙이는 앞부분
const STORAGE_PREFIX = 'readme.'

// useState와 같지만, 값을 브라우저에 저장해 두고 새로고침해도 다시 불러온다 (#72, 와이어프레임 P-09)
// isValid: 저장된 값이 지금 코드에서 쓸 수 있는 값인지. 아니면(예전 형식, 누가 고친 값) 처음 값을 쓴다
// [React] 훅 안에서 useState·useEffect를 같이 쓰면, 이 훅을 부른 컴포넌트가 그 상태를 가진다
export function useStoredState<T>(
  key: string,
  initialValue: T | (() => T),
  isValid: (value: unknown) => value is T,
) {
  const storageKey = STORAGE_PREFIX + key
  const [value, setValue] = useState<T>(() => {
    const storedValue = readStoredValue(storageKey)
    if (isValid(storedValue)) {
      return storedValue
    }
    return initialValue instanceof Function ? initialValue() : initialValue
  })

  // [React] useEffect: 값이 바뀔 때마다 브라우저에 저장한다
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(value))
    } catch {
      // 시크릿 창 등 저장소를 쓸 수 없으면 저장하지 않고 화면은 그대로 쓴다
    }
  }, [storageKey, value])

  return [value, setValue] as const
}

function readStoredValue(storageKey: string): unknown {
  try {
    const storedText = localStorage.getItem(storageKey)
    return storedText === null ? undefined : JSON.parse(storedText)
  } catch {
    return undefined
  }
}

export function isBoolean(value: unknown): value is boolean {
  return typeof value === 'boolean'
}

export function isString(value: unknown): value is string {
  return typeof value === 'string'
}

export function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

// 정해진 글자 중 하나인지 확인하는 함수를 만든다. 예) isOneOf(['hold', 'toggle'])
export function isOneOf<T extends string>(options: readonly T[]) {
  return (value: unknown): value is T =>
    typeof value === 'string' && (options as readonly string[]).includes(value)
}
