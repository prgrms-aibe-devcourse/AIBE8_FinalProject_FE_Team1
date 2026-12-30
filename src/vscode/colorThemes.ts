import type { ThemeRegistration } from 'shiki'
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

// IntelliJ 화면(src/intellij)의 에디터에만 쓰는 테마 이름.
// COLOR_THEMES에 넣지 않아서 설정 화면 목록에 나오지 않고 저장된 값으로도 고를 수 없다
export const ISLANDS_DARK_THEME_NAME = 'islands-dark'
// 에디터(NewsEditor)가 받을 수 있는 테마: 설정에서 고르는 테마 + IntelliJ 화면 테마
export type EditorColorTheme = ColorTheme | typeof ISLANDS_DARK_THEME_NAME

// Monaco에 등록하는 테마 이름
export function toEditorThemeName(colorTheme: EditorColorTheme): string {
  return `teum-${colorTheme}`
}

const ISLANDS_TEXT = '#BCBEC4'
const ISLANDS_KEYWORD = '#CF8E6D'
const ISLANDS_STRING = '#6AAB73'
const ISLANDS_FIELD = '#C77DBB'

// 괄호 짝 색(editorBracketHighlight)을 모두 글자색으로 두어 무지개색 괄호를 끈다
export const ISLANDS_DARK_THEME: ThemeRegistration = {
  name: toEditorThemeName(ISLANDS_DARK_THEME_NAME),
  type: 'dark',
  colors: {
    'editor.background': '#191A1C',
    'editor.foreground': ISLANDS_TEXT,
    'editor.lineHighlightBackground': '#1F2024',
    'editor.lineHighlightBorder': '#00000000',
    'editor.selectionBackground': '#214283',
    'editor.wordHighlightBackground': '#373B39',
    'editor.wordHighlightStrongBackground': '#373B39',
    'editorCursor.foreground': '#CED0D6',
    'editorLineNumber.foreground': '#4B5059',
    'editorLineNumber.activeForeground': '#A1A3AB',
    'editorIndentGuide.background1': '#323438',
    'editorIndentGuide.activeBackground1': '#4E5157',
    'editorBracketMatch.background': '#43454A',
    'editorBracketMatch.border': '#00000000',
    'editorBracketHighlight.foreground1': ISLANDS_TEXT,
    'editorBracketHighlight.foreground2': ISLANDS_TEXT,
    'editorBracketHighlight.foreground3': ISLANDS_TEXT,
    'editorBracketHighlight.unexpectedBracket.foreground': ISLANDS_TEXT,
  },
  settings: [
    { settings: { background: '#191A1C', foreground: ISLANDS_TEXT } },
    {
      scope: [
        'keyword',
        'storage.modifier',
        'storage.type.primitive',
        'constant.language',
        'constant.character.escape',
        'variable.language',
        'entity.name.tag.yaml',
      ],
      settings: { foreground: ISLANDS_KEYWORD },
    },
    // Java 문법은 패키지 이름과 import한 이름도 storage.modifier로 나눠서 글자색으로 되돌린다
    {
      scope: [
        'keyword.operator',
        'storage.modifier.package',
        'storage.modifier.import',
      ],
      settings: { foreground: ISLANDS_TEXT },
    },
    {
      scope: ['string', 'markup.inline.raw'],
      settings: { foreground: ISLANDS_STRING },
    },
    {
      scope: 'string.quoted constant.character.escape',
      settings: { foreground: ISLANDS_KEYWORD },
    },
    { scope: 'constant.numeric', settings: { foreground: '#2AACB8' } },
    { scope: 'comment', settings: { foreground: '#7A7E85' } },
    {
      scope: 'comment.block.javadoc',
      settings: { foreground: '#5F826B', fontStyle: 'italic' },
    },
    {
      scope: 'keyword.other.documentation.javadoc',
      settings: { foreground: '#67A37C', fontStyle: 'italic' },
    },
    {
      scope: [
        'storage.type.annotation',
        'meta.declaration.annotation punctuation.definition.annotation',
      ],
      settings: { foreground: '#B3AE60' },
    },
    // 메서드는 선언할 때만 파란색이고 부를 때는 글자색이다
    {
      scope: 'meta.method.identifier entity.name.function',
      settings: { foreground: '#56A8F5' },
    },
    // 필드는 보라색, 메서드 안의 지역 변수는 글자색
    {
      scope: ['variable.other.definition', 'variable.other.object.property'],
      settings: { foreground: ISLANDS_FIELD },
    },
    {
      scope: 'meta.method.body variable.other.definition',
      settings: { foreground: ISLANDS_TEXT },
    },
    // JavaScript, TypeScript, Python: const, function, class, new, typeof 같은 예약어.
    // Java는 클래스 이름도 storage.type으로 나눠서, storage.type 전체를 칠하지 않고 하나씩 적는다
    {
      scope: [
        'storage.type.js',
        'storage.type.ts',
        'storage.type.tsx',
        'storage.type.class',
        'storage.type.enum',
        'storage.type.function',
        'storage.type.interface',
        'storage.type.type',
        'keyword.operator.expression',
        'keyword.operator.logical.python',
        'keyword.operator.new',
      ],
      settings: { foreground: ISLANDS_KEYWORD },
    },
    {
      scope: 'storage.type.function.arrow',
      settings: { foreground: ISLANDS_TEXT },
    },
    {
      scope: [
        'meta.definition.function entity.name.function',
        'meta.definition.method entity.name.function',
        'meta.definition.variable entity.name.function',
        'entity.name.function.python',
      ],
      settings: { foreground: '#56A8F5' },
    },
    // HTML과 JSX 태그, CSS 선택자
    {
      scope: [
        'entity.name.tag.html',
        'entity.name.tag.js',
        'entity.name.tag.tsx',
        'entity.name.tag.css',
        'entity.other.attribute-name.class.css',
        'support.class.component',
      ],
      settings: { foreground: '#D5B778' },
    },
    {
      scope: 'support.type.property-name.json',
      settings: { foreground: ISLANDS_FIELD },
    },
    { scope: 'markup.heading', settings: { foreground: ISLANDS_FIELD } },
    { scope: 'markup.bold', settings: { fontStyle: 'bold' } },
    { scope: 'markup.underline.link', settings: { foreground: '#56A8F5' } },
  ],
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

// IntelliJ 화면의 터미널 색
export const ISLANDS_TERMINAL_COLORS: TerminalColors = {
  background: '#191a1c',
  foreground: '#bcbec4',
  cursor: '#ced0d6',
  selectionBackground: '#2a4371',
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
