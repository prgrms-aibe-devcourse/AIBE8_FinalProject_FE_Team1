import { bundledThemes } from 'shiki/themes'

// 색 테마 (와이어프레임 P-09 a-4, UI-03·THEME-01).
// - 기본 3종: 화면 색은 styles/theme.css, 에디터 색은 NewsEditor.tsx, 터미널 색은 TERMINAL_COLORS
// - 추가 9종(#69): Shiki에 들어 있는 VSCode 테마 파일의 색(colors)을 그대로 읽어 화면·에디터·터미널에 쓴다
export const BASIC_COLOR_THEMES = [
  'dark-modern',
  'light-modern',
  'dark-high-contrast',
] as const
// 추가 테마 이름은 Shiki 테마 이름과 같다
export const EXTRA_COLOR_THEMES = [
  'dark-plus',
  'light-plus',
  'monokai',
  'solarized-dark',
  'solarized-light',
  'github-dark',
  'github-light',
  'dracula',
  'one-dark-pro',
] as const
export const COLOR_THEMES = [...BASIC_COLOR_THEMES, ...EXTRA_COLOR_THEMES]
export type BasicColorTheme = (typeof BASIC_COLOR_THEMES)[number]
export type ExtraColorTheme = (typeof EXTRA_COLOR_THEMES)[number]
export type ColorTheme = BasicColorTheme | ExtraColorTheme

export const DEFAULT_COLOR_THEME: ColorTheme = 'dark-modern'

// 설정 탭에 보이는 이름 (VSCode와 같은 이름)
export const COLOR_THEME_LABELS: Record<ColorTheme, string> = {
  'dark-modern': 'Dark Modern',
  'light-modern': 'Light Modern',
  'dark-high-contrast': 'Dark High Contrast',
  'dark-plus': 'Dark+',
  'light-plus': 'Light+',
  monokai: 'Monokai',
  'solarized-dark': 'Solarized Dark',
  'solarized-light': 'Solarized Light',
  'github-dark': 'GitHub Dark',
  'github-light': 'GitHub Light',
  dracula: 'Dracula',
  'one-dark-pro': 'One Dark Pro',
}

// Monaco에 등록하는 테마 이름
export function toEditorThemeName(colorTheme: ColorTheme): string {
  return `readme-${colorTheme}`
}

export type TerminalColors = {
  background: string
  foreground: string
  cursor: string
  selectionBackground: string
}

// 터미널(xterm.js) 색. VSCode 각 테마의 terminal.* 색과 같은 값
const TERMINAL_COLORS: Record<BasicColorTheme, TerminalColors> = {
  'dark-modern': {
    background: '#181818',
    foreground: '#cccccc',
    cursor: '#cccccc',
    selectionBackground: '#264f78',
  },
  'light-modern': {
    background: '#f8f8f8',
    foreground: '#3b3b3b',
    cursor: '#005fb8',
    selectionBackground: '#add6ff',
  },
  'dark-high-contrast': {
    background: '#000000',
    foreground: '#ffffff',
    cursor: '#ffffff',
    selectionBackground: '#ffffff40',
  },
}

// 테마를 적용하는 데 필요한 값
export type LoadedColorTheme = {
  // <html data-color-theme>에 넣을 기본 테마. 추가 테마에 없는 색은 이 테마 색을 쓴다
  baseTheme: BasicColorTheme
  // theme.css 변수 위에 덮어쓸 색 (기본 테마는 비어 있다)
  cssVariables: Record<string, string>
  terminalColors: TerminalColors
}

export function isExtraColorTheme(
  colorTheme: ColorTheme,
): colorTheme is ExtraColorTheme {
  return (EXTRA_COLOR_THEMES as readonly string[]).includes(colorTheme)
}

export async function loadColorTheme(
  colorTheme: ColorTheme,
): Promise<LoadedColorTheme> {
  if (!isExtraColorTheme(colorTheme)) {
    return {
      baseTheme: colorTheme,
      cssVariables: {},
      terminalColors: TERMINAL_COLORS[colorTheme],
    }
  }
  const theme = (await bundledThemes[colorTheme]()).default
  const colors = theme.colors ?? {}
  const baseTheme = theme.type === 'light' ? 'light-modern' : 'dark-modern'
  // 테마 파일에 없는 색은 비슷한 자리의 색, 그것도 없으면 기본 테마 색(theme.css)을 쓴다
  const findColor = (key: string) =>
    [key, ...(FALLBACK_COLOR_KEYS[key] ?? [])]
      .map((candidate) => colors[candidate])
      .find((color) => color !== undefined)

  const cssVariables: Record<string, string> = {}
  THEME_VARIABLE_NAMES.forEach((variableName) => {
    const color = findColor(toColorKey(variableName))
    if (color !== undefined) {
      cssVariables[variableName] = color
    }
  })

  const baseTerminal = TERMINAL_COLORS[baseTheme]
  const terminalBackground =
    colors['terminal.background'] ??
    findColor('panel.background') ??
    baseTerminal.background
  const terminalForeground =
    colors['terminal.foreground'] ??
    findColor('foreground') ??
    baseTerminal.foreground
  return {
    baseTheme,
    cssVariables,
    terminalColors: {
      background: terminalBackground,
      foreground: terminalForeground,
      cursor: colors['terminalCursor.foreground'] ?? terminalForeground,
      selectionBackground:
        colors['terminal.selectionBackground'] ??
        colors['editor.selectionBackground'] ??
        baseTerminal.selectionBackground,
    },
  }
}

