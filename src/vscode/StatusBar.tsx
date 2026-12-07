import { getFileType } from './fileTypes'
import type { CursorPosition } from './NewsEditor'
import type { RevealMode } from './useRevealKey'
import { WELCOME_TAB_ID } from './useEditorTabs'
import styles from './StatusBar.module.css'

type StatusBarProps = {
  activeTabId: string | undefined
  cursorPosition: CursorPosition
  hasNewsLoadError: boolean
  // Z 키 모드(누르고 있기 / 켜고 끄기). 누르면 다른 모드로 바뀐다
  revealMode: RevealMode
  onToggleRevealMode: () => void
}

// 상태바에 보이는 Z 키 모드 이름과 마우스를 올렸을 때 설명
const REVEAL_MODE_LABELS: Record<RevealMode, { label: string; title: string }> =
  {
    hold: {
      label: 'Z: Hold',
      title:
        'Z를 누르고 있는 동안만 뉴스를 봅니다. 누르면 켜고 끄기 모드로 바뀝니다',
    },
    toggle: {
      label: 'Z: Toggle',
      title:
        'Z를 누를 때마다 뉴스를 켜고 끕니다. 누르면 누르고 있기 모드로 바뀝니다',
    },
  }

const BRANCH_NAME = 'main'
const FILE_INFO_ITEMS = ['Spaces: 2', 'UTF-8', 'LF']

export function StatusBar({
  activeTabId,
  cursorPosition,
  hasNewsLoadError,
  revealMode,
  onToggleRevealMode,
}: StatusBarProps) {
  const isFileOpen = activeTabId !== undefined && activeTabId !== WELCOME_TAB_ID

  return (
    <footer className={styles.statusBar}>
      <div className={styles.side}>
        <span className={styles.remote}>
          <i className="codicon codicon-remote" />
        </span>
        <span className={styles.item}>
          <i className="codicon codicon-git-branch" />
          {BRANCH_NAME}
        </span>
        <span className={styles.item}>
          <i className="codicon codicon-error" />0
          <i className="codicon codicon-warning" />0
        </span>
        {hasNewsLoadError && (
          <span className={styles.item}>
            <i className="codicon codicon-warning" />
            Failed to load news
          </span>
        )}
      </div>
      <div className={styles.side}>
        {isFileOpen && (
          <>
            <span className={styles.item}>
              Ln {cursorPosition.lineNumber}, Col {cursorPosition.column}
            </span>
            {FILE_INFO_ITEMS.map((info) => (
              <span key={info} className={styles.item}>
                {info}
              </span>
            ))}
            <span className={styles.item}>
              {'{ } '}
              {getFileType(activeTabId).languageLabel}
            </span>
          </>
        )}
        {/* Z 키 모드 바꾸기. 설정 탭(#67)이 생기면 그쪽으로 옮긴다 */}
        <button
          type="button"
          className={styles.item}
          title={REVEAL_MODE_LABELS[revealMode].title}
          onClick={onToggleRevealMode}
        >
          <i className="codicon codicon-keyboard" />
          {REVEAL_MODE_LABELS[revealMode].label}
        </button>
        <span className={styles.item}>
          <i className="codicon codicon-bell" />
        </span>
      </div>
    </footer>
  )
}
