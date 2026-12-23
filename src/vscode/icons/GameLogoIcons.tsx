type IconProps = {
  size?: number
}

// Extensions 목록의 게임 로고 (#212). VSCode 확장 아이콘처럼 바탕 없이 모양으로 알아보게 그린다.
// 게임을 위장한 모습을 따른다: 오목 = 그래프 판, 천년의 대장간 = 노트북,
// HTTP 상태 코드 = 서버 응답, 포트 번호 = 랜선 포트, 지뢰찾기 = 지뢰찾기 판

// 오목: 축과 점, 추세선이 있는 산점도 그래프
export function GraphLogoIcon({ size = 40 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      {/* 옅은 격자 */}
      <path
        d="M14 6 V32 M22 6 V32 M30 6 V32 M8 12 H36 M8 20 H36"
        stroke="#6b7280"
        strokeOpacity="0.35"
        strokeWidth="1"
      />
      {/* 왼쪽·아래 축 */}
      <path
        d="M7 5 V33 H37"
        fill="none"
        stroke="#c5c5c5"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* 추세선 */}
      <path
        d="M10 29 L35 9"
        stroke="#f2994a"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeDasharray="3 2.5"
      />
      {/* 점: 굵은 테두리 원과 얇은 원 (오목 판의 흑·백 돌 모양) */}
      <circle
        cx="13"
        cy="24"
        r="2.8"
        fill="none"
        stroke="#4ec9b0"
        strokeWidth="2.2"
      />
      <circle
        cx="20"
        cy="22"
        r="2.8"
        fill="none"
        stroke="#3794ff"
        strokeWidth="1.3"
      />
      <circle
        cx="24"
        cy="15"
        r="2.8"
        fill="none"
        stroke="#4ec9b0"
        strokeWidth="2.2"
      />
      <circle
        cx="31"
        cy="13"
        r="2.8"
        fill="none"
        stroke="#3794ff"
        strokeWidth="1.3"
      />
    </svg>
  )
}

// 천년의 대장간: 코드 줄이 있는 셀과 오른쪽 아래 주황 실행 버튼
export function NotebookLogoIcon({ size = 40 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <rect x="3" y="5" width="30" height="28" rx="4" fill="#2b2f3a" />
      {/* 왼쪽 실행 번호 칸 */}
      <rect x="3" y="5" width="7" height="28" rx="4" fill="#363b48" />
      {/* 코드 줄 3개 */}
      <rect x="13" y="11" width="10" height="2.6" rx="1.3" fill="#569cd6" />
      <rect x="25" y="11" width="5" height="2.6" rx="1.3" fill="#dcdcaa" />
      <rect x="13" y="17" width="14" height="2.6" rx="1.3" fill="#ce9178" />
      <rect x="13" y="23" width="8" height="2.6" rx="1.3" fill="#6a9955" />
      {/* 실행 버튼 */}
      <circle
        cx="31"
        cy="31"
        r="7.5"
        fill="#f37626"
        stroke="#1e1e1e"
        strokeWidth="1.5"
      />
      <path d="M29 27.6 L34.2 31 L29 34.4 Z" fill="#fff" />
    </svg>
  )
}

// HTTP 상태 코드: 200이 적힌 응답 창과 오른쪽 아래 초록 성공 표시
export function ResponseLogoIcon({ size = 40 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <rect x="3" y="5" width="32" height="27" rx="4" fill="#2b2f3a" />
      {/* 창 위쪽 띠와 점 3개 */}
      <path
        d="M3 12 V9 a4 4 0 0 1 4 -4 H31 a4 4 0 0 1 4 4 V12 Z"
        fill="#363b48"
      />
      <circle cx="7.5" cy="8.6" r="1.2" fill="#f14c4c" />
      <circle cx="11.5" cy="8.6" r="1.2" fill="#cca700" />
      <circle cx="15.5" cy="8.6" r="1.2" fill="#73c991" />
      {/* 상태 코드 */}
      <text
        x="6.5"
        y="23"
        fill="#4ec9b0"
        fontFamily="Menlo, Consolas, monospace"
        fontSize="10.5"
        fontWeight="700"
      >
        200
      </text>
      {/* 응답 내용 한 줄 */}
      <rect x="7" y="26" width="13" height="2.4" rx="1.2" fill="#ce9178" />
      {/* 성공 표시 */}
      <circle
        cx="31"
        cy="31"
        r="7.5"
        fill="#2ea043"
        stroke="#1e1e1e"
        strokeWidth="1.5"
      />
      <path
        d="M27.6 31.2 L30 33.6 L34.4 28.8"
        fill="none"
        stroke="#fff"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

// 포트 번호: 금색 단자가 있는 랜선 포트와 켜진 불빛 2개
export function SocketLogoIcon({ size = 40 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <rect x="4" y="4" width="32" height="32" rx="4" fill="#3b4252" />
      {/* 연결 불빛 */}
      <rect x="8" y="7.5" width="6" height="3" rx="1.2" fill="#73c991" />
      <rect x="26" y="7.5" width="6" height="3" rx="1.2" fill="#f2994a" />
      {/* 랜선이 들어가는 구멍: 아래 가운데가 계단처럼 좁아진다 */}
      <path
        d="M8 14 H32 V27 H27 V30 H24 V33 H16 V30 H13 V27 H8 Z"
        fill="#15181f"
        stroke="#6b7280"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      {/* 금색 단자 */}
      <path
        d="M11.5 14.5 V20 M14.9 14.5 V20 M18.3 14.5 V20 M21.7 14.5 V20 M25.1 14.5 V20 M28.5 14.5 V20"
        stroke="#e8c77c"
        strokeWidth="1.7"
      />
    </svg>
  )
}

// 지뢰찾기: 3 × 3 판. 연 칸의 숫자, 주황 깃발, 빨간 칸의 버그
export function MinesLogoIcon({ size = 40 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      {/* 아직 안 연 칸 */}
      <path
        d="M4 4 h10 v10 h-10 Z M26 4 h10 v10 h-10 Z M4 15 h10 v10 h-10 Z M15 26 h10 v10 h-10 Z"
        fill="#4b5365"
      />
      {/* 연 칸 */}
      <path
        d="M15 4 h10 v10 h-10 Z M15 15 h10 v10 h-10 Z M26 15 h10 v10 h-10 Z M4 26 h10 v10 h-10 Z"
        fill="#2b2f3a"
      />
      <g
        fontFamily="Menlo, Consolas, monospace"
        fontSize="8.5"
        fontWeight="700"
        textAnchor="middle"
      >
        <text x="20" y="12" fill="#3794ff">
          1
        </text>
        <text x="20" y="23" fill="#73c991">
          2
        </text>
        <text x="31" y="23" fill="#3794ff">
          1
        </text>
      </g>
      {/* 깃발 */}
      <path d="M7.6 6 V12.4" stroke="#c5c5c5" strokeWidth="1.3" />
      <path d="M8 5.8 L12.2 7.9 L8 10 Z" fill="#f2994a" />
      {/* 버그가 나온 칸: 다리 6개와 몸통 */}
      <rect x="26" y="26" width="10" height="10" fill="#c93c3c" />
      <path
        d="M27.6 28.6 L34.4 33.4 M34.4 28.6 L27.6 33.4 M27.2 31 H34.8"
        stroke="#fff"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <ellipse cx="31" cy="31" rx="2" ry="2.7" fill="#fff" />
    </svg>
  )
}
