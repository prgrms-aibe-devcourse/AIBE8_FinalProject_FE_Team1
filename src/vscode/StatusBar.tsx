import { getFileType } from './fileTypes'
import type { CursorPosition } from './NewsEditor'
import type { RevealMode } from './useRevealKey'
import { isFileTab } from './useEditorTabs'
import { useShortcutFormatter } from './usePlatform'
import styles from './StatusBar.module.css'

type StatusBarProps = {
  activeTabId: string | undefined
  cursorPosition: CursorPosition
  hasNewsLoadError: boolean
  // Z 키 모드(누르고 있기 / 켜고 끄기). 누르면 다른 모드로 바뀐다
  revealMode: RevealMode
  // Alt+Z로 위장 코드를 고치는 중이면 true. 고치는 중이라는 표시와 끝내는 키를 보여 준다
  isEditingDisguise: boolean
  onToggleRevealMode: () => void
}

// 상태바에 보이는 Z 키 모드 이름과 마우스를 올렸을 때 설명
const REVEAL_MODE_LABELS: Record<RevealMode, { label: string; title: string }> =
  {
    hold: {
      label: 'Z: Hold',
      title:
        'Z를 누르고 있는 동안만 뉴스를 봅니다. Alt+Z로 위장 코드를 고칠 수 있습니다. 누르면 켜고 끄기 모드로 바뀝니다',
    },
    toggle: {
      label: 'Z: Toggle',
      title:
        'Z를 누를 때마다 뉴스를 켜고 끕니다. Alt+Z로 위장 코드를 고칠 수 있습니다. 누르면 누르고 있기 모드로 바뀝니다',
    },
  }

const BRANCH_NAME = 'main'
const FILE_INFO_ITEMS = ['Spaces: 2', 'UTF-8', 'LF']

export function StatusBar({
  activeTabId,
  cursorPosition,
  hasNewsLoadError,
  revealMode,
  isEditingDisguise,
  onToggleRevealMode,
}: StatusBarProps) {
  const isFileOpen = isFileTab(activeTabId)
  // 단축키를 지금 OS 모양(⌥Z / Alt+Z)으로 바꿔 주는 함수
  const shortcut = useShortcutFormatter()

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
        {/* [React] 위장 코드를 고치는 동안에만 "고치는 중" 표시와 끝내는 키를 보여 준다 */}
        {isEditingDisguise && (
          <span className={styles.item}>
            <i className="codicon codicon-edit" />
            Editing disguise · {shortcut('Alt+Z')} to finish
          </span>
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
