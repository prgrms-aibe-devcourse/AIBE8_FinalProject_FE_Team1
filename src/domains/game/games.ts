// Extensions 패널에 보이는 미니게임 목록 (#143).
// 설치 단계가 없다. 모든 게임이 처음부터 들어 있고, 목록에서 누르면 웹 페이지 탭으로 바로 열린다.
// 비로그인도 게임을 할 수 있다 (전적·기록 저장은 로그인 회원만)

// 게임 이름표. 웹 페이지 탭 id('web://omok')와 작은 창 정보({ content: 'omok' })에 들어간다
export const GAME_PAGES = [
  'omok',
  'forge',
  'http-status',
  'port',
  'minesweeper',
] as const
export type GamePage = (typeof GAME_PAGES)[number]

export type Game = {
  // 목록·탭·작은 창 제목에 보이는 이름
  name: string
  // 목록에서 이름 아래 한 줄 설명
  description: string
  // 목록에서 설명 아래 작게 보이는 만든 곳 (VSCode 확장의 게시자 자리)
  publisher: string
  // 탭에 보이는 아이콘 (Codicon 이름)
  icon: string
  // 목록 왼쪽의 큰 로고 (#212): graph(그래프 판) · notebook(노트북) · response(서버 응답) ·
  // socket(랜선 포트) · mines(지뢰찾기 판). 그림은 vscode/icons/GameLogoIcons.tsx
  logo: 'graph' | 'notebook' | 'response' | 'socket' | 'mines'
}

// 이름표로 게임 정보를 찾는다. 목록 순서는 GAME_PAGES 순서다.
// HTTP 상태 코드 · 포트 번호 · 지뢰찾기는 혼자 하는 게임이라 랭킹 없이 내 최고 기록만 남긴다
export const GAMES: Record<GamePage, Game> = {
  omok: {
    name: '오목',
    description: '친구와 실시간으로 두는 오목',
    publisher: 'teum',
    icon: 'circle-large-filled',
    logo: 'graph',
  },
  forge: {
    name: '천년의 대장간',
    description: '무기를 강화해 컬렉션을 모으는 게임',
    publisher: 'teum',
    icon: 'tools',
    logo: 'notebook',
  },
  'http-status': {
    name: 'HTTP 상태 코드',
    description: '응답 줄의 빈칸을 채우는 10문제 퀴즈',
    publisher: 'teum',
    icon: 'globe',
    logo: 'response',
  },
  port: {
    name: '포트 번호',
    description: '기본 포트와 서비스를 짝짓는 10문제 퀴즈',
    publisher: 'teum',
    icon: 'plug',
    logo: 'socket',
  },
  minesweeper: {
    name: '지뢰찾기',
    description: '버그가 숨은 칸을 피해 판을 여는 게임',
    publisher: 'teum',
    icon: 'bug',
    logo: 'mines',
  },
}

// 문자열이 게임 이름표인지 (웹 페이지 탭 id를 풀어 읽을 때 쓴다)
export function isGamePage(value: string): value is GamePage {
  return (GAME_PAGES as readonly string[]).includes(value)
}

// 이름이나 설명에 그 글자가 든 게임만 고른다. 빈 글이면 모두 나온다
export function searchGamePages(keyword: string): GamePage[] {
  return GAME_PAGES.filter((page) =>
    `${GAMES[page].name} ${GAMES[page].description}`
      .toLowerCase()
      .includes(keyword.trim().toLowerCase()),
  )
}
