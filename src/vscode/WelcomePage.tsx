import type { NewsCategory } from '../domains/news/useNewsCategories'
import { NEWS_FOLDER_PATH, toNewsFilePath } from '../domains/news/newsFiles'
import { WORKSPACE_NAME } from './workspaceFiles'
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

// VSCode 시작 화면 모양. Recent에 카테고리 파일을 보여주고 누르면 연다
export function WelcomePage({ newsCategories, onOpenFile }: WelcomePageProps) {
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
              key={category.fileName}
              type="button"
              className={styles.link}
              onClick={() => onOpenFile(toNewsFilePath(category))}
            >
              {category.fileName}
              <span className={styles.path}>
                ~/{WORKSPACE_NAME}/{NEWS_FOLDER_PATH}
              </span>
            </button>
          ))}
        </section>
      </div>
    </div>
  )
}
