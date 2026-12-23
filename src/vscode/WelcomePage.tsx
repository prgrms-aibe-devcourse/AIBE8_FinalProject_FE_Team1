import { MarkdownPreview } from './MarkdownPreview'
import { useShortcutFormatter } from './usePlatform'
import { getWelcomeGuide } from './welcomeGuide'
import { useWorkspaceLayout } from './workspaceLayout'
import styles from './WelcomePage.module.css'

// [React] props: 부모(EditorArea)가 넘겨주는 값
type WelcomePageProps = {
  // 도움말 안의 파일 링크를 누르면 부른다. 그 파일이 에디터 탭으로 열린다
  onOpenFile: (path: string) => void
}

// Welcome 탭 = 사이트 사용 가이드(Welcome.md 도움말, #201).
// 접속할 때마다 열리고(#221), 닫아도 메뉴 Help → Welcome (도움말)로 다시 연다
export function WelcomePage({ onOpenFile }: WelcomePageProps) {
  // 단축키를 지금 OS 모양(⌘P / Ctrl+P)으로 바꿔 주는 함수
  const shortcut = useShortcutFormatter()
  // 지금 폴더 구조 테마의 파일 배치 (도움말에 적힌 경로가 테마를 따라 바뀐다)
  const layout = useWorkspaceLayout()

  return (
    <div className={styles.welcomePage}>
      <MarkdownPreview
        markdown={getWelcomeGuide(layout, shortcut)}
        onOpenFile={onOpenFile}
      />
    </div>
  )
}
