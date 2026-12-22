import { useEffect, useState } from 'react'

// Z 키로 뉴스를 보는 방법 (와이어프레임 P-02, UI-15)
// - hold(누르고 있기, 기본): Z를 누르고 있는 동안만 뉴스, 떼면 바로 위장 코드
// - toggle(켜고 끄기, 보스키): Z를 한 번 누르면 뉴스가 보이는 상태로, 다시 누르면 위장 코드로.
//   켜 둔 상태는 다른 파일로 옮겨도 그대로라, 검색으로 이동해도 뉴스가 바로 보인다
export const REVEAL_MODES = ['hold', 'toggle'] as const
export type RevealMode = (typeof REVEAL_MODES)[number]

// 뉴스 파일에서 지금 뉴스를 보여줘야 하는지 알려 주는 훅.
// isEnabled: 지금 보고 있는 탭이 뉴스 파일일 때만 true. 다른 파일에서는 Z가 평소처럼 글자로 입력된다
// [React] 훅: 이름이 use로 시작하는 함수. 컴포넌트(Workbench) 안에서 불러 상태를 함께 쓴다
export function useRevealKey(isEnabled: boolean, mode: RevealMode): boolean {
  // [React] useState: 값이 바뀌면 화면을 다시 그려 위장 코드 ↔ 뉴스가 바뀐다
  // hold 모드: Z를 누르고 있는지
  const [isHeld, setIsHeld] = useState(false)
  // toggle 모드: 뉴스를 켜 둔 상태인지 (파일을 옮겨도 유지)
  const [isToggledOn, setIsToggledOn] = useState(false)

  // [React] useEffect: isEnabled나 mode가 바뀔 때마다 키보드 이벤트를 다시 등록한다.
  // 뉴스 파일이 아니면 아무것도 등록하지 않는다
  useEffect(() => {
    if (!isEnabled) {
      return
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isRevealKey(event) || isTypingPlace(event.target)) {
        return
      }
      // 에디터(Monaco)가 "읽기 전용이라 고칠 수 없습니다" 안내를 띄우지 않게 여기서 멈춘다
      event.preventDefault()
      event.stopPropagation()
      if (mode === 'hold') {
        setIsHeld(true)
        return
      }
      // 키를 꾹 누르면 keydown이 계속 반복해서 오므로, 처음 한 번만 켜고 끈다
      if (!event.repeat) {
        setIsToggledOn((isOn) => !isOn)
      }
    }

    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.code === 'KeyZ') {
        setIsHeld(false)
      }
    }

    // 다른 창으로 넘어가면 keyup이 오지 않으므로, 창을 떠나는 순간 누르고 있기를 끝낸다
    const handleBlur = () => setIsHeld(false)

    // 세 번째 값 true(capture): 에디터보다 먼저 키 입력을 받는다
    window.addEventListener('keydown', handleKeyDown, true)
    window.addEventListener('keyup', handleKeyUp, true)
    window.addEventListener('blur', handleBlur)
    // [React] return 함수: 뉴스 파일에서 벗어나거나 모드가 바뀌면 등록한 이벤트를 지운다.
    // 누르고 있기는 끝내지만, toggle 모드의 켜 둔 상태는 남긴다
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true)
      window.removeEventListener('keyup', handleKeyUp, true)
      window.removeEventListener('blur', handleBlur)
      setIsHeld(false)
    }
  }, [isEnabled, mode])

  return mode === 'hold' ? isHeld : isToggledOn
}

// 보조 키 없이 Z만 눌렀는지. event.key 대신 event.code로 비교해야
// 한글 입력 상태(Z가 'ㅋ'으로 입력됨)에서도 같은 키로 알아본다
function isRevealKey(event: KeyboardEvent): boolean {
  return (
    event.code === 'KeyZ' &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !event.shiftKey
  )
}

// 글자를 입력하는 곳(터미널, 검색창, 채팅 입력칸)에서는 Z를 그대로 글자로 입력하게 둔다.
// 에디터(.monaco-editor) 안은 뉴스 파일이 읽기 전용이라 Z를 가로채도 된다.
// 위장 코드를 고치는 동안에는 Z 키가 꺼져 있어 에디터에 z가 입력된다 (useDisguiseEditing.ts)
export function isTypingPlace(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false
  }
  if (target.closest('.monaco-editor')) {
    return false
  }
  return (
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.isContentEditable
  )
}
