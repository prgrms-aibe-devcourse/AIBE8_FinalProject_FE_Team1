import { useState } from 'react'
import { EMPTY_TAB_HISTORY, findHistoryIndex, visitTab } from './tabHistory'
import { isInside } from './useExplorerTree'
import { EASY_README_PATH, README_PATH } from './workspaceFiles'
import { isGamePage, type GamePage } from '../domains/game/games'

// 탭 id는 파일 경로다. 파일 이름에는 '/'를 쓸 수 없으므로 이 값은 어떤 경로와도 겹치지 않는다
export const WELCOME_TAB_ID = 'welcome://'
// 비개발자용 도움말 탭. 도움말 글과 파일 이름은 welcomeGuide.ts가 탭 id로 찾는다
export const EASY_WELCOME_TAB_ID = 'welcome://easy'

// 에디터 대신 도움말 미리보기를 보여 주는 탭들. README 파일은 탐색기에서 열지만 내용은 도움말과 같다
const GUIDE_TAB_IDS = [
  WELCOME_TAB_ID,
  EASY_WELCOME_TAB_ID,
  README_PATH,
  EASY_README_PATH,
]

// 웹 페이지 탭 id 앞에 붙는 표시 (#143). 예) 'web://omok'
// 'policy://'처럼 앞 표시로 탐색기 파일 경로와 겹치지 않게 한다
const WEB_TAB_PREFIX = 'web://'

// 자유게시판 탭에 그릴 화면 이름표 (#278)
const COMMUNITY_PAGE = 'community'
// 관리자 신고 처리 탭 (#390)
const REPORTS_PAGE = 'reports'

// 웹 페이지 탭에 그릴 수 있는 화면: 미니게임, 자유게시판, 신고 처리
export type WebPage = GamePage | typeof COMMUNITY_PAGE | typeof REPORTS_PAGE

// 웹 페이지 탭이 기억하는 것: 탭 종류(web)와 무엇을 그릴지(page)
export type WebTab = { kind: 'web'; page: WebPage }

export function toWebTabId(page: WebPage): string {
  return WEB_TAB_PREFIX + page
}

// 탭 id를 풀어 읽는다. 'web://omok' → { kind: 'web', page: 'omok' }, 웹 페이지 탭이 아니면 undefined
export function toWebTab(tabId: string | undefined): WebTab | undefined {
  if (tabId === undefined || !tabId.startsWith(WEB_TAB_PREFIX)) {
    return undefined
  }
  const page = tabId.slice(WEB_TAB_PREFIX.length)
  return page === COMMUNITY_PAGE || page === REPORTS_PAGE || isGamePage(page)
    ? { kind: 'web', page }
    : undefined
}

// 파일 내용을 에디터로 보여 주는 탭인지 (도움말 탭·웹 페이지 탭이 아니면 파일이다).
// 설정·마이페이지는 탭이 아니라 모달(ModalEditor)로 연다 (#134)
export function isFileTab(tabId: string | undefined): tabId is string {
  return (
    tabId !== undefined &&
    !GUIDE_TAB_IDS.includes(tabId) &&
    toWebTab(tabId) === undefined
  )
}

// 에디터에 열린 탭 목록과 지금 보고 있는 탭
export function useEditorTabs() {
  // [React] useState: 열린 탭 목록과 지금 보고 있는 탭.
  // 접속할 때마다 Welcome.md 도움말 탭이 열린 채로 시작한다 (VSCode도 실행할 때마다 Welcome 탭을 연다, #221)
  const [openTabIds, setOpenTabIds] = useState<string[]>([WELCOME_TAB_ID])
  const [activeTabId, setActiveTabId] = useState<string | undefined>(
    WELCOME_TAB_ID,
  )

  // 보았던 탭의 순서 (뒤로·앞으로)
  const [history, setHistory] = useState(EMPTY_TAB_HISTORY)

  // 보고 있는 탭이 바뀌었으면 기록한다. 탭을 여는 곳이 여러 군데(탐색기·메뉴·탭 닫기)라 바뀐 결과를 한 곳에서 본다.
  // [React] 그리는 중에 set 함수를 부르면 React가 새 값으로 곧바로 다시 그린다. 값이 같아지면 멈춘다
  if (
    activeTabId !== undefined &&
    history.tabIds[history.index] !== activeTabId
  ) {
    setHistory(visitTab(history, activeTabId))
  }

  // 뒤로(-1)·앞으로(1) 갈 함수. 갈 곳이 없으면 undefined라서 버튼을 끈다
  const toHistoryMove = (step: -1 | 1): (() => void) | undefined => {
    const index = findHistoryIndex(history, openTabIds, activeTabId, step)
    if (index === undefined) {
      return undefined
    }
    return () => {
      setHistory({ ...history, index })
      setActiveTabId(history.tabIds[index])
    }
  }

  const openTab = (tabId: string) => {
    if (!openTabIds.includes(tabId)) {
      setOpenTabIds([...openTabIds, tabId])
    }
    setActiveTabId(tabId)
  }

  // 보고 있던 탭을 닫으면 오른쪽 탭, 없으면 왼쪽 탭을 보여준다
  const closeTab = (tabId: string) => {
    const closedIndex = openTabIds.indexOf(tabId)
    const remainingTabIds = openTabIds.filter(
      (openTabId) => openTabId !== tabId,
    )
    setOpenTabIds(remainingTabIds)

    if (tabId !== activeTabId) {
      return
    }
    const nextIndex = Math.min(closedIndex, remainingTabIds.length - 1)
    setActiveTabId(remainingTabIds[nextIndex])
  }

  // 탐색기에서 지운 파일(폴더라면 안의 파일까지)의 탭을 닫는다
  const closeTabsOf = (path: string) => {
    const isDeleted = (tabId: string) => tabId === path || isInside(tabId, path)
    const remainingTabIds = openTabIds.filter((tabId) => !isDeleted(tabId))
    setOpenTabIds(remainingTabIds)

    if (activeTabId !== undefined && isDeleted(activeTabId)) {
      setActiveTabId(remainingTabIds.at(-1))
    }
  }

  // 탐색기에서 이름을 바꾸면 열린 탭의 경로도 바꾼다
  const renameTabsOf = (path: string, newPath: string) => {
    const toNewTabId = (tabId: string) => {
      if (tabId === path) {
        return newPath
      }
      return isInside(tabId, path) ? newPath + tabId.slice(path.length) : tabId
    }
    setOpenTabIds(openTabIds.map(toNewTabId))
    if (activeTabId !== undefined) {
      setActiveTabId(toNewTabId(activeTabId))
    }
  }

  // 폴더 구조 테마를 바꿀 때(#70) 열린 탭을 한꺼번에 바꾼다.
  // toNextTabId가 새 id를 주면 그 자리에서 바꾸고, undefined를 주면 그 탭을 닫는다
  const replaceTabs = (toNextTabId: (tabId: string) => string | undefined) => {
    const nextTabIds = openTabIds.flatMap((tabId) => toNextTabId(tabId) ?? [])
    setOpenTabIds(nextTabIds)
    const nextActiveTabId =
      activeTabId === undefined ? undefined : toNextTabId(activeTabId)
    // 보고 있던 탭이 닫히면 마지막 탭을 보여 준다
    setActiveTabId(nextActiveTabId ?? nextTabIds.at(-1))
  }

  return {
    openTabIds,
    activeTabId,
    openTab,
    closeTab,
    closeTabsOf,
    renameTabsOf,
    replaceTabs,
    selectTab: setActiveTabId,
    goBack: toHistoryMove(-1),
    goForward: toHistoryMove(1),
  }
}
