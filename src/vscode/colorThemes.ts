// 색 테마 (와이어프레임 P-09 a-4, UI-03). 화면 색은 styles/theme.css의 변수,
// 에디터 색은 NewsEditor.tsx의 Monaco 테마, 터미널 색은 아래 TERMINAL_COLORS가 맡는다
export const COLOR_THEMES = [
  'dark-modern',
  'light-modern',
  'dark-high-contrast',
] as const
export type ColorTheme = (typeof COLOR_THEMES)[number]

export const DEFAULT_COLOR_THEME: ColorTheme = 'dark-modern'

// 설정 탭에 보이는 이름 (VSCode와 같은 이름)
export const COLOR_THEME_LABELS: Record<ColorTheme, string> = {
  'dark-modern': 'Dark Modern',
  'light-modern': 'Light Modern',
  'dark-high-contrast': 'Dark High Contrast',
}

// Monaco에 등록하는 테마 이름
export function toEditorThemeName(colorTheme: ColorTheme): string {
  return `readme-${colorTheme}`
}

// 터미널(xterm.js) 색. VSCode 각 테마의 terminal.* 색과 같은 값
export const TERMINAL_COLORS: Record<
  ColorTheme,
  {
    background: string
    foreground: string
    cursor: string
    selectionBackground: string
  }
> = {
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
