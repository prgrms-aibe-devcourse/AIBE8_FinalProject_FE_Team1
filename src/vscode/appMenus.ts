import type { SideBarView } from './useWorkbenchLayout'
import type { ContextMenuItem } from './ContextMenu'

// 타이틀바 메뉴 하나 (예: File과 그 안의 항목들)
export type AppMenu = {
  name: string
  items: ContextMenuItem[]
}

// 메뉴를 눌렀을 때 부를 함수들. Workbench가 만들어 TitleBar를 거쳐 넘겨준다
export type AppMenuActions = {
  // File
  onNewFile: () => void
  onSave: () => void
  onCloseEditor: () => void
  // Edit·Selection·Go to Line: 에디터에 그 이름의 명령을 시킨다 (Monaco 명령 이름)
  onRunEditorCommand: (commandId: string) => void
  // File → Open, View → Command Palette, Go → Go to File
  onOpenCommandPalette: () => void
  // View: 사이드바에 그 화면 보여 주기, 터미널 보여 주기
  onShowView: (view: SideBarView) => void
  onShowTerminal: () => void
  // Go: 갈 곳이 없으면 undefined
  onGoBack: (() => void) | undefined
  onGoForward: (() => void) | undefined
  // Run, Help → About: 서비스 소개 창
  onRun: () => void
  onNewTerminal: () => void
  // Help
  onOpenWelcome: () => void
  onOpenEasyWelcome: () => void
  onOpenTermsOfService: () => void
  onOpenPrivacyPolicy: () => void
  onOpenShortcuts: () => void
  onOpenContact: () => void
}

// 타이틀바 메뉴(File~Help) 내용. VSCode 메뉴에서 이 서비스가 실제로 할 수 있는 것만 골랐다
// shortcut은 단축키를 OS 모양으로 바꾸는 함수 (usePlatform.ts의 useShortcutFormatter)
export function createAppMenus(
  actions: AppMenuActions,
  shortcut: (keys: string) => string,
): AppMenu[] {
  return [
    {
      name: 'File',
      items: [
        {
          label: 'New File...',
          shortcut: shortcut('Ctrl+Alt+Cmd+N'),
          onSelect: actions.onNewFile,
        },
        {
          label: 'New Window',
          shortcut: shortcut('Cmd+Shift+N'),
          onSelect: () => window.open(window.location.href, '_blank'),
        },
        'separator',
        {
          label: 'Open...',
          shortcut: shortcut('Cmd+O'),
          onSelect: actions.onOpenCommandPalette,
        },
        'separator',
        {
          label: 'Save',
          shortcut: shortcut('Cmd+S'),
          onSelect: actions.onSave,
        },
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
        {
          label: 'Undo',
          shortcut: shortcut('Cmd+Z'),
          onSelect: () => actions.onRunEditorCommand('undo'),
        },
        {
          label: 'Redo',
          shortcut: shortcut('Cmd+Shift+Z'),
          onSelect: () => actions.onRunEditorCommand('redo'),
        },
        'separator',
        {
          label: 'Cut',
          shortcut: shortcut('Cmd+X'),
          onSelect: () =>
            actions.onRunEditorCommand('editor.action.clipboardCutAction'),
        },
        {
          label: 'Copy',
          shortcut: shortcut('Cmd+C'),
          onSelect: () =>
            actions.onRunEditorCommand('editor.action.clipboardCopyAction'),
        },
        {
          label: 'Paste',
          shortcut: shortcut('Cmd+V'),
          onSelect: () =>
            actions.onRunEditorCommand('editor.action.clipboardPasteAction'),
        },
        'separator',
        {
          label: 'Find',
          shortcut: shortcut('Cmd+F'),
          onSelect: () => actions.onRunEditorCommand('actions.find'),
        },
        {
          label: 'Replace',
          shortcut: shortcut('Cmd+Alt+F'),
          onSelect: () =>
            actions.onRunEditorCommand('editor.action.startFindReplaceAction'),
        },
      ],
    },
    {
      name: 'Selection',
      items: [
        {
          label: 'Select All',
          shortcut: shortcut('Cmd+A'),
          onSelect: () => actions.onRunEditorCommand('editor.action.selectAll'),
        },
        {
          label: 'Expand Selection',
          shortcut: shortcut('Ctrl+Shift+Cmd+→'),
          onSelect: () =>
            actions.onRunEditorCommand('editor.action.smartSelect.expand'),
        },
        {
          label: 'Shrink Selection',
          shortcut: shortcut('Ctrl+Shift+Cmd+←'),
          onSelect: () =>
            actions.onRunEditorCommand('editor.action.smartSelect.shrink'),
        },
        'separator',
        {
          label: 'Copy Line Up',
          shortcut: shortcut('Alt+Shift+↑'),
          onSelect: () =>
            actions.onRunEditorCommand('editor.action.copyLinesUpAction'),
        },
        {
          label: 'Copy Line Down',
          shortcut: shortcut('Alt+Shift+↓'),
          onSelect: () =>
            actions.onRunEditorCommand('editor.action.copyLinesDownAction'),
        },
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
          onSelect: actions.onShowTerminal,
        },
      ],
    },
    {
      name: 'Go',
      items: [
        {
          label: 'Back',
          shortcut: shortcut('Ctrl+-'),
          isDisabled: !actions.onGoBack,
          onSelect: actions.onGoBack,
        },
        {
          label: 'Forward',
          shortcut: shortcut('Ctrl+Shift+-'),
          isDisabled: !actions.onGoForward,
          onSelect: actions.onGoForward,
        },
        'separator',
        {
          label: 'Go to File...',
          shortcut: shortcut('Cmd+P'),
          onSelect: actions.onOpenCommandPalette,
        },
        {
          label: 'Go to Line/Column...',
          shortcut: shortcut('Ctrl+G'),
          onSelect: () => actions.onRunEditorCommand('editor.action.gotoLine'),
        },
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
        { label: 'About', onSelect: actions.onRun },
      ],
    },
  ]
}
