import { useEffect, useState } from 'react'
import { isTypingPlace } from './useRevealKey'

// 뉴스 파일의 위장 코드를 내가 원하는 코드로 고치는 기능.
// Alt+Z(맥은 Option+Z)를 누르면 지금 보는 뉴스 파일이 "고치는 중"이 되어 에디터에 입력할 수 있고,
// 다시 누르면 고친 코드로 위장한 상태로 돌아간다. 고치는 동안에는 Z 키로 뉴스를 볼 수 없다 (Z가 글자로 입력된다).
// 고친 코드는 회사 코드가 들어갈 수 있어서 서버에도 브라우저 저장소에도 저장하지 않고 메모리에만 둔다.
// 그래서 새로고침하면 원래 위장 코드로 돌아간다.
// activeNewsFilePath: 지금 보고 있는 탭이 뉴스 파일이면 그 경로, 아니면 undefined
// [React] 훅: 이름이 use로 시작하는 함수. Workbench 안에서 불러 상태를 함께 쓴다
export function useDisguiseEditing(activeNewsFilePath: string | undefined) {
  // [React] useState: 고치는 중인 파일의 경로. 다른 탭으로 옮기면 그 파일은 더 이상 고치는 중이 아니다
  const [editingPath, setEditingPath] = useState<string>()
  // [React] useState: 파일 경로별로 고친 위장 코드. 고친 적 없는 파일은 없다 (원래 위장 코드를 쓴다)
  const [editedCodeByPath, setEditedCodeByPath] = useState<
    Record<string, string>
  >({})

  const isEditing =
    activeNewsFilePath !== undefined && editingPath === activeNewsFilePath

  // [React] useEffect: 뉴스 파일을 보고 있을 때만 Alt+Z를 받는다. 보는 파일이 바뀌면 다시 등록한다
  useEffect(() => {
    if (activeNewsFilePath === undefined) {
      return
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isEditKey(event) || isTypingPlace(event.target)) {
        return
      }
      // 맥에서 Option+Z는 'Ω'를 입력하므로, 에디터에 글자가 들어가지 않게 여기서 멈춘다
      event.preventDefault()
      event.stopPropagation()
      if (event.repeat) {
        return
      }
      // 누르면 → 고치는 중 ↔ 위장 중이 바뀌고 → 에디터가 입력 가능 ↔ 읽기 전용으로 바뀐다
      setEditingPath((current) =>
        current === activeNewsFilePath ? undefined : activeNewsFilePath,
      )
    }
    // 세 번째 값 true(capture): 에디터보다 먼저 키 입력을 받는다
    window.addEventListener('keydown', handleKeyDown, true)
    // [React] return 함수: 뉴스 파일에서 벗어나면 등록한 이벤트를 지운다
    return () => window.removeEventListener('keydown', handleKeyDown, true)
  }, [activeNewsFilePath])

  // 고치는 동안 에디터 내용이 바뀔 때마다 부른다
  const updateCode = (path: string, code: string) => {
    setEditedCodeByPath((current) => ({ ...current, [path]: code }))
  }

  return { isEditing, editedCodeByPath, updateCode }
}

// Alt(맥은 Option)와 Z만 눌렀는지. 한글 입력 상태에서도 알아보도록 event.code로 비교한다
function isEditKey(event: KeyboardEvent): boolean {
  return (
    event.code === 'KeyZ' &&
    event.altKey &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey
  )
}
