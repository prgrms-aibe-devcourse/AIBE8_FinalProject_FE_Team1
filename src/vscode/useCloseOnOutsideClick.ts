import { useEffect } from 'react'

// 떠 있는 메뉴나 목록의 밖을 누르거나, 창을 떠나거나, Esc를 누르면 onClose를 부른다.
// ContextMenu와 Codex 탭의 대화 목록(CodexChatHistory)이 쓴다
export function useCloseOnOutsideClick(onClose: () => void) {
  // [React] useEffect: 메뉴가 화면에 나타난 뒤 실행된다. 여기서 브라우저 이벤트를 등록한다
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('click', onClose)
    window.addEventListener('blur', onClose)
    window.addEventListener('keydown', handleKeyDown)
    // [React] return 함수는 메뉴가 사라질 때 실행된다. 등록한 이벤트를 지워야 닫힌 뒤에도 실행되지 않는다
    return () => {
      window.removeEventListener('click', onClose)
      window.removeEventListener('blur', onClose)
      window.removeEventListener('keydown', handleKeyDown)
    }
    // [React] [onClose]: onClose가 바뀔 때만 이벤트를 다시 등록한다
  }, [onClose])
}
