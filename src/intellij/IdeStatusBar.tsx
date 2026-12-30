import { Fragment } from 'react'
import { isFileTab } from '../vscode/useEditorTabs'
import { SalaryStatus } from '../vscode/SalaryStatus'
import { useShortcutFormatter } from '../vscode/usePlatform'
import type { WorkbenchState } from '../vscode/useWorkbench'
import { WORKSPACE_NAME } from '../vscode/workspaceFiles'
import { FileKindIcon } from './FileKindIcon'
import { IdeIcon } from './IdeIcon'
import { toFileKind, toFileLabel } from './projectTree'
import { toTabPath } from './tabPath'
import styles from './IdeStatusBar.module.css'

type IdeStatusBarProps = {
  workbench: WorkbenchState
}

// 화면 맨 아래 상태 바. 왼쪽은 파일 경로, 오른쪽은 커서 위치와 파일 정보
export function IdeStatusBar({ workbench }: IdeStatusBarProps) {
  const { cursorPosition, revealMode } = workbench
  const { activeTabId } = workbench.editorTabs
  const shortcut = useShortcutFormatter()
  // 열린 탭이 없으면 빈 배열이라 프로젝트 이름만 보인다
  const segments =
    activeTabId === undefined ? [] : toTabPath(activeTabId).split('/')
  return (
    <footer className={styles.statusBar}>
      <span className={styles.path}>
        <IdeIcon name="module8x8" />
        {WORKSPACE_NAME}
        {/* [React] map: 경로를 폴더 이름마다 잘라 '>' 표시와 함께 하나씩 그린다. 마지막은 파일이라 아이콘을 붙인다 */}
        {segments.map((segment, index) => (
          <Fragment key={index}>
            <IdeIcon name="chevronRight" />
            {/* src 바로 아래의 main과 test는 모듈이라 작은 네모를 붙인다 */}
            {index === 1 && segments[0] === 'src' && (
              <IdeIcon name="module8x8" />
            )}
            {index === segments.length - 1 && (
              <FileKindIcon kind={toFileKind(segment)} />
            )}
            {toFileLabel(segment)}
          </Fragment>
        ))}
      </span>
      {/* 뉴스나 키워드를 불러오지 못했을 때만 보인다 */}
      {workbench.hasNewsLoadError && (
        <span className={styles.error}>Project sync failed</span>
      )}
      <SalaryStatus
        authState={workbench.auth.authState}
        className={styles.widget}
      />
      {/* 누르면 단축키 방식이 바뀐다: Hold(누르는 동안만) ↔ Toggle(한 번 누르면 켜짐) */}
      <button
        type="button"
        className={styles.widget}
        title="Change reveal mode"
        onClick={workbench.toggleRevealMode}
      >
        {shortcut('Alt+X')}: {revealMode === 'hold' ? 'Hold' : 'Toggle'}
      </button>
      {/* [React] 파일 탭을 보고 있을 때만 커서 위치와 파일 정보를 그린다 */}
      {isFileTab(activeTabId) && (
        <>
          <span>
            {cursorPosition.lineNumber}:{cursorPosition.column}
          </span>
          <span>LF</span>
          <span>UTF-8</span>
          <span className={styles.indent}>
            <IdeIcon name="indentDetected" />4 spaces
          </span>
          <IdeIcon name="unlocked" />
        </>
      )}
    </footer>
  )
}
