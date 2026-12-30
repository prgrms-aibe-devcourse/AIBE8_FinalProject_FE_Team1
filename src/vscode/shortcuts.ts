import type { IdeMode } from './ideMode'

// 단축키 하나
// - keys: platform.ts의 formatShortcut이 읽는 모양 (예: 'Cmd+Alt+B')
// - isImportant: 굵게 보여 줄지
export type Shortcut = {
  keys: string
  action: string
  isImportant?: boolean
}

const REVEAL_SHORTCUT: Shortcut = {
  keys: 'Alt+X',
  action: '뉴스 보기 (누르고 있는 동안)',
  isImportant: true,
}
const SETTINGS_SHORTCUT: Shortcut = {
  keys: 'Cmd+,',
  action: '설정 (테마 바꾸기)',
}

// 화면에서 실제로 동작하는 단축키 (useWorkbenchLayout·useRevealKey·useWorkbench가 받는 키와 맞춘다).
// 도움말(welcomeGuide.ts)의 표와 단축키 안내 창(ShortcutsDialog)이 같이 쓴다
export const SHORTCUTS: Record<IdeMode, Shortcut[]> = {
  vscode: [
    REVEAL_SHORTCUT,
    { keys: 'Cmd+P', action: '파일 · 기사 검색' },
    { keys: 'Cmd+B', action: '왼쪽 사이드바 열기/닫기' },
    { keys: 'Cmd+J', action: '터미널 열기/닫기' },
    { keys: 'Cmd+Alt+B', action: 'AI agent 창 열기/닫기' },
    SETTINGS_SHORTCUT,
  ],
  // IntelliJ 화면은 창 이름이 다르고, useIdeShortcuts.ts의 단축키가 더 있다
  intellij: [
    REVEAL_SHORTCUT,
    { keys: 'Shift+Shift', action: '파일 · 기사 검색 (두 번 누르기)' },
    { keys: 'Cmd+P', action: '파일 · 기사 검색' },
    { keys: 'Cmd+B', action: '왼쪽 창 열기/닫기' },
    { keys: 'Alt+F12', action: '터미널 열기/닫기' },
    { keys: 'Cmd+J', action: '아래쪽 창 열기/닫기' },
    { keys: 'Cmd+Alt+B', action: 'AI Chat 창 열기/닫기' },
    SETTINGS_SHORTCUT,
  ],
}
