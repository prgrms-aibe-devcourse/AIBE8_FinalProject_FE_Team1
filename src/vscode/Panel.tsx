import { useState } from 'react'
import type { NewsCategory } from '../domains/news/useNewsCategories'
import { IconButton } from './IconButton'
import { NewsTerminal } from './NewsTerminal'
import { useShortcutFormatter } from './usePlatform'
import type { TerminalFileSystem } from './fileCommands'
import type { TerminalColors } from './colorThemes'
import styles from './Panel.module.css'

type PanelProps = {
  // 터미널 패널 높이(px). Workbench가 경계선을 끈 만큼 바꿔서 넘겨준다
  height: number
  newsCategories: NewsCategory[]
  fileSystem: TerminalFileSystem
  // 색 테마의 터미널 색. 테마 파일을 받기 전에는 undefined (터미널 기본 색)
  terminalColors: TerminalColors | undefined
  onClose: () => void
}

type PanelTab = 'problems' | 'output' | 'debug-console' | 'terminal' | 'ports'

const PANEL_TABS: { tab: PanelTab; label: string; emptyMessage: string }[] = [
  {
    tab: 'problems',
    label: 'Problems',
    emptyMessage: 'No problems have been detected in the workspace.',
  },
  { tab: 'output', label: 'Output', emptyMessage: '' },
  {
    tab: 'debug-console',
    label: 'Debug Console',
    emptyMessage: 'Please start a debug session to evaluate expressions',
  },
  { tab: 'terminal', label: 'Terminal', emptyMessage: '' },
  {
    tab: 'ports',
    label: 'Ports',
    emptyMessage:
      'No forwarded ports. Forward a port to access your running services locally.',
  },
]

// 다른 탭을 보고 와도 터미널 내용이 남도록, 터미널은 숨기기만 하고 계속 띄워 둔다
export function Panel({
  height,
  newsCategories,
  fileSystem,
  terminalColors,
  onClose,
}: PanelProps) {
  const [activeTab, setActiveTab] = useState<PanelTab>('terminal')
  // 단축키를 지금 OS 모양(⌘J / Ctrl+J)으로 바꿔 주는 함수
  const shortcut = useShortcutFormatter()
  const activeTabInfo = PANEL_TABS.find(
    (panelTab) => panelTab.tab === activeTab,
  )

  return (
    <section className={styles.panel} style={{ height }}>
      <div className={styles.header}>
        <div className={styles.tabs}>
          {PANEL_TABS.map((panelTab) => (
            <button
              key={panelTab.tab}
              type="button"
              className={
                panelTab.tab === activeTab ? styles.activeTab : styles.tab
              }
              onClick={() => setActiveTab(panelTab.tab)}
            >
              {panelTab.label}
            </button>
          ))}
        </div>
        <div className={styles.actions}>
          {activeTab === 'terminal' && (
            <>
              <span className={styles.shellName}>
                <i className="codicon codicon-terminal" />
                zsh
              </span>
              <IconButton
                icon="add"
                label={`New Terminal (${shortcut('Ctrl+Shift+`')})`}
              />
              <IconButton
                icon="split-horizontal"
                label={`Split Terminal (${shortcut('Cmd+\\')})`}
              />
              <IconButton icon="trash" label="Kill Terminal" />
            </>
          )}
          <IconButton icon="ellipsis" label="Views and More Actions..." />
          <IconButton icon="screen-full" label="Maximize Panel Size" />
          <IconButton
            icon="close"
            label={`Hide Panel (${shortcut('Cmd+J')})`}
            onClick={onClose}
          />
        </div>
      </div>

      <div className={styles.body}>
        <div className={styles.terminal} hidden={activeTab !== 'terminal'}>
          <NewsTerminal
            newsCategories={newsCategories}
            fileSystem={fileSystem}
            terminalColors={terminalColors}
          />
        </div>
        {activeTab !== 'terminal' && (
          <p className={styles.emptyMessage}>{activeTabInfo?.emptyMessage}</p>
        )}
      </div>
    </section>
  )
}
