import type { SideBarView } from './useWorkbenchLayout'
import type { ContextMenuItem } from './ContextMenu'

// 타이틀바 메뉴 하나 (예: File과 그 안의 항목들)
export type AppMenu = {
  name: string
  items: ContextMenuItem[]
}

// 메뉴에서 실제로 동작하는 항목이 부를 함수들. Workbench가 만들어 TitleBar를 거쳐 넘겨준다
export type AppMenuActions = {
  onNewTerminal: () => void
  // File 메뉴 → 보고 있는 탭 닫기
  onCloseEditor: () => void
  // View → Command Palette, Go → Go to File
  onOpenCommandPalette: () => void
  // View 메뉴 → 사이드바에 그 화면 보여 주기
  onShowView: (view: SideBarView) => void
  // Help 메뉴 → Welcome.md 도움말 탭 다시 열기 (#201)
  onOpenWelcome: () => void
  // Help 메뉴 → 비개발자용 도움말 탭 열기
  onOpenEasyWelcome: () => void
  // Run 메뉴 → 서비스 소개·후원 창
  onRun: () => void
  // Help 메뉴 → 이용약관 / 개인정보처리방침 탭 열기
  onOpenTermsOfService: () => void
  onOpenPrivacyPolicy: () => void
  // Help 메뉴 → 단축키 안내 창 / 문의하기 창
  onOpenShortcuts: () => void
  onOpenContact: () => void
}

// 타이틀바 메뉴(File~Help) 내용. VSCode 메뉴를 줄여서 따라 했다.
// - 동작하는 항목: File → Close Editor, View 전부, Go → Go to File, Run → 서비스 소개 창, Terminal → New Terminal, Help → About을 뺀 전부
// - onSelect가 없는 항목은 아직 만들지 않은 것이라 누를 수 없다 (ContextMenu가 막는다)
// shortcut은 단축키를 OS 모양으로 바꾸는 함수 (usePlatform.ts의 useShortcutFormatter)
export function createAppMenus(
  actions: AppMenuActions,
  shortcut: (keys: string) => string,
): AppMenu[] {
  return [
    {
      name: 'File',
      items: [
        { label: 'New Text File', shortcut: shortcut('Cmd+N') },
        { label: 'New File...', shortcut: shortcut('Ctrl+Alt+Cmd+N') },
        { label: 'New Window', shortcut: shortcut('Cmd+Shift+N') },
        'separator',
        { label: 'Open...', shortcut: shortcut('Cmd+O') },
        { label: 'Open Folder...' },
        'separator',
        { label: 'Save', shortcut: shortcut('Cmd+S') },
        { label: 'Save As...', shortcut: shortcut('Cmd+Shift+S') },
        'separator',
        {
          label: 'Close Editor',
          shortcut: shortcut('Cmd+W'),
          onSelect: actions.onCloseEditor,
        },
      ],
    },
    {
      name: 'Edit',
      items: [
        { label: 'Undo', shortcut: shortcut('Cmd+Z') },
        { label: 'Redo', shortcut: shortcut('Cmd+Shift+Z') },
        'separator',
        { label: 'Cut', shortcut: shortcut('Cmd+X') },
        { label: 'Copy', shortcut: shortcut('Cmd+C') },
        { label: 'Paste', shortcut: shortcut('Cmd+V') },
        'separator',
        { label: 'Find', shortcut: shortcut('Cmd+F') },
        { label: 'Replace', shortcut: shortcut('Cmd+Alt+F') },
      ],
    },
    {
      name: 'Selection',
      items: [
        { label: 'Select All', shortcut: shortcut('Cmd+A') },
        { label: 'Expand Selection', shortcut: shortcut('Ctrl+Shift+Cmd+→') },
        { label: 'Shrink Selection', shortcut: shortcut('Ctrl+Shift+Cmd+←') },
        'separator',
        { label: 'Copy Line Up', shortcut: shortcut('Alt+Shift+↑') },
        { label: 'Copy Line Down', shortcut: shortcut('Alt+Shift+↓') },
      ],
    },
    {
      name: 'View',
      items: [
        {
          label: 'Command Palette...',
          shortcut: shortcut('Cmd+Shift+P'),
          onSelect: actions.onOpenCommandPalette,
        },
        'separator',
        {
          label: 'Explorer',
          shortcut: shortcut('Cmd+Shift+E'),
          onSelect: () => actions.onShowView('explorer'),
        },
        {
          label: 'Search',
          shortcut: shortcut('Cmd+Shift+F'),
          onSelect: () => actions.onShowView('search'),
        },
        {
          label: 'Extensions',
          shortcut: shortcut('Cmd+Shift+X'),
          onSelect: () => actions.onShowView('extensions'),
        },
        'separator',
        {
          label: 'Terminal',
          shortcut: shortcut('Ctrl+`'),
          onSelect: actions.onNewTerminal,
        },
      ],
    },
    {
      name: 'Go',
      items: [
        { label: 'Back', shortcut: shortcut('Ctrl+-') },
        { label: 'Forward', shortcut: shortcut('Ctrl+Shift+-') },
        'separator',
        {
          label: 'Go to File...',
          shortcut: shortcut('Cmd+P'),
          onSelect: actions.onOpenCommandPalette,
        },
        { label: 'Go to Line/Column...', shortcut: shortcut('Ctrl+G') },
      ],
    },
    {
      name: 'Run',
      items: [
        { label: 'Start Debugging', shortcut: 'F5', onSelect: actions.onRun },
        {
          label: 'Run Without Debugging',
          shortcut: shortcut('Ctrl+F5'),
          onSelect: actions.onRun,
        },
      ],
    },
    {
      name: 'Terminal',
      items: [
        {
          label: 'New Terminal',
          shortcut: shortcut('Ctrl+Shift+`'),
          onSelect: actions.onNewTerminal,
        },
        { label: 'Split Terminal', shortcut: shortcut('Cmd+\\') },
        'separator',
        { label: 'Run Task...' },
      ],
    },
    {
      name: 'Help',
      items: [
        { label: 'Welcome (도움말)', onSelect: actions.onOpenWelcome },
        {
          label: 'Welcome (비개발자용)',
          onSelect: actions.onOpenEasyWelcome,
        },
        'separator',
        {
          label: 'Keyboard Shortcuts Reference',
          onSelect: actions.onOpenShortcuts,
        },
        'separator',
        { label: '이용약관', onSelect: actions.onOpenTermsOfService },
        { label: '개인정보처리방침', onSelect: actions.onOpenPrivacyPolicy },
        'separator',
        { label: '문의하기...', onSelect: actions.onOpenContact },
        'separator',
        { label: 'About' },
      ],
    },
  ]
}
