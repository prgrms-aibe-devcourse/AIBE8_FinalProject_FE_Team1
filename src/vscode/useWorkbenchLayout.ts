import { useEffect, useState } from 'react'

export type SideBarView =
  | 'explorer'
  | 'search'
  | 'source-control'
  | 'run-debug'
  | 'extensions'
  | 'containers'

// 아래쪽 패널 자리에 보여 줄 창. VSCode 화면은 이 값과 상관없이 늘 터미널이고, IntelliJ 화면은 Find, Run, Services 창도 같은 자리에 연다
export type PanelTool = 'terminal' | 'find' | 'run' | 'services'

// 사이드바·패널·보조 사이드바를 열고 닫는 상태와 VSCode 단축키
export function useWorkbenchLayout() {
  const [activeView, setActiveView] = useState<SideBarView>('explorer')
  const [isSideBarVisible, setIsSideBarVisible] = useState(true)
  // 아래 터미널(패널)도 처음에 접혀 있다. Welcome.md 도움말이 에디터에 크게 보이도록 (#221)
  const [isPanelVisible, setIsPanelVisible] = useState(false)
  const [panelTool, setPanelTool] = useState<PanelTool>('terminal')
  // 오른쪽 AI agent 창(채팅)은 처음부터 열려 있다. 들어오자마자 전체 채팅이 보이도록 (#354)
  const [isSecondarySideBarVisible, setIsSecondarySideBarVisible] =
    useState(true)
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false)

  const toggleSideBar = () => setIsSideBarVisible((isVisible) => !isVisible)
  const togglePanel = () => setIsPanelVisible((isVisible) => !isVisible)
  const toggleSecondarySideBar = () =>
    setIsSecondarySideBarVisible((isVisible) => !isVisible)
  // 아래쪽 창을 연다. 이미 열려 있어도 닫지 않는다
  const showPanelTool = (tool: PanelTool) => {
    setPanelTool(tool)
    setIsPanelVisible(true)
  }
  // 터미널을 연다 (메뉴 New Terminal, 에디터의 Run)
  const showPanel = () => showPanelTool('terminal')
  const showSecondarySideBar = () => setIsSecondarySideBarVisible(true)
  const openCommandPalette = () => setIsCommandPaletteOpen(true)
  const closeCommandPalette = () => setIsCommandPaletteOpen(false)
  // 설정 탭 Reset Layout: 닫은 사이드바·패널·보조 사이드바를 다시 연다
  const showAllParts = () => {
    setIsSideBarVisible(true)
    setIsPanelVisible(true)
    setIsSecondarySideBarVisible(true)
  }

  // VSCode처럼 이미 보고 있는 아이콘을 다시 누르면 사이드바를 닫는다
  const selectView = (view: SideBarView) => {
    if (view === activeView && isSideBarVisible) {
      setIsSideBarVisible(false)
      return
    }
    setActiveView(view)
    setIsSideBarVisible(true)
  }

  // 아래쪽 창도 같은 규칙: 보고 있는 창을 다시 고르면 닫는다
  const selectPanelTool = (tool: PanelTool) => {
    if (tool === panelTool && isPanelVisible) {
      setIsPanelVisible(false)
      return
    }
    showPanelTool(tool)
  }

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      const isCommandKey = event.metaKey || event.ctrlKey
      if (!isCommandKey) {
        return
      }
      // Option 키를 같이 누르면 event.key가 특수문자로 바뀌므로 event.code로 비교한다
      if (event.code === 'KeyB' && event.altKey) {
        event.preventDefault()
        setIsSecondarySideBarVisible((isVisible) => !isVisible)
        return
      }
      if (event.code === 'KeyB') {
        event.preventDefault()
        setIsSideBarVisible((isVisible) => !isVisible)
        return
      }
      if (event.code === 'KeyJ') {
        event.preventDefault()
        setIsPanelVisible((isVisible) => !isVisible)
        return
      }
      if (event.code === 'KeyP') {
        event.preventDefault()
        setIsCommandPaletteOpen(true)
        return
      }
      // 브라우저의 "페이지 저장" 창을 막는다. 파일 저장은 에디터의 ⌘S가 맡는다
      if (event.code === 'KeyS') {
        event.preventDefault()
      }
    }

    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [])

  return {
    activeView,
    isSideBarVisible,
    isPanelVisible,
    isSecondarySideBarVisible,
    panelTool,
    selectView,
    selectPanelTool,
    toggleSideBar,
    togglePanel,
    toggleSecondarySideBar,
    showPanel,
    showPanelTool,
    showSecondarySideBar,
    isCommandPaletteOpen,
    openCommandPalette,
    closeCommandPalette,
    showAllParts,
  }
}
