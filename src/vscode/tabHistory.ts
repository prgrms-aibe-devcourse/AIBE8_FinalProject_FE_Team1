// 보았던 탭의 순서. index가 지금 보고 있는 자리다. 뒤로·앞으로(Go Back·Go Forward)가 쓴다
export type TabHistory = { tabIds: string[]; index: number }

export const EMPTY_TAB_HISTORY: TabHistory = { tabIds: [], index: -1 }

// 기억하는 탭 이동 횟수. 넘으면 오래된 것부터 버린다
const MAX_HISTORY_LENGTH = 50

// 새 탭을 보면 지금 자리 뒤에 붙이고, 앞으로 갈 기록은 버린다 (브라우저 뒤로 가기와 같다)
export function visitTab(history: TabHistory, tabId: string): TabHistory {
  if (history.tabIds[history.index] === tabId) {
    return history
  }
  const tabIds = [...history.tabIds.slice(0, history.index + 1), tabId].slice(
    -MAX_HISTORY_LENGTH,
  )
  return { tabIds, index: tabIds.length - 1 }
}

// step이 -1이면 뒤로, 1이면 앞으로 가서 볼 탭의 자리. 닫힌 탭과 지금 보고 있는 탭은 건너뛴다.
// 갈 곳이 없으면 undefined
export function findHistoryIndex(
  history: TabHistory,
  openTabIds: string[],
  activeTabId: string | undefined,
  step: -1 | 1,
): number | undefined {
  for (
    let index = history.index + step;
    index >= 0 && index < history.tabIds.length;
    index += step
  ) {
    const tabId = history.tabIds[index]
    if (tabId !== activeTabId && openTabIds.includes(tabId)) {
      return index
    }
  }
  return undefined
}
