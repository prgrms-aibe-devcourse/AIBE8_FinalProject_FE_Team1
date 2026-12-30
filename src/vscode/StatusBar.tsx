import type { AuthState } from '../domains/member/useAuth'
import { getFileType } from './fileTypes'
import type { CursorPosition } from './NewsEditor'
import type { RevealMode } from './useRevealKey'
import { isFileTab } from './useEditorTabs'
import { useShortcutFormatter } from './usePlatform'
import { SalaryStatus } from './SalaryStatus'
import styles from './StatusBar.module.css'

type StatusBarProps = {
  // 오늘 찬 월급을 서버에서 읽을지 브라우저에서 읽을지 정한다
  authState: AuthState
  activeTabId: string | undefined
  cursorPosition: CursorPosition
  hasNewsLoadError: boolean
  // Alt+X 모드(누르고 있기 / 켜고 끄기). 누르면 다른 모드로 바뀐다
  revealMode: RevealMode
  onToggleRevealMode: () => void
}

// 상태바에 보이는 Alt+X 모드 이름과 마우스를 올렸을 때 설명. 키 이름은 OS 모양(⌥X / Alt+X)으로 앞에 붙인다
const REVEAL_MODE_LABELS: Record<RevealMode, { label: string; title: string }> =
  {
    hold: {
      label: 'Hold',
      title:
        '누르고 있는 동안만 뉴스를 봅니다. 누르면 켜고 끄기 모드로 바뀝니다',
    },
    toggle: {
      label: 'Toggle',
      title:
        '누를 때마다 뉴스를 켜고 끕니다. 누르면 누르고 있기 모드로 바뀝니다',
    },
  }

const BRANCH_NAME = 'main'
const FILE_INFO_ITEMS = ['Spaces: 2', 'UTF-8', 'LF']

export function StatusBar({
  authState,
  activeTabId,
  cursorPosition,
  hasNewsLoadError,
  revealMode,
  onToggleRevealMode,
}: StatusBarProps) {
  const isFileOpen = isFileTab(activeTabId)
  // 단축키를 지금 OS 모양(⌥X / Alt+X)으로 바꿔 주는 함수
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
        <SalaryStatus authState={authState} className={styles.item} />
        {/* Alt+X 모드 바꾸기. 설정 탭(#67)이 생기면 그쪽으로 옮긴다 */}
        <button
          type="button"
          className={styles.item}
          title={`${shortcut('Alt+X')}: ${REVEAL_MODE_LABELS[revealMode].title}`}
          onClick={onToggleRevealMode}
        >
          <i className="codicon codicon-keyboard" />
          {shortcut('Alt+X')}: {REVEAL_MODE_LABELS[revealMode].label}
        </button>
        <span className={styles.item}>
          <i className="codicon codicon-bell" />
        </span>
      </div>
    </footer>
  )
}
