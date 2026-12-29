// 화면 모양: VSCode처럼 보이는 화면 또는 IntelliJ처럼 보이는 화면. 기능과 데이터는 같다
export const IDE_MODES = ['vscode', 'intellij'] as const
export type IdeMode = (typeof IDE_MODES)[number]

// 설정에 보이는 이름
export const IDE_MODE_LABELS: Record<IdeMode, string> = {
  vscode: 'VS Code',
  intellij: 'IntelliJ',
}
