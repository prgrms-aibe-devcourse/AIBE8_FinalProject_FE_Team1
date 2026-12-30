import type { FolderStructureTheme } from '../vscode/workspaceLayout'
import type { FileKind } from './fileKinds'

export type RunConfiguration = { name: string; kind: FileKind }

// 실행 버튼 왼쪽과 Run 창의 탭에 보이는 실행 설정. 폴더 구조 테마의 프로젝트에 어울리는 것을 보여 준다.
// 실행하면 나오는 로그는 runLogs.ts에 있다
export const RUN_CONFIGURATIONS: Record<
  FolderStructureTheme,
  RunConfiguration
> = {
  react: { name: 'dev', kind: 'json' },
  nextjs: { name: 'dev', kind: 'json' },
  vue: { name: 'dev', kind: 'json' },
  vanilla: { name: 'index.html', kind: 'html' },
  spring: { name: 'DashboardApplication', kind: 'runnableClass' },
  django: { name: 'manage.py', kind: 'python' },
}
