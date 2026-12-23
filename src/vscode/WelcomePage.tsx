import { MarkdownPreview } from './MarkdownPreview'
import type { WelcomeGuide } from './welcomeGuide'
import { useWorkspaceLayout } from './workspaceLayout'
import styles from './WelcomePage.module.css'

// [React] props: 부모(EditorArea)가 넘겨주는 값
type WelcomePageProps = {
  // 보여 줄 도움말 (개발자용 Welcome.md 또는 비개발자용 Welcome-easy.md)
  guide: WelcomeGuide
  // 도움말 안의 파일 링크를 누르면 부른다. 그 파일이 에디터 탭으로 열린다
  onOpenFile: (path: string) => void
}

// 도움말 탭 = 사이트 사용 가이드 (#201).
// 개발자용은 접속할 때마다 열리고(#221), 둘 다 메뉴 Help에서 다시 연다
export function WelcomePage({ guide, onOpenFile }: WelcomePageProps) {
  // 지금 폴더 구조 테마의 파일 배치 (도움말에 적힌 경로가 테마를 따라 바뀐다)
  const layout = useWorkspaceLayout()

  return (
    <div className={styles.welcomePage}>
      <MarkdownPreview
        markdown={guide.toMarkdown(layout)}
        onOpenFile={onOpenFile}
      />
    </div>
  )
}
