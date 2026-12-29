import { useWorkbench } from './vscode/useWorkbench'
import { Workbench } from './vscode/Workbench'

function App() {
  // 상태(열린 탭, 로그인, 뉴스)는 여기서 한 번만 만들고, 화면은 받아서 그리기만 한다
  const workbench = useWorkbench()
  return <Workbench workbench={workbench} />
}

export default App
