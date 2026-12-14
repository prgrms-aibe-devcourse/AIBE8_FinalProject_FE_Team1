import { GameScreen } from './GameScreen'
import { IconButton } from './IconButton'
import type { WebTab } from './useEditorTabs'
import styles from './WebPageView.module.css'

// [React] props: 부모(EditorArea)가 넘겨주는 값
type WebPageViewProps = {
  // 이 탭이 기억하는 것 ({ kind: 'web', page: 'omok' })
  webTab: WebTab
  // 이 탭의 게임이 작은 창으로 떠 있으면 true. 이때는 게임 대신 안내 글을 보여 준다
  isInWindow: boolean
  // 창 모드 버튼을 누르면 이 탭의 게임을 작은 창으로 띄운다
  onOpenWindow: () => void
}

// 웹 페이지 탭 (#143). 코드 에디터가 아니라 `npm run dev`로 띄운 웹 페이지처럼 보인다:
// 위쪽 주소 줄(localhost 주소 + 창 모드 버튼) | 아래 게임 화면
export function WebPageView({
  webTab,
  isInWindow,
  onOpenWindow,
}: WebPageViewProps) {
  return (
    <div className={styles.webPageView}>
      <div className={styles.addressBar}>
        <i className="codicon codicon-globe" />
        <span className={styles.address}>localhost:5173/{webTab.page}</span>
        {/* [React] 이미 작은 창으로 떠 있으면 창 모드 버튼을 숨긴다 */}
        {!isInWindow && (
          <IconButton
            icon="multiple-windows"
            label="Open in Small Window"
            onClick={onOpenWindow}
          />
        )}
      </div>
      {/* [React] 조건 ? A : B: 작은 창으로 떠 있으면 안내 글, 아니면 게임 화면을 그린다 */}
      {isInWindow ? (
        <p className={styles.windowMessage}>창 모드로 전환되었습니다</p>
      ) : (
        <GameScreen page={webTab.page} />
      )}
    </div>
  )
}
