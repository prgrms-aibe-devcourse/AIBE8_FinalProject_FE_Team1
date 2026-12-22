import { useEffect, useState } from 'react'

// Alt+X(맥은 Option+X)로 뉴스를 보는 방법 (와이어프레임 P-02, UI-15, #205)
// - hold(누르고 있기, 기본): Alt+X를 누르고 있는 동안만 뉴스, 떼면 바로 위장 코드
// - toggle(켜고 끄기, 보스키): Alt+X를 한 번 누르면 뉴스가 보이는 상태로, 다시 누르면 위장 코드로.
//   켜 둔 상태는 다른 파일로 옮겨도 그대로라, 검색으로 이동해도 뉴스가 바로 보인다
// 위장 코드는 바로 고칠 수 있어서(#205), x 입력과 겹치지 않도록 Alt를 함께 누른다.
// 처음엔 Alt+Z였지만, 윈도우에서 NVIDIA 그래픽 드라이버 앱이 Alt+Z를 오버레이 단축키로 먼저 가져가
// 브라우저에 키가 오지 않아서 바로 옆 X로 바꿨다
export const REVEAL_MODES = ['hold', 'toggle'] as const
export type RevealMode = (typeof REVEAL_MODES)[number]

// 뉴스 파일에서 지금 뉴스를 보여줘야 하는지 알려 주는 훅.
// isEnabled: 지금 보고 있는 탭이 뉴스 파일일 때만 true. 다른 파일에서는 Alt+X가 평소처럼 동작한다
// [React] 훅: 이름이 use로 시작하는 함수. 컴포넌트(Workbench) 안에서 불러 상태를 함께 쓴다
export function useRevealKey(isEnabled: boolean, mode: RevealMode): boolean {
  // [React] useState: 값이 바뀌면 화면을 다시 그려 위장 코드 ↔ 뉴스가 바뀐다
  // hold 모드: Alt+X를 누르고 있는지
  const [isHeld, setIsHeld] = useState(false)
  // toggle 모드: 뉴스를 켜 둔 상태인지 (파일을 옮겨도 유지)
  const [isToggledOn, setIsToggledOn] = useState(false)

  // [React] useEffect: isEnabled나 mode가 바뀔 때마다 키보드 이벤트를 다시 등록한다.
  // 뉴스 파일이 아니면 아무것도 등록하지 않는다
  useEffect(() => {
    if (!isEnabled) {
      return
    }
    // Alt+X로 시작한 X를 아직 떼지 않았는지. 화면에 보일 값이 아니라 state가 아닌 변수로 둔다.
    // Alt를 먼저 떼고 X를 계속 누르고 있으면 반복해서 오는 X가 위장 코드에 x로 입력되므로, X를 뗄 때까지 막는다
    let isXPressedForReveal = false

    const handleKeyDown = (event: KeyboardEvent) => {
      if (isXPressedForReveal && event.code === 'KeyX') {
        event.preventDefault()
        event.stopPropagation()
        return
      }
      if (!isRevealKey(event) || isTypingPlace(event.target)) {
        return
      }
      // 맥에서 Option+X는 '≈'를 입력하므로, 에디터에 글자가 들어가지 않게 여기서 멈춘다
      event.preventDefault()
      event.stopPropagation()
      isXPressedForReveal = true
      if (mode === 'hold') {
        setIsHeld(true)
        return
      }
      // 키를 꾹 누르면 keydown이 계속 반복해서 오므로, 처음 한 번만 켜고 끈다
      if (!event.repeat) {
        setIsToggledOn((isOn) => !isOn)
      }
    }

    // X와 Alt 중 하나라도 떼면 누르고 있기를 끝낸다
    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.code === 'KeyX') {
        isXPressedForReveal = false
        setIsHeld(false)
      }
      if (event.key === 'Alt') {
        setIsHeld(false)
      }
    }

    // 다른 창으로 넘어가면 keyup이 오지 않으므로, 창을 떠나는 순간 누르고 있기를 끝낸다
    const handleBlur = () => {
      isXPressedForReveal = false
      setIsHeld(false)
    }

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

// Alt(맥은 Option)와 X만 눌렀는지. event.key 대신 event.code로 비교해야
// 맥의 Option+X('≈')와 한글 입력 상태('ㅌ')에서도 같은 키로 알아본다
function isRevealKey(event: KeyboardEvent): boolean {
  return (
    event.code === 'KeyX' &&
    event.altKey &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey
  )
}

// 글자를 입력하는 곳(터미널, 검색창, 채팅 입력칸)에서는 Alt+X를 가로채지 않는다.
// 에디터(.monaco-editor)도 안쪽은 글자 입력칸(textarea)이지만, 뉴스를 보는 키가 있어야 하는 곳이라 가로챈다
function isTypingPlace(target: EventTarget | null): boolean {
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
