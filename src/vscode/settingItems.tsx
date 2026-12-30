import type { ReactNode } from 'react'
import {
  COLOR_THEME_LABELS,
  COLOR_THEMES,
  type ColorTheme,
} from './colorThemes'
import { FontSizeInput } from './FontSizeInput'
import { IDE_MODE_LABELS, IDE_MODES, type IdeMode } from './ideMode'
import { ICON_THEME_LABELS, ICON_THEMES, type IconTheme } from './useIconTheme'
import {
  FOLDER_STRUCTURE_THEMES,
  WORKSPACE_LAYOUTS,
  type FolderStructureTheme,
} from './workspaceLayout'
import type { Platform } from './platform'
import type { RevealMode } from './useRevealKey'
import type { WorkbenchState } from './useWorkbench'
import styles from './SettingsPage.module.css'

// 설정 모달에서 바꿀 수 있는 값과 바꾸는 함수. 값은 Workbench가 가지고 있다
export type SettingsValues = {
  ideMode: IdeMode
  onIdeModeChange: (ideMode: IdeMode) => void
  colorTheme: ColorTheme
  onColorThemeChange: (colorTheme: ColorTheme) => void
  iconTheme: IconTheme
  onIconThemeChange: (iconTheme: IconTheme) => void
  folderStructureTheme: FolderStructureTheme
  onFolderStructureThemeChange: (theme: FolderStructureTheme) => void
  fontSize: number
  onFontSizeChange: (fontSize: number) => void
  platform: Platform
  onPlatformChange: (platform: Platform) => void
  revealMode: RevealMode
  onRevealModeChange: (mode: RevealMode) => void
  onResetLayout: () => void
}

export type SettingSection =
  'Commonly Used' | 'Appearance' | 'Window' | 'Editor'

export type SettingItem = {
  // 이 설정이 보이는 목차. VSCode처럼 자주 쓰는 설정은 Commonly Used에도 보인다
  sections: SettingSection[]
  title: string
  description: string
  control: ReactNode
  // IntelliJ 화면에서는 색과 아이콘이 정해져 있어 골라도 바뀌는 것이 없는 설정
  isVscodeOnly?: boolean
}

export const SETTING_SECTIONS: SettingSection[] = [
  'Commonly Used',
  'Appearance',
  'Window',
  'Editor',
]

// useWorkbench의 결과에서 설정에 필요한 값만 모은다. VSCode 화면과 IntelliJ 화면의 설정 창이 같이 쓴다
export function toSettingsValues(workbench: WorkbenchState): SettingsValues {
  return {
    ideMode: workbench.ideMode,
    onIdeModeChange: workbench.changeIdeMode,
    colorTheme: workbench.colorTheme,
    onColorThemeChange: workbench.setColorTheme,
    iconTheme: workbench.iconTheme,
    onIconThemeChange: workbench.setIconTheme,
    folderStructureTheme: workbench.folderStructureTheme,
    onFolderStructureThemeChange: workbench.changeFolderStructureTheme,
    fontSize: workbench.fontSize,
    onFontSizeChange: workbench.setFontSize,
    platform: workbench.platform,
    onPlatformChange: workbench.setPlatform,
    revealMode: workbench.revealMode,
    onRevealModeChange: workbench.setRevealMode,
    onResetLayout: workbench.resetLayout,
  }
}

// 검색어가 있으면 모든 목차에서 제목·설명으로 찾고, 없으면 고른 목차의 설정만 돌려준다
export function findSettingItems(
  settings: SettingsValues,
  section: SettingSection | undefined,
  query: string,
): SettingItem[] {
  const keyword = query.trim().toLowerCase()
  return getSettingItems(settings).filter((item) =>
    keyword === ''
      ? section !== undefined && item.sections.includes(section)
      : `${item.title} ${item.description}`.toLowerCase().includes(keyword),
  )
}

