import { useEffect, useState } from 'react'

// Z 키를 누르고 있는지 알려 주는 훅 (와이어프레임 P-02, UI-15).
// 뉴스 파일은 평소에 위장 코드가 보이고, Z를 누르고 있는 동안만 뉴스가 보인다.
// isEnabled: 지금 보고 있는 탭이 뉴스 파일일 때만 true. 다른 파일에서는 Z가 평소처럼 글자로 입력된다
// [React] 훅: 이름이 use로 시작하는 함수. 컴포넌트(Workbench) 안에서 불러 상태를 함께 쓴다
export function useRevealKey(isEnabled: boolean): boolean {
  // [React] useState: Z를 누르고 있는지 기억한다. 바뀌면 화면을 다시 그려 위장 코드 ↔ 뉴스가 바뀐다
  const [isHeld, setIsHeld] = useState(false)

  // [React] useEffect: isEnabled가 바뀔 때마다 키보드 이벤트를 다시 등록한다.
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
      setIsHeld(true)
    }

    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.code === 'KeyZ') {
        setIsHeld(false)
      }
    }

    // 다른 창으로 넘어가면 keyup이 오지 않으므로, 창을 떠나는 순간 바로 위장 코드로 돌린다
    const handleBlur = () => setIsHeld(false)

    // 세 번째 값 true(capture): 에디터보다 먼저 키 입력을 받는다
    window.addEventListener('keydown', handleKeyDown, true)
    window.addEventListener('keyup', handleKeyUp, true)
    window.addEventListener('blur', handleBlur)
    // [React] return 함수: 뉴스 파일에서 벗어나거나 화면이 사라질 때 등록한 이벤트를 지우고 위장 코드로 돌린다
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true)
      window.removeEventListener('keyup', handleKeyUp, true)
      window.removeEventListener('blur', handleBlur)
      setIsHeld(false)
    }
  }, [isEnabled])

  return isHeld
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
// 에디터(.monaco-editor) 안은 뉴스 파일이 읽기 전용이라 Z를 가로채도 된다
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
