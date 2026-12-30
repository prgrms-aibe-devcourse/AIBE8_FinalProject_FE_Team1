import { useState } from 'react'
import type { WorkbenchState } from '../vscode/useWorkbench'

// 아래쪽 Terminal 창을 크게 볼지 정한다. 크게 보는 동안 위쪽(Project 창, 에디터, AI Chat 창)은 숨는다.
// 위쪽에 있는 것을 열거나 닫으면(다른 탭, Project 창, AI Chat 창) 그것이 보여야 하므로 원래 크기로 돌아온다
export function useMaximizedTerminal(
  { editorTabs, layout }: WorkbenchState,
  isTerminalOpen: boolean,
) {
  // 위쪽에 지금 무엇이 있는지를 한 줄로 적은 값. 하나라도 바뀌면 값이 달라진다
  const upperContent = [
    editorTabs.activeTabId,
    layout.activeView,
    layout.isSideBarVisible,
    layout.isSecondarySideBarVisible,
  ].join('|')
  // [React] useState: 크게 키웠을 때의 위쪽 내용. undefined면 키우지 않았다
  const [maximizedContent, setMaximizedContent] = useState<string>()
  const isMaximized = isTerminalOpen && maximizedContent === upperContent

  // [React] 그리는 도중에 state를 바꾸면 React가 바뀐 값으로 바로 다시 그린다.
  // 한 번 풀렸으면 지워서, 예전 탭으로 돌아왔을 때 저절로 다시 커지지 않게 한다
  if (maximizedContent !== undefined && !isMaximized) {
    setMaximizedContent(undefined)
  }

  return {
    isMaximized,
    toggleMaximized: () =>
      setMaximizedContent(isMaximized ? undefined : upperContent),
    restore: () => setMaximizedContent(undefined),
  }
}