function getSettingItems(settings: SettingsValues): SettingItem[] {
  const fontSize: SettingItem = {
    sections: ['Commonly Used', 'Editor'],
    title: 'Font Size',
    // IntelliJ 화면은 Terminal과 Run 창도 이 크기를 따라간다
    description: `Controls the font size in pixels. (${
      settings.ideMode === 'intellij'
        ? '에디터, 터미널, Run 창 글자 크기'
        : '에디터 글자 크기'
    })`,
    control: (
      <FontSizeInput
        fontSize={settings.fontSize}
        onFontSizeChange={settings.onFontSizeChange}
      />
    ),
  }
  const colorTheme: SettingItem = {
    sections: ['Commonly Used', 'Appearance'],
    title: 'Color Theme',
    description:
      'Specifies the color theme used in the workbench. (화면·에디터·터미널 색)',
    isVscodeOnly: true,
    control: (
      <select
        className={styles.select}
        value={settings.colorTheme}
        onChange={(event) =>
          settings.onColorThemeChange(event.target.value as ColorTheme)
        }
      >
        {COLOR_THEMES.map((theme) => (
          <option key={theme} value={theme}>
            {COLOR_THEME_LABELS[theme]}
          </option>
        ))}
      </select>
    ),
  }
  const revealMode: SettingItem = {
    sections: ['Commonly Used'],
    title: 'Reveal Key Mode',
    description:
      'hold: Alt+X(맥은 ⌥X)를 누르고 있는 동안만 뉴스 / toggle: 누를 때마다 켜고 끄기',
    control: (
      <select
        className={styles.select}
        value={settings.revealMode}
        onChange={(event) =>
          settings.onRevealModeChange(event.target.value as RevealMode)
        }
      >
        <option value="hold">hold</option>
        <option value="toggle">toggle</option>
      </select>
    ),
  }
  const titleBarStyle: SettingItem = {
    sections: ['Commonly Used', 'Window'],
    title: 'Title Bar Style',
    description: '창 버튼 위치와 단축키 표기 (mac: ⌘ / windows: Ctrl)',
    control: (
      <select
        className={styles.select}
        value={settings.platform}
        onChange={(event) =>
          settings.onPlatformChange(event.target.value as Platform)
        }
      >
        <option value="mac">mac</option>
        <option value="windows">windows</option>
      </select>
    ),
  }
  const ideMode: SettingItem = {
    sections: ['Commonly Used', 'Appearance'],
    title: 'IDE',
    description:
      '화면 전체 모양을 고릅니다. 열린 탭과 로그인은 그대로이고 기능도 같습니다.',
    control: (
      <select
        className={styles.select}
        value={settings.ideMode}
        onChange={(event) =>
          settings.onIdeModeChange(event.target.value as IdeMode)
        }
      >
        {/* [React] 배열.map: 화면 모양마다 <option>을 하나씩 만든다 */}
        {IDE_MODES.map((mode) => (
          <option key={mode} value={mode}>
            {IDE_MODE_LABELS[mode]}
          </option>
        ))}
      </select>
    ),
  }
  const resetLayout: SettingItem = {
    sections: ['Window'],
    title: 'Reset Layout',
    description:
      '끌어서 바꾼 패널 크기를 처음으로 되돌리고 닫은 패널을 다시 엽니다.',
    control: (
      <button
        type="button"
        className={styles.button}
        onClick={settings.onResetLayout}
      >
        Reset Layout
      </button>
    ),
  }
  const fileIconTheme: SettingItem = {
    sections: ['Appearance'],
    title: 'File Icon Theme',
    description:
      'Specifies the file icon theme used in the workbench. (Seti: 파일에만 아이콘 / Material: 폴더에도 아이콘)',
    isVscodeOnly: true,
    control: (
      <select
        className={styles.select}
        value={settings.iconTheme}
        onChange={(event) =>
          settings.onIconThemeChange(event.target.value as IconTheme)
        }
      >
        {/* [React] 배열.map: 아이콘 테마마다 <option>을 하나씩 만든다 */}
        {ICON_THEMES.map((theme) => (
          <option key={theme} value={theme}>
            {ICON_THEME_LABELS[theme]}
          </option>
        ))}
      </select>
    ),
  }
  const folderStructureTheme: SettingItem = {
    sections: ['Appearance'],
    title: 'Folder Structure Theme',
    description:
      '탐색기 폴더 구조, 파일 확장자, 위장 코드가 그 프로젝트 모양으로 바뀝니다. 뉴스 내용과 검색 경로(news/ai)는 그대로입니다.',
    control: (
      <select
        className={styles.select}
        value={settings.folderStructureTheme}
        onChange={(event) =>
          settings.onFolderStructureThemeChange(
            event.target.value as FolderStructureTheme,
          )
        }
      >
        {/* [React] 배열.map: 테마마다 <option>을 하나씩 만든다. 이름은 테마 정의(folderThemes/)의 label */}
        {FOLDER_STRUCTURE_THEMES.map((theme) => (
          <option key={theme} value={theme}>
            {WORKSPACE_LAYOUTS[theme].label}
          </option>
        ))}
      </select>
    ),
  }
  return [
    colorTheme,
    folderStructureTheme,
    fileIconTheme,
    fontSize,
    revealMode,
    titleBarStyle,
    ideMode,
    resetLayout,
  ]
}
