import { useState, type MouseEvent } from 'react'
import { ContextMenu } from './ContextMenu'
import { ClaudeCodeIcon } from './icons/ClaudeCodeIcon'
import { CodexIcon } from './icons/CodexIcon'
import { IconButton } from './IconButton'
import { FileIcon } from './FileIcon'
import { getNodeName } from './useExplorerTree'
import type { AgentTab } from './agentTabs'
import { GAMES } from '../domains/game/games'
import { toWebTab } from './useEditorTabs'
import { findWelcomeGuide } from './welcomeGuide'
import styles from './EditorTabs.module.css'

type EditorTabsProps = {
  openTabIds: string[]
  activeTabId: string | undefined
  dirtyPaths: Set<string>
  onSelectTab: (tabId: string) => void
  onCloseTab: (tabId: string) => void
  onCloseOtherTabs: () => void
  onCloseAllTabs: () => void
  onRun: () => void
  onOpenAgent: (tab: AgentTab) => void
}

export function EditorTabs({
  openTabIds,
  activeTabId,
  dirtyPaths,
  onSelectTab,
  onCloseTab,
  onCloseOtherTabs,
  onCloseAllTabs,
  onRun,
  onOpenAgent,
}: EditorTabsProps) {
  // [React] useState: 점 세 개 메뉴를 띄울 위치. undefined면 닫혀 있다
  const [menuPosition, setMenuPosition] = useState<{ x: number; y: number }>()

  const openMenu = (event: MouseEvent<HTMLElement>) => {
    // 이 클릭이 window까지 올라가면 ContextMenu가 "메뉴 밖을 눌렀다"고 보고 바로 닫아 버린다
    event.stopPropagation()
    const buttonRect = event.currentTarget.getBoundingClientRect()
    setMenuPosition({ x: buttonRect.right, y: buttonRect.bottom })
  }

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
          icon="ellipsis"
          label="More Actions..."
          onClick={openMenu}
        />
        {/* [React] 위치가 있을 때만 메뉴를 그린다. 열린 탭이 없으면 닫을 것도 없어 항목을 끈다 */}
        {menuPosition && (
          <ContextMenu
            x={menuPosition.x}
            y={menuPosition.y}
            alignsRight
            items={[
              {
                label: 'Close Others',
                isDisabled: openTabIds.length < 2,
                onSelect: onCloseOtherTabs,
              },
              {
                label: 'Close All',
                isDisabled: openTabIds.length === 0,
                onSelect: onCloseAllTabs,
              },
            ]}
            onClose={() => setMenuPosition(undefined)}
          />
        )}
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
  if (webTab?.page === 'reports') {
    return (
      <span className={styles.label}>
        <i className="codicon codicon-globe" />
        Reports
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
