import { GAME_PAGES, GAMES, type GamePage } from '../domains/game/games'
import { GraphLogoIcon, NotebookLogoIcon } from './icons/GameLogoIcons'
import styles from './ExtensionsView.module.css'

// 게임 정보의 logo 이름 → 그림
const GAME_LOGOS = {
  graph: <GraphLogoIcon />,
  notebook: <NotebookLogoIcon />,
}

// [React] props: 부모(Workbench)가 넘겨주는 값
type ExtensionsViewProps = {
  // 게임 한 칸을 누르면 그 게임의 웹 페이지 탭을 연다
  onOpenGame: (page: GamePage) => void
}

// 사이드바 Extensions 화면 (#143). VSCode 확장 목록 모양으로 미니게임 5개를 보여 준다.
// 설치 단계가 없어서 Install 버튼 대신 칸을 누르면 바로 게임이 열린다 (비로그인도 가능)
export function ExtensionsView({ onOpenGame }: ExtensionsViewProps) {
  return (
    <div className={styles.extensionsView}>
      {/* 검색창은 VSCode 모양만 보여 준다 (게임이 5개뿐이라 검색은 만들지 않는다) */}
      <input
        className={styles.input}
        placeholder="Search Extensions in Marketplace"
      />
      <div className={styles.sectionTitle}>
        <i className="codicon codicon-chevron-down" />
        Installed
        <span className={styles.count}>{GAME_PAGES.length}</span>
      </div>
      <ul className={styles.list}>
        {/* [React] map: 게임 이름표 배열을 돌면서 한 칸씩 그린다. key는 React가 칸을 구분하는 값 */}
        {GAME_PAGES.map((page) => {
          const game = GAMES[page]
          return (
            <li key={page}>
              {/* [React] onClick: 칸을 누르면 Workbench에 어떤 게임인지 알려 웹 페이지 탭을 연다 */}
              <button
                type="button"
                className={styles.item}
                onClick={() => onOpenGame(page)}
              >
                {/* [React] 조건 ? A : B: 로고가 있는 게임은 위장 모습의 그림, 없으면 Codicon 아이콘 */}
                {game.logo === undefined ? (
                  <i
                    className={`codicon codicon-${game.icon} ${styles.icon}`}
                  />
                ) : (
                  <span className={styles.logo}>{GAME_LOGOS[game.logo]}</span>
                )}
                <span className={styles.texts}>
                  <span className={styles.name}>{game.name}</span>
                  <span className={styles.description}>{game.description}</span>
                  <span className={styles.publisher}>{game.publisher}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
