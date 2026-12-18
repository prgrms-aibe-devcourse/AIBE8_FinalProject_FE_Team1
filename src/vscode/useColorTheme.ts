import { useEffect, useState } from 'react'
import {
  loadColorTheme,
  THEME_VARIABLE_NAMES,
  type ColorTheme,
  type TerminalColors,
} from './colorThemes'

// 색 테마를 화면에 적용하고, 터미널이 쓸 색을 돌려준다.
// 기본 테마는 <html data-color-theme>로 theme.css 블록을 고르고,
// 추가 테마는 그 위에 테마 파일의 색을 <html style>의 변수로 덮어쓴다
export function useColorTheme(
  colorTheme: ColorTheme,
): TerminalColors | undefined {
  const [terminalColors, setTerminalColors] = useState<TerminalColors>()

  useEffect(() => {
    // 테마 파일을 받는 사이에 다른 테마를 고르면, 늦게 도착한 앞 테마는 적용하지 않는다
    let isCurrent = true
    void loadColorTheme(colorTheme).then(
      ({ baseTheme, cssVariables, terminalColors }) => {
        if (!isCurrent) {
          return
        }
        const root = document.documentElement
        root.dataset.colorTheme = baseTheme
        THEME_VARIABLE_NAMES.forEach((name) => root.style.removeProperty(name))
        Object.entries(cssVariables).forEach(([name, color]) =>
          root.style.setProperty(name, color),
        )
        setTerminalColors(terminalColors)
      },
    )
    return () => {
      isCurrent = false
    }
  }, [colorTheme])

  return terminalColors
}
