import { useState, type MouseEvent } from 'react'
import {
  ROOT_PATH,
  getParentPath,
  type ExplorerNode,
  type ExplorerNodeKind,
} from './useExplorerTree'
import type { WorkbenchState } from './useWorkbench'
import { WORKSPACE_NAME } from './workspaceFiles'

// 트리 안에 이름 입력칸을 띄운 상태: 새로 만들기 또는 이름 바꾸기
type Editing =
  | { mode: 'create'; parentPath: string; kind: ExplorerNodeKind }
  | { mode: 'rename'; path: string }

type ContextMenuState = { x: number; y: number; targetPath: string | undefined }

// Copy Path로 복사되는 경로 앞부분 (예: ~/teum/src/news/ai.tsx)
const WORKSPACE_PATH_PREFIX = `~/${WORKSPACE_NAME}/`

// 파일 트리의 상태(펼친 폴더, 선택한 줄, 이름 입력칸, 우클릭 메뉴)와 동작.
// VSCode 화면의 탐색기(ExplorerView)와 IntelliJ 화면의 Project 창(ProjectToolWindow)이 같이 쓴다.
// [React] 커스텀 훅: use로 시작하는 함수 안에 상태와 동작을 모아 두면 여러 컴포넌트가 가져다 쓸 수 있다.
// 상태는 부르는 컴포넌트마다 따로 생긴다
export function useExplorerView(workbench: WorkbenchState) {
  const { workspaceLayout, editorTabs } = workbench
  const { getChildren, isProtected } = workbench.explorerTree
  const [isRootOpen, setIsRootOpen] = useState(true)
  // [React] useState에 함수를 넘기면 처음 그릴 때 한 번만 불러 첫 값을 만든다.
  // 지금 폴더 구조 테마에서 처음에 펼쳐 둘 폴더로 시작한다
  const [openFolderPaths, setOpenFolderPaths] = useState(
    () => new Set(workspaceLayout.initiallyOpenFolderPaths),
  )
  const [selectedPath, setSelectedPath] = useState<string>()
  const [editing, setEditing] = useState<Editing>()
  const [contextMenu, setContextMenu] = useState<ContextMenuState>()

  const toggleFolder = (path: string) => {
    const nextPaths = new Set(openFolderPaths)
    if (nextPaths.has(path)) {
      nextPaths.delete(path)
    } else {
      nextPaths.add(path)
    }
    setOpenFolderPaths(nextPaths)
  }

  // 한 번 눌렀을 때: 폴더는 펼치고 접고, 파일은 에디터에서 연다.
  // IntelliJ 화면은 폴더를 한 번 누르면 고르기만 해서, 폴더에는 selectPath와 toggleFolder를 따로 쓴다
  const clickNode = (node: ExplorerNode) => {
    setSelectedPath(node.path)
    if (node.kind === 'folder') {
      toggleFolder(node.path)
      return
    }
    editorTabs.openTab(node.path)
  }

  // 선택한 것이 폴더면 그 안에, 파일이면 같은 폴더에, 없으면 맨 위에 만든다
  const startCreate = (
    kind: ExplorerNodeKind,
    targetPath: string | undefined,
  ) => {
    const parentPath = toCreateParentPath(targetPath)
    setIsRootOpen(true)
    if (parentPath !== ROOT_PATH) {
      setOpenFolderPaths(new Set(openFolderPaths).add(parentPath))
    }
    setEditing({ mode: 'create', parentPath, kind })
  }

  const toCreateParentPath = (targetPath: string | undefined) => {
    if (targetPath === undefined) {
      return ROOT_PATH
    }
    const isFolder = getChildren(getParentPath(targetPath)).some(
      (node) => node.path === targetPath && node.kind === 'folder',
    )
    return isFolder ? targetPath : getParentPath(targetPath)
  }

  const submitEditing = (name: string) => {
    if (editing?.mode === 'create') {
      workbench.createExplorerNode(editing.parentPath, name, editing.kind)
    }
    if (editing?.mode === 'rename') {
      workbench.renameExplorerNode(editing.path, name)
    }
    setEditing(undefined)
  }

  const openContextMenu = (
    event: MouseEvent,
    targetPath: string | undefined,
  ) => {
    event.preventDefault()
    event.stopPropagation()
    setSelectedPath(targetPath)
    setContextMenu({ x: event.clientX, y: event.clientY, targetPath })
  }

  return {
    isRootOpen,
    toggleRoot: () => setIsRootOpen(!isRootOpen),
    openFolderPaths,
    collapseAllFolders: () => setOpenFolderPaths(new Set()),
    // 마지막으로 누른 줄. 아직 누른 것이 없으면 undefined
    selectedPath,
    // 선택된 것으로 보일 줄. 누른 줄이 없으면 에디터에서 보고 있는 파일이다
    highlightedPath: selectedPath ?? editorTabs.activeTabId,
    clearSelection: () => setSelectedPath(undefined),
    selectPath: (path: string) => setSelectedPath(path),
    toggleFolder,
    clickNode,

    editing,
    startCreate,
    startRename: (path: string) => setEditing({ mode: 'rename', path }),
    submitEditing,
    cancelEditing: () => setEditing(undefined),

    contextMenu,
    openContextMenu,
    closeContextMenu: () => setContextMenu(undefined),
    // 이름을 바꾸거나 지울 수 있는지. 뉴스 파일과 프로젝트 파일은 바꿀 수 없다
    canChange: (path: string | undefined): path is string =>
      path !== undefined && !isProtected(path),
    copyPath: (path = '') =>
      void navigator.clipboard.writeText(WORKSPACE_PATH_PREFIX + path),
    copyRelativePath: (path = '') => void navigator.clipboard.writeText(path),
  }
}