// theme.css의 변수 이름을 VSCode 색 키로 바꾼다: '--vscode-activityBar-background' → 'activityBar.background'
function toColorKey(variableName: string): string {
  return variableName.replace('--vscode-', '').replace('-', '.')
}

// 테마 파일에 자주 빠져 있는 색은 비슷한 자리의 색을 차례로 찾아 쓴다
const FALLBACK_COLOR_KEYS: Record<string, string[]> = {
  foreground: ['editor.foreground'],
  'panel.background': ['editor.background'],
  'sideBar.background': ['editor.background'],
  'tab.activeBackground': ['editor.background'],
  'editorGroupHeader.tabsBackground': ['sideBar.background'],
  'tab.inactiveBackground': [
    'editorGroupHeader.tabsBackground',
    'sideBar.background',
  ],
  'titleBar.activeBackground': ['sideBar.background', 'editor.background'],
  'activityBar.background': ['sideBar.background', 'editor.background'],
  'statusBar.background': ['sideBar.background', 'editor.background'],
  'editorWidget.background': ['sideBar.background', 'editor.background'],
  'quickInput.background': ['editorWidget.background', 'sideBar.background'],
  'menu.background': ['editorWidget.background', 'editor.background'],
  'titleBar.activeForeground': ['foreground', 'editor.foreground'],
  'activityBar.foreground': ['foreground', 'editor.foreground'],
  'statusBar.foreground': ['foreground', 'editor.foreground'],
  'tab.activeForeground': ['foreground', 'editor.foreground'],
  'panelTitle.activeForeground': ['foreground', 'editor.foreground'],
  'icon.foreground': ['foreground', 'editor.foreground'],
  'menu.foreground': ['foreground', 'editor.foreground'],
}

// 추가 테마가 덮어쓸 수 있는 theme.css 변수 (글꼴 변수는 제외)
export const THEME_VARIABLE_NAMES = [
  '--vscode-foreground',
  '--vscode-descriptionForeground',
  '--vscode-focusBorder',
  '--vscode-sash-hoverBorder',
  '--vscode-icon-foreground',
  '--vscode-textLink-foreground',
  '--vscode-titleBar-activeBackground',
  '--vscode-titleBar-activeForeground',
  '--vscode-titleBar-border',
  '--vscode-commandCenter-background',
  '--vscode-commandCenter-border',
  '--vscode-activityBar-background',
  '--vscode-activityBar-border',
  '--vscode-activityBar-foreground',
  '--vscode-activityBar-inactiveForeground',
  '--vscode-activityBar-activeBorder',
  '--vscode-activityBarBadge-background',
  '--vscode-activityBarBadge-foreground',
  '--vscode-sideBar-background',
  '--vscode-sideBar-border',
  '--vscode-sideBarSectionHeader-border',
  '--vscode-list-hoverBackground',
  '--vscode-list-activeSelectionBackground',
  '--vscode-editor-background',
  '--vscode-editorGroupHeader-tabsBackground',
  '--vscode-editorGroupHeader-tabsBorder',
  '--vscode-tab-activeBackground',
  '--vscode-tab-activeForeground',
  '--vscode-tab-activeBorderTop',
  '--vscode-tab-inactiveBackground',
  '--vscode-tab-inactiveForeground',
  '--vscode-tab-border',
  '--vscode-panel-background',
  '--vscode-panel-border',
  '--vscode-panelTitle-activeBorder',
  '--vscode-panelTitle-activeForeground',
  '--vscode-panelTitle-inactiveForeground',
  '--vscode-statusBar-background',
  '--vscode-statusBar-border',
  '--vscode-statusBar-foreground',
  '--vscode-statusBarItem-hoverBackground',
  '--vscode-input-background',
  '--vscode-input-border',
  '--vscode-input-placeholderForeground',
  '--vscode-button-background',
  '--vscode-button-hoverBackground',
  '--vscode-button-foreground',
  '--vscode-toolbar-hoverBackground',
  '--vscode-widget-border',
  '--vscode-quickInput-background',
  '--vscode-quickInputList-focusBackground',
  '--vscode-quickInputList-focusForeground',
  '--vscode-button-secondaryBackground',
  '--vscode-button-secondaryHoverBackground',
  '--vscode-editorWidget-background',
  '--vscode-menu-background',
  '--vscode-menu-border',
  '--vscode-menu-selectionBackground',
  '--vscode-menu-selectionForeground',
  '--vscode-menu-separatorBackground',
  '--vscode-disabledForeground',
]
