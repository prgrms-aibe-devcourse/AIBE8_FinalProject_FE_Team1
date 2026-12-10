import type { NewsCategory } from '../domains/news/useNewsCategories'
import { useShortcutFormatter } from './usePlatform'
import { WORKSPACE_NAME } from './workspaceFiles'
import { useWorkspaceLayout } from './workspaceLayout'
import styles from './WelcomePage.module.css'

type WelcomePageProps = {
  newsCategories: NewsCategory[]
  onOpenFile: (path: string) => void
}

const START_ITEMS = [
  { icon: 'new-file', label: 'New File...' },
  { icon: 'go-to-file', label: 'Open...' },
  { icon: 'source-control', label: 'Clone Git Repository...' },
]

type GuideItem = {
  icon: string
  title: string
  description: string
  // 화면에 코드 모양으로 보여 줄 예시 (단축키는 OS에 맞게 바뀐다)
  examples: string[]
}

// VSCode Walkthroughs 자리에 보여 주는 사용법 (와이어프레임 P-01 5, UI-06)
function getGuideItems(shortcut: (keys: string) => string): GuideItem[] {
  return [
    {
      icon: 'files',
      title: '파일 열기',
      description: '탐색기에서 카테고리 파일을 열면 처음엔 코드처럼 보입니다.',
      examples: ['src/news/ai.tsx'],
    },
    {
      icon: 'eye',
      title: 'Z 키로 뉴스 보기',
      description:
        'Z를 누르고 있는 동안만 뉴스가 보입니다. 상태바 Z: Hold / Toggle로 방식을 바꿉니다.',
      examples: ['Z'],
    },
    {
      icon: 'search',
      title: 'Command Palette',
      description: '경로로 파일을 열고, 경로:키워드로 그 파일 안에서 찾습니다.',
      examples: [shortcut('Cmd+P'), 'news/ai', 'news/ai:엔비디아'],
    },
    {
      icon: 'terminal',
      title: '터미널',
      description: '폴더를 옮기며 기사를 봅니다. help로 전체 명령어를 봅니다.',
      examples: [shortcut('Cmd+J'), 'cd src/news', 'ls', 'cat ai.tsx', 'help'],
    },
  ]
}

// VSCode 시작 화면 모양. Recent에 카테고리 파일을 보여주고 누르면 연다
export function WelcomePage({ newsCategories, onOpenFile }: WelcomePageProps) {
  const shortcut = useShortcutFormatter()
  // 지금 폴더 구조 테마의 파일 배치 (Recent의 파일 이름·경로)
  const layout = useWorkspaceLayout()

  return (
    <div className={styles.welcomePage}>
      <h1 className={styles.title}>README</h1>
      <p className={styles.subtitle}>Welcome back</p>

      <div className={styles.columns}>
        <section>
          <h2 className={styles.heading}>Start</h2>
          {START_ITEMS.map((item) => (
            <button key={item.label} type="button" className={styles.link}>
              <i className={`codicon codicon-${item.icon}`} />
              {item.label}
            </button>
          ))}
        </section>

        <section>
          <h2 className={styles.heading}>Recent</h2>
          {newsCategories.map((category) => (
            <button
              key={category.category}
              type="button"
              className={styles.link}
              onClick={() => onOpenFile(layout.newsFilePath(category))}
            >
              {layout.newsFileName(category)}
              <span className={styles.path}>
                ~/{WORKSPACE_NAME}/{layout.newsFolderPath}
              </span>
            </button>
          ))}
        </section>
      </div>

      <section className={styles.guide}>
        <h2 className={styles.heading}>Get Started</h2>
        <div className={styles.guideItems}>
          {getGuideItems(shortcut).map((item) => (
            <div key={item.title} className={styles.guideItem}>
              <i
                className={`codicon codicon-${item.icon} ${styles.guideIcon}`}
              />
              <div>
                <h3 className={styles.guideTitle}>{item.title}</h3>
                <p className={styles.guideDescription}>{item.description}</p>
                <div className={styles.examples}>
                  {item.examples.map((example) => (
                    <code key={example} className={styles.example}>
                      {example}
                    </code>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
