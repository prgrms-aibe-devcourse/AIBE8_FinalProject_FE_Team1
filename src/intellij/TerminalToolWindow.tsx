import { useImperativeHandle, useState, type MouseEvent } from 'react'
import { ISLANDS_TERMINAL_COLORS } from '../vscode/colorThemes'
import { ContextMenu } from '../vscode/ContextMenu'
import { NewsTerminal } from '../vscode/NewsTerminal'
import { useTerminals } from '../vscode/useTerminals'
import type { WorkbenchState } from '../vscode/useWorkbench'
import { IdeIcon } from './IdeIcon'
import { ToolWindowAction } from './ToolWindowAction'
import { EDITOR_FONT_FAMILY, useEditorFont } from './useEditorFont'
import toolWindowStyles from './ToolWindow.module.css'
import styles from './TerminalToolWindow.module.css'

type TerminalToolWindowProps = {
  workbench: WorkbenchState
  // 같은 자리에 Find나 Run 창이 떠 있으면 true. 없애지 않고 숨겨서, 돌아왔을 때 입력하던 내용이 남아 있게 한다
  isHidden: boolean
  // 위쪽 창과 에디터 자리까지 크게 보이는지
  isMaximized: boolean
  onToggleMaximized: () => void
  // 방금 열려서 포커스를 옮겨야 하면 true. 옮긴 뒤 onFocused를 부른다 (useTerminalFocus.ts)
  shouldFocus: boolean
  onFocused: () => void
}

// 글자 크기에 곱하면 한 줄의 높이가 된다. IntelliJ 터미널은 기본 글자 13px에서 한 줄이 18px이다
const ROW_HEIGHT_RATIO = 18 / 13

// 아래쪽 Terminal 창. 틀만 여기서 그리고, 명령어를 해석하는 터미널은 VSCode 화면과 같은 것을 쓴다
export function TerminalToolWindow({
  workbench,
  isHidden,
  isMaximized,
  onToggleMaximized,
  shouldFocus,
  onFocused,
}: TerminalToolWindowProps) {
  // 터미널은 처음 그릴 때 글자 너비를 재므로 글꼴을 받은 뒤에 그린다
  const isFontReady = useEditorFont()
  // 설정의 에디터 Font Size를 그대로 따라간다. 창 제목과 탭 글자는 바뀌지 않는다
  const { fontSize } = workbench
  const terminals = useTerminals(workbench.layout.togglePanel)
  const { terminalIds, activeTerminalId } = terminals
  // [React] useState: 탭을 새로 열거나 바꾼 뒤 그 터미널로 포커스를 옮겨야 하면 true
  const [isTabChanged, setIsTabChanged] = useState(false)
  // 점 세 개 메뉴가 뜰 화면 위치. undefined면 닫혀 있다
  const [optionsPosition, setOptionsPosition] = useState<{
    x: number
    y: number
  }>()

  const addTerminal = () => {
    terminals.addTerminal()
    setIsTabChanged(true)
  }
  const selectTerminal = (id: number) => {
    terminals.selectTerminal(id)
    setIsTabChanged(true)
  }
  const handleFocused = () => {
    setIsTabChanged(false)
    onFocused()
  }

  // [React] useImperativeHandle: 메뉴 Terminal → New Terminal이 panelHandleRef로 addTerminal을 부를 수 있게 한다
  useImperativeHandle(workbench.panelHandleRef, () => ({ addTerminal }))

  const openOptions = (event: MouseEvent<HTMLButtonElement>) => {
    // 이 클릭이 창 전체까지 올라가면 메뉴가 "바깥을 눌렀다"고 보고 바로 닫히므로 막는다
    event.stopPropagation()
    const button = event.currentTarget.getBoundingClientRect()
    setOptionsPosition({ x: button.right, y: button.bottom })
  }

  return (
    <section
      className={`${toolWindowStyles.toolWindow} ${styles.terminalWindow}`}
      style={{ height: isMaximized ? '100%' : workbench.panelHeight.size }}
      aria-label="Terminal"
      hidden={isHidden}
    >
      <div className={toolWindowStyles.header}>
        <span className={toolWindowStyles.title}>Terminal</span>
        {/* [React] 배열.map: 터미널마다 탭을 하나씩 만든다 */}
        {terminalIds.map((id) => {
          const name = id === 1 ? 'Local' : `Local (${id})`
          return (
            <span
              key={id}
              className={
                id === activeTerminalId ? styles.activeTab : styles.sessionTab
              }
            >
              <button
                type="button"
                aria-pressed={id === activeTerminalId}
                onClick={() => selectTerminal(id)}
              >
                {name}
              </button>
              <button
                type="button"
                className={styles.closeTab}
                aria-label={`Close ${name}`}
                onClick={() => terminals.killTerminal(id)}
              >
                <IdeIcon name="closeSmall" />
              </button>
            </span>
          )
        })}
        <ToolWindowAction icon="add" label="New Tab" onClick={addTerminal} />
        <ToolWindowAction icon="chevronDown" label="New Predefined Session" />
        <div className={toolWindowStyles.spacer} />
        <ToolWindowAction
          icon="moreVertical"
          label="Options"
          onClick={openOptions}
        />
        <ToolWindowAction
          icon="hide"
          label="Hide"
          onClick={workbench.layout.togglePanel}
        />
      </div>
      {/* [React] 글꼴이 준비됐을 때만 터미널을 그린다. 보지 않는 터미널은 숨기기만 해서 내용이 남는다 */}
      {terminalIds.map((id) => (
        <div
          key={id}
          className={styles.screen}
          hidden={id !== activeTerminalId}
        >
          {isFontReady && (
            <NewsTerminal
              newsCategories={workbench.news.categories}
              fileSystem={workbench.terminalFileSystem}
              terminalColors={ISLANDS_TERMINAL_COLORS}
              fontFamily={EDITOR_FONT_FAMILY}
              fontSize={fontSize}
              rowHeight={Math.round(fontSize * ROW_HEIGHT_RATIO)}
              shouldFocus={
                id === activeTerminalId && (shouldFocus || isTabChanged)
              }
              onFocused={handleFocused}
            />
          )}
        </div>
      ))}
      {optionsPosition && (
        <ContextMenu
          {...optionsPosition}
          alignsRight
          items={[
            {
              label: isMaximized
                ? 'Restore Tool Window Size'
                : 'Maximize Tool Window',
              onSelect: onToggleMaximized,
            },
          ]}
          onClose={() => setOptionsPosition(undefined)}
        />
      )}
    </section>
  )
}
