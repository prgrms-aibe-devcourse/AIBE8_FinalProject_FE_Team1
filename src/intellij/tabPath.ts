import { GAMES } from '../domains/game/games'
import { findPolicyDocument } from '../domains/policy/policyDocuments'
import { toWebTab } from '../vscode/useEditorTabs'
import { findWelcomeGuide } from '../vscode/welcomeGuide'

// 탭 id를 화면에 보일 경로로 바꾼다. 탭 이름은 이 경로의 마지막 부분이고, 상태 바에는 전체가 보인다.
// 파일 탭은 id가 곧 경로이고, 도움말, 약관, 게임, 자유게시판 탭은 id가 'welcome://'처럼 생겨서 이름으로 바꿔야 한다
export function toTabPath(tabId: string): string {
  const webTab = toWebTab(tabId)
  if (webTab) {
    // 자유게시판 탭 이름은 VSCode 화면처럼 이슈 트래커 웹 페이지로 보이게 Issues다
    if (webTab.page === 'community') {
      return 'Issues'
    }
    return webTab.page === 'reports' ? 'Reports' : GAMES[webTab.page].name
  }
  return (
    findWelcomeGuide(tabId, 'intellij')?.fileName ??
    findPolicyDocument(tabId)?.fileName ??
    tabId
  )
}
