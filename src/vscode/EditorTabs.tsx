import { ClaudeCodeIcon } from './icons/ClaudeCodeIcon'
import { CodexIcon } from './icons/CodexIcon'
import { IconButton } from './IconButton'
import { FileIcon } from './FileIcon'
import { getNodeName } from './useExplorerTree'
import type { AgentTab } from './agentTabs'
import { GAMES } from '../domains/game/games'
import { toWebTab } from './useEditorTabs'
import { useShortcutFormatter } from './usePlatform'
import { findWelcomeGuide } from './welcomeGuide'
import styles from './EditorTabs.module.css'

type EditorTabsProps = {
  openTabIds: string[]
  activeTabId: string | undefined
  dirtyPaths: Set<string>
  onSelectTab: (tabId: string) => void
  onCloseTab: (tabId: string) => void
  onRun: () => void
  onOpenAgent: (tab: AgentTab) => void
}

export function EditorTabs({
  openTabIds,
  activeTabId,
  dirtyPaths,
  onSelectTab,
  onCloseTab,
  onRun,
  onOpenAgent,
}: EditorTabsProps) {
  // 단축키를 지금 OS 모양(⌘\ / Ctrl+\)으로 바꿔 주는 함수
  const shortcut = useShortcutFormatter()
  return (
    <div className={styles.tabBar}>
      <div className={styles.tabs}>
        {openTabIds.map((tabId) => (
          <div
            key={tabId}
            className={tabId === activeTabId ? styles.activeTab : styles.tab}
            onClick={() => onSelectTab(tabId)}
          >
            <TabLabel tabId={tabId} />
            <button
              type="button"
              className={
                dirtyPaths.has(tabId)
                  ? styles.dirtyCloseButton
                  : styles.closeButton
              }
              aria-label={`Close ${tabId}`}
              onClick={(event) => {
                event.stopPropagation()
                onCloseTab(tabId)
              }}
            >
              {/* 저장 안 한 파일은 ●, 가리키면 VSCode처럼 X로 바뀐다 */}
              {dirtyPaths.has(tabId) && (
                <i
                  className={`codicon codicon-circle-filled ${styles.dirtyIcon}`}
                />
              )}
              <i className={`codicon codicon-close ${styles.closeIcon}`} />
            </button>
          </div>
        ))}
      </div>
      <div className={styles.actions}>
        <IconButton icon="play" label="Run Code" onClick={onRun} />
        <IconButton
          icon={<ClaudeCodeIcon />}
          label="Open in Claude Code"
          onClick={() => onOpenAgent('claude-code')}
        />
        <IconButton
          icon={<CodexIcon />}
          label="Open in Codex"
          onClick={() => onOpenAgent('codex')}
        />
        <IconButton
          icon="split-horizontal"
          label={`Split Editor Right (${shortcut('Cmd+\\')})`}
        />
        <IconButton icon="ellipsis" label="More Actions..." />
      </div>
    </div>
  )
}

function TabLabel({ tabId }: { tabId: string }) {
  // 도움말 탭(개발자용·비개발자용)은 .md 파일처럼 보이게 마크다운 아이콘과 파일 이름을 보여 준다 (#201)
  const welcomeGuide = findWelcomeGuide(tabId, 'vscode')
  if (welcomeGuide) {
    return (
      <span className={styles.label}>
        <FileIcon fileName={welcomeGuide.fileName} />
        {welcomeGuide.fileName}
      </span>
    )
  }
  const webTab = toWebTab(tabId)
  // 자유게시판 탭은 이슈 트래커 웹 페이지처럼 보이게 지구본과 Issues를 보여 준다 (#278)
  if (webTab?.page === 'community') {
    return (
      <span className={styles.label}>
        <i className="codicon codicon-globe" />
        Issues
      </span>
    )
  }
  // 게임 탭은 파일 아이콘 대신 게임 아이콘과 게임 이름을 보여 준다
  if (webTab) {
    const game = GAMES[webTab.page]
    return (
      <span className={styles.label}>
        <i className={`codicon codicon-${game.icon}`} />
        {game.name}
      </span>
    )
  }
  return (
    <span className={styles.label}>
      <FileIcon fileName={getNodeName(tabId)} />
      {getNodeName(tabId)}
    </span>
  )
}
