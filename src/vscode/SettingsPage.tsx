import { useState, type ReactNode } from 'react'
import {
  COLOR_THEME_LABELS,
  COLOR_THEMES,
  type ColorTheme,
} from './colorThemes'
import { ICON_THEME_LABELS, ICON_THEMES, type IconTheme } from './useIconTheme'
import {
  FOLDER_STRUCTURE_THEMES,
  WORKSPACE_LAYOUTS,
  type FolderStructureTheme,
} from './workspaceLayout'
import type { Platform } from './platform'
import type { RevealMode } from './useRevealKey'
import styles from './SettingsPage.module.css'

// 설정 모달에서 바꿀 수 있는 값과 바꾸는 함수. 값은 Workbench가 가지고 있다
export type SettingsValues = {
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

// Font Size로 고를 수 있는 범위 (VSCode는 6~100이지만 화면이 깨지지 않는 범위로 줄였다)
export const MIN_FONT_SIZE = 10
export const MAX_FONT_SIZE = 30

export type SettingSection =
  'Commonly Used' | 'Appearance' | 'Window' | 'Editor'

type SettingItem = {
  // 이 설정이 보이는 목차. VSCode처럼 자주 쓰는 설정은 Commonly Used에도 보인다
  sections: SettingSection[]
  title: string
  description: string
  control: ReactNode
}

const SECTIONS: SettingSection[] = [
  'Commonly Used',
  'Appearance',
  'Window',
  'Editor',
]

// VSCode Settings 모양 (와이어프레임 P-09a). 모달(ModalEditor) 안에 뜬다 (#134). 왼쪽 목차, 위쪽 검색, 오른쪽 설정 목록
// initialSection: 처음 보여 줄 목차 (톱니바퀴 메뉴 Themes → Appearance)
export function SettingsPage({
  initialSection,
  ...settings
}: SettingsValues & { initialSection: SettingSection }) {
  const [query, setQuery] = useState('')
  const [selectedSection, setSelectedSection] = useState(initialSection)

  const keyword = query.trim().toLowerCase()
  // 검색어가 있으면 모든 목차에서 제목·설명으로 찾고, 없으면 고른 목차만 보여 준다
  const visibleItems = getSettingItems(settings).filter((item) =>
    keyword === ''
      ? item.sections.includes(selectedSection)
      : `${item.title} ${item.description}`.toLowerCase().includes(keyword),
  )

  return (
    <div className={styles.settingsPage}>
      <input
        className={styles.search}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search settings"
        aria-label="Search settings"
      />
      <div className={styles.body}>
        <nav className={styles.toc}>
          {SECTIONS.map((section) => (
            <button
              key={section}
              type="button"
              className={
                keyword === '' && section === selectedSection
                  ? `${styles.tocItem} ${styles.selected}`
                  : styles.tocItem
              }
              onClick={() => {
                setQuery('')
                setSelectedSection(section)
              }}
            >
              {section}
            </button>
          ))}
        </nav>
        <div className={styles.items}>
          {visibleItems.length === 0 && (
            <p className={styles.empty}>No Settings Found</p>
          )}
          {visibleItems.map((item) => (
            <div key={item.title} className={styles.item}>
              <h3 className={styles.title}>
                <span className={styles.section}>{item.sections.at(-1)}: </span>
                {item.title}
              </h3>
              <p className={styles.description}>{item.description}</p>
              {item.control}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function getSettingItems(settings: SettingsValues): SettingItem[] {
  const fontSize: SettingItem = {
    sections: ['Commonly Used', 'Editor'],
    title: 'Font Size',
    description: 'Controls the font size in pixels. (에디터 글자 크기)',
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
      'hold: Alt+Z(맥은 ⌥Z)를 누르고 있는 동안만 뉴스 / toggle: 누를 때마다 켜고 끄기',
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
    resetLayout,
  ]
}

type FontSizeInputProps = {
  fontSize: number
  onFontSizeChange: (fontSize: number) => void
}

// 입력하는 도중(예: 22를 치려고 2만 친 상태)에는 범위를 벗어날 수 있어서, 입력칸 글자는 따로 기억한다.
// 범위 안의 숫자가 되면 바로 적용하고, 입력칸을 벗어날 때 범위 밖이면 적용된 값으로 되돌린다
function FontSizeInput({ fontSize, onFontSizeChange }: FontSizeInputProps) {
  const [draft, setDraft] = useState(String(fontSize))

  return (
    <input
      type="number"
      className={styles.numberInput}
      min={MIN_FONT_SIZE}
      max={MAX_FONT_SIZE}
      value={draft}
      onChange={(event) => {
        setDraft(event.target.value)
        const nextFontSize = Number(event.target.value)
        if (nextFontSize >= MIN_FONT_SIZE && nextFontSize <= MAX_FONT_SIZE) {
          onFontSizeChange(nextFontSize)
        }
      }}
      onBlur={() => setDraft(String(fontSize))}
    />
  )
}
