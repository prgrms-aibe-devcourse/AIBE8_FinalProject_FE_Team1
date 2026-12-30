import { useImperativeHandle, useState, type Ref } from 'react'
import type { NewsCategory } from '../domains/news/useNewsCategories'
import { IconButton } from './IconButton'
import { NewsTerminal } from './NewsTerminal'
import { useShortcutFormatter } from './usePlatform'
import type { TerminalFileSystem } from './fileCommands'
import type { TerminalColors } from './colorThemes'
import styles from './Panel.module.css'

// 메뉴 Terminal → New Terminal이 패널에 터미널을 더하는 손잡이
export type PanelHandle = { addTerminal: () => void }

type PanelProps = {
  handleRef: Ref<PanelHandle>
  // 패널이 에디터 자리까지 크게 보이는지
  isMaximized: boolean
  onToggleMaximized: () => void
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
  handleRef,
  isMaximized,
  onToggleMaximized,
  height,
  newsCategories,
  fileSystem,
  terminalColors,
  onClose,
}: PanelProps) {
  const [activeTab, setActiveTab] = useState<PanelTab>('terminal')
  // [React] useState: 열려 있는 터미널 번호들과 지금 보는 터미널. 번호는 1부터 하나씩 늘린다
  const [terminalIds, setTerminalIds] = useState([1])
  const [activeTerminalId, setActiveTerminalId] = useState(1)

  const addTerminal = () => {
    const newId = Math.max(...terminalIds) + 1
    setTerminalIds([...terminalIds, newId])
    setActiveTerminalId(newId)
    setActiveTab('terminal')
  }

  // 보고 있는 터미널을 끝낸다. 마지막 하나였으면 패널도 닫는다 (VSCode와 같다)
  const killTerminal = () => {
    const remainingIds = terminalIds.filter((id) => id !== activeTerminalId)
    const lastId = remainingIds.at(-1)
    if (lastId === undefined) {
      onClose()
      return
    }
    setTerminalIds(remainingIds)
    setActiveTerminalId(lastId)
  }

  // [React] useImperativeHandle: Workbench가 handleRef로 addTerminal을 부를 수 있게 한다
  useImperativeHandle(handleRef, () => ({ addTerminal }))

  // 단축키를 지금 OS 모양(⌘J / Ctrl+J)으로 바꿔 주는 함수
  const shortcut = useShortcutFormatter()
  const activeTabInfo = PANEL_TABS.find(
    (panelTab) => panelTab.tab === activeTab,
  )

  return (
    <section
      className={styles.panel}
      style={{ height: isMaximized ? '100%' : height }}
    >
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
                onClick={addTerminal}
              />
              <IconButton
                icon="trash"
                label="Kill Terminal"
                onClick={killTerminal}
              />
            </>
          )}
          <IconButton
            icon={isMaximized ? 'screen-normal' : 'screen-full'}
            label={isMaximized ? 'Restore Panel Size' : 'Maximize Panel Size'}
            onClick={onToggleMaximized}
          />
          <IconButton
            icon="close"
            label={`Hide Panel (${shortcut('Cmd+J')})`}
            onClick={onClose}
          />
        </div>
      </div>

      <div className={styles.body}>
        <div className={styles.terminal} hidden={activeTab !== 'terminal'}>
          {/* [React] 배열.map: 터미널마다 하나씩 그린다. 보지 않는 터미널은 숨기기만 해서 내용이 남는다 */}
          {terminalIds.map((id) => (
            <div
              key={id}
              className={styles.terminalScreen}
              hidden={id !== activeTerminalId}
            >
              <NewsTerminal
                newsCategories={newsCategories}
                fileSystem={fileSystem}
                terminalColors={terminalColors}
              />
            </div>
          ))}
          {/* 터미널이 둘 이상일 때만 오른쪽에 목록을 보여 준다 (VSCode와 같다) */}
          {terminalIds.length > 1 && (
            <ul className={styles.terminalList}>
              {terminalIds.map((id) => (
                <li key={id}>
                  <button
                    type="button"
                    className={
                      id === activeTerminalId
                        ? styles.activeTerminalItem
                        : styles.terminalItem
                    }
                    onClick={() => setActiveTerminalId(id)}
                  >
                    <i className="codicon codicon-terminal" />
                    zsh {id}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        {activeTab !== 'terminal' && (
          <p className={styles.emptyMessage}>{activeTabInfo?.emptyMessage}</p>
        )}
      </div>
    </section>
  )
}
