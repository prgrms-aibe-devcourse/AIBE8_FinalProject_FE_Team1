import { useWorkbench } from './vscode/useWorkbench'
import { Workbench } from './vscode/Workbench'
// 이 줄은 Workbench 아래에 둔다. CSS는 import한 순서대로 실려서, 위로 올리면 VSCode 화면의 아이콘 크기가 달라진다
import { IntellijWorkbench } from './intellij/IntellijWorkbench'

function App() {
  // 상태(열린 탭, 로그인, 뉴스)는 여기서 한 번만 만든다. 두 화면은 같은 상태를 받아 모양만 다르게 그린다
  const workbench = useWorkbench()
  return workbench.ideMode === 'intellij' ? (
    <IntellijWorkbench workbench={workbench} />
  ) : (
    <Workbench workbench={workbench} />
  )
}

export default App
