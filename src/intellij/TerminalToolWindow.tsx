import { ISLANDS_TERMINAL_COLORS } from '../vscode/colorThemes'
import { NewsTerminal } from '../vscode/NewsTerminal'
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
  shouldFocus,
  onFocused,
}: TerminalToolWindowProps) {
  // 터미널은 처음 그릴 때 글자 너비를 재므로 글꼴을 받은 뒤에 그린다
  const isFontReady = useEditorFont()
  // 설정의 에디터 Font Size를 그대로 따라간다. 창 제목과 탭 글자는 바뀌지 않는다
  const { fontSize } = workbench
  return (
    <section
      className={`${toolWindowStyles.toolWindow} ${styles.terminalWindow}`}
      style={{ height: workbench.panelHeight.size }}
      aria-label="Terminal"
      hidden={isHidden}
    >
      <div className={toolWindowStyles.header}>
        <span className={toolWindowStyles.title}>Terminal</span>
        <span className={styles.sessionTab}>
          Local
          <IdeIcon name="closeSmall" />
        </span>
        <ToolWindowAction icon="add" label="New Tab" />
        <ToolWindowAction icon="chevronDown" label="New Predefined Session" />
        <div className={toolWindowStyles.spacer} />
        <ToolWindowAction icon="moreVertical" label="Options" />
        <ToolWindowAction
          icon="hide"
          label="Hide"
          onClick={workbench.layout.togglePanel}
        />
      </div>
      <div className={styles.screen}>
        {/* [React] 조건 && 요소: 글꼴이 준비됐을 때만 터미널을 그린다 */}
        {isFontReady && (
          <NewsTerminal
            newsCategories={workbench.news.categories}
            fileSystem={workbench.terminalFileSystem}
            terminalColors={ISLANDS_TERMINAL_COLORS}
            fontFamily={EDITOR_FONT_FAMILY}
            fontSize={fontSize}
            rowHeight={Math.round(fontSize * ROW_HEIGHT_RATIO)}
            shouldFocus={shouldFocus}
            onFocused={onFocused}
          />
        )}
      </div>
    </section>
  )
}
