import { useState } from 'react'

// 뉴스 파일에서 사용자가 고친 위장 코드를 기억한다 (#205).
// 위장 코드는 다른 파일처럼 바로 고칠 수 있고, 고친 코드가 있으면 원래 위장 코드 대신 보여 준다.
// 고친 코드에는 회사 코드가 들어갈 수 있어서 서버에도 브라우저 저장소에도 저장하지 않고 메모리에만 둔다.
// 그래서 새로고침하면 원래 위장 코드로 돌아간다 (useStoredState가 아니라 useState를 쓰는 이유)
// [React] 훅: 이름이 use로 시작하는 함수. Workbench 안에서 불러 상태를 함께 쓴다
export function useDisguiseEdits() {
  // [React] useState: 파일 경로별로 고친 위장 코드. 고친 적 없는 파일은 없다 (원래 위장 코드를 쓴다)
  const [editedCodeByPath, setEditedCodeByPath] = useState<
    Record<string, string>
  >({})

  // 위장 코드를 보여 주는 에디터에서 내용이 바뀔 때마다 부른다 → 다른 탭을 보고 돌아와도 고친 코드가 보인다
  const updateCode = (path: string, code: string) => {
    setEditedCodeByPath((current) => ({ ...current, [path]: code }))
  }

  return { editedCodeByPath, updateCode }
}
