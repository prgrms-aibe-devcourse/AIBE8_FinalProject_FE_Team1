// 단축키 하나
// - keys: platform.ts의 formatShortcut이 읽는 모양 (예: 'Cmd+Alt+B')
// - isImportant: 굵게 보여 줄지
type Shortcut = {
  keys: string
  action: string
  isImportant?: boolean
}

// 화면에서 실제로 동작하는 단축키 (useWorkbenchLayout·useRevealKey·Workbench가 받는 키와 맞춘다).
// 도움말(welcomeGuide.ts)의 표와 단축키 안내 창(ShortcutsDialog)이 같이 쓴다
export const SHORTCUTS: Shortcut[] = [
  {
    keys: 'Alt+X',
    action: '뉴스 보기 (누르고 있는 동안)',
    isImportant: true,
  },
  { keys: 'Cmd+P', action: '파일 · 기사 검색' },
  { keys: 'Cmd+B', action: '왼쪽 사이드바 열기/닫기' },
  { keys: 'Cmd+J', action: '터미널 열기/닫기' },
  { keys: 'Cmd+Alt+B', action: 'AI agent 창 열기/닫기' },
  { keys: 'Cmd+,', action: '설정 (테마 바꾸기)' },
]
