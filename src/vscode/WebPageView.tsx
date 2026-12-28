import type { GamePage } from '../domains/game/games'
import { AddressBar } from './AddressBar'
import { GameScreen } from './GameScreen'
import { IconButton } from './IconButton'
import styles from './WebPageView.module.css'

// [React] props: 부모(EditorArea)가 넘겨주는 값
type WebPageViewProps = {
  // 이 탭에 그릴 게임 (예: 'omok')
  page: GamePage
  // 이 탭의 게임이 작은 창으로 떠 있으면 true. 이때는 게임 대신 안내 글을 보여 준다
  isInWindow: boolean
  // 창 모드 버튼을 누르면 이 탭의 게임을 작은 창으로 띄운다
  onOpenWindow: (page: GamePage) => void
}

// 게임 웹 페이지 탭 (#143). 코드 에디터가 아니라 `npm run dev`로 띄운 웹 페이지처럼 보인다:
// 위쪽 주소 줄(localhost 주소 + 창 모드 버튼) | 아래 게임 화면
export function WebPageView({
  page,
  isInWindow,
  onOpenWindow,
}: WebPageViewProps) {
  return (
    <div className={styles.webPageView}>
      <AddressBar
        path={page}
        rightButtons={
          // [React] 이미 작은 창으로 떠 있으면 창 모드 버튼을 숨긴다
          !isInWindow && (
            <IconButton
              icon="multiple-windows"
              label="Open in Small Window"
              onClick={() => onOpenWindow(page)}
            />
          )
        }
      />
      {/* [React] 조건 ? A : B: 작은 창으로 떠 있으면 안내 글, 아니면 게임 화면을 그린다 */}
      {isInWindow ? (
        <p className={styles.windowMessage}>창 모드로 전환되었습니다</p>
      ) : (
        <GameScreen page={page} />
      )}
    </div>
  )
}
