import { useState } from 'react'
import { GAME_PAGES, GAMES, type GamePage } from '../domains/game/games'
import {
  GraphLogoIcon,
  MinesLogoIcon,
  NotebookLogoIcon,
  ResponseLogoIcon,
  SocketLogoIcon,
} from './icons/GameLogoIcons'
import styles from './ExtensionsView.module.css'

// 게임 정보의 logo 이름 → 그림
const GAME_LOGOS = {
  graph: <GraphLogoIcon />,
  notebook: <NotebookLogoIcon />,
  response: <ResponseLogoIcon />,
  socket: <SocketLogoIcon />,
  mines: <MinesLogoIcon />,
}

// [React] props: 부모(Workbench)가 넘겨주는 값
type ExtensionsViewProps = {
  // 게임 한 칸을 누르면 그 게임의 웹 페이지 탭을 연다
  onOpenGame: (page: GamePage) => void
}

// 사이드바 Extensions 화면 (#143). VSCode 확장 목록 모양으로 미니게임 5개를 보여 준다.
// 설치 단계가 없어서 Install 버튼 대신 칸을 누르면 바로 게임이 열린다 (비로그인도 가능)
export function ExtensionsView({ onOpenGame }: ExtensionsViewProps) {
  // [React] useState: 검색창에 쓴 글자. 바뀔 때마다 이름이나 설명에 그 글자가 든 게임만 다시 그린다
  const [keyword, setKeyword] = useState('')
  const matchedPages = GAME_PAGES.filter((page) =>
    `${GAMES[page].name} ${GAMES[page].description}`
      .toLowerCase()
      .includes(keyword.trim().toLowerCase()),
  )
  return (
    <div className={styles.extensionsView}>
      <input
        className={styles.input}
        placeholder="Search Extensions in Marketplace"
        value={keyword}
        onChange={(event) => setKeyword(event.target.value)}
      />
      <div className={styles.sectionTitle}>
        <i className="codicon codicon-chevron-down" />
        Installed
        <span className={styles.count}>{matchedPages.length}</span>
      </div>
      <ul className={styles.list}>
        {/* [React] map: 게임 이름표 배열을 돌면서 한 칸씩 그린다. key는 React가 칸을 구분하는 값 */}
        {matchedPages.map((page) => {
          const game = GAMES[page]
          return (
            <li key={page}>
              {/* [React] onClick: 칸을 누르면 Workbench에 어떤 게임인지 알려 웹 페이지 탭을 연다 */}
              <button
                type="button"
                className={styles.item}
                onClick={() => onOpenGame(page)}
              >
                <span className={styles.logo}>{GAME_LOGOS[game.logo]}</span>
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
      {matchedPages.length === 0 && (
        <p className={styles.empty}>No extensions found.</p>
      )}
    </div>
  )
}
