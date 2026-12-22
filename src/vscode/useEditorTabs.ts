import { useEffect, useState } from 'react'
import { isInside } from './useExplorerTree'
import { isGamePage, type GamePage } from '../domains/game/games'
import { isBoolean, useStoredState } from '../shared/useStoredState'

// 탭 id는 파일 경로다. 파일 이름에는 '/'를 쓸 수 없으므로 이 값은 어떤 경로와도 겹치지 않는다
export const WELCOME_TAB_ID = 'welcome://'

// 웹 페이지 탭 id 앞에 붙는 표시 (#143). 예) 'web://omok'
// 'policy://'처럼 앞 표시로 탐색기 파일 경로와 겹치지 않게 한다
const WEB_TAB_PREFIX = 'web://'

// 웹 페이지 탭에 그릴 수 있는 화면. 지금은 미니게임만 있고, 커뮤니티·채용공고가 생기면 여기에 더한다
export type WebPage = GamePage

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
  return isGamePage(page) ? { kind: 'web', page } : undefined
}

// 파일 내용을 에디터로 보여 주는 탭인지 (Welcome 탭·웹 페이지 탭이 아니면 파일이다).
// 설정·마이페이지는 탭이 아니라 모달(ModalEditor)로 연다 (#134)
export function isFileTab(tabId: string | undefined): tabId is string {
  return (
    tabId !== undefined &&
    tabId !== WELCOME_TAB_ID &&
    toWebTab(tabId) === undefined
  )
}

// 에디터에 열린 탭 목록과 지금 보고 있는 탭
export function useEditorTabs() {
  // [React] useStoredState: useState처럼 값을 기억하는데, 브라우저에도 저장해서 새로고침해도 남는다.
  // 이 브라우저에서 Welcome.md 도움말을 한 번이라도 열었는지 (#201)
  const [hasSeenWelcome, setHasSeenWelcome] = useStoredState(
    'hasSeenWelcome',
    false,
    isBoolean,
  )
  // [React] useState(() => ...): 괄호 안 함수는 화면을 처음 그릴 때 한 번만 실행된다.
  // 처음 온 사람만 도움말 탭이 열린 채로 시작하고, 다시 온 사람은 빈 에디터로 시작한다
  const [openTabIds, setOpenTabIds] = useState<string[]>(() =>
    hasSeenWelcome ? [] : [WELCOME_TAB_ID],
  )
  const [activeTabId, setActiveTabId] = useState<string | undefined>(() =>
    hasSeenWelcome ? undefined : WELCOME_TAB_ID,
  )

  // [React] useEffect + [setHasSeenWelcome]: 화면이 처음 그려진 뒤 한 번 실행된다.
  // 도움말을 보여 줬다고 저장해서, 다음 접속부터는 도움말 탭을 열지 않는다 (Help 메뉴로는 계속 열 수 있다)
  useEffect(() => {
    setHasSeenWelcome(true)
  }, [setHasSeenWelcome])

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
  }
}
