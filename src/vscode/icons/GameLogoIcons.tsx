type IconProps = {
  size?: number
}

// Extensions 목록의 게임 로고 (#212). VSCode 확장 아이콘처럼 바탕 없이 모양으로 알아보게 그린다.
// 게임을 위장한 모습을 따른다: 오목 = 그래프 판, 천년의 대장간 = 노트북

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
