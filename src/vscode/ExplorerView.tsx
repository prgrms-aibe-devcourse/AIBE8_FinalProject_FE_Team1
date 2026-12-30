import {
  Fragment,
  useRef,
  useImperativeHandle,
  useState,
  type Ref,
  type MouseEvent,
} from 'react'
import { ContextMenu, type ContextMenuItem } from './ContextMenu'
import { FileIcon, FolderIcon } from './FileIcon'
import { IconButton } from './IconButton'
import {
  ROOT_PATH,
  getParentPath,
  type ExplorerNode,
  type ExplorerNodeKind,
} from './useExplorerTree'
import { WORKSPACE_NAME } from './workspaceFiles'
import { useWorkspaceLayout } from './workspaceLayout'
import styles from './ExplorerView.module.css'

// 메뉴 File → New File이 탐색기에 이름 입력칸을 띄우는 손잡이
export type ExplorerHandle = { startNewFile: () => void }

type ExplorerViewProps = {
  activeTabId: string | undefined
  getChildren: (parentPath: string) => ExplorerNode[]
  isProtected: (path: string) => boolean
  onOpenFile: (path: string) => void
  onCreateNode: (
    parentPath: string,
    name: string,
    kind: ExplorerNodeKind,
  ) => void
  onRenameNode: (path: string, newName: string) => void
  onDeleteNode: (path: string) => void
  // 새로고침 아이콘: 뉴스·기술 블로그·테크 피드를 다시 받는다
  onRefresh: () => void
  // 메뉴 File → New File이 쓸 손잡이를 넣을 곳
  handleRef: Ref<ExplorerHandle>
}

// 트리 안에 이름 입력칸을 띄운 상태: 새로 만들기 또는 이름 바꾸기
type Editing =
  | { mode: 'create'; parentPath: string; kind: ExplorerNodeKind }
  | { mode: 'rename'; path: string }

type ContextMenuState = { x: number; y: number; targetPath: string | undefined }

// Copy Path로 복사되는 경로 앞부분 (예: ~/teum/src/news/ai.tsx)
const WORKSPACE_PATH_PREFIX = `~/${WORKSPACE_NAME}/`
// 탐색기 아래쪽 구역. 펼치면 VSCode가 보여 줄 내용이 없을 때의 문장이 나온다
const EXTRA_SECTIONS = [
  {
    name: 'Outline',
    message: 'The active editor cannot provide outline information.',
  },
  {
    name: 'Timeline',
    message: 'The active editor cannot provide timeline information.',
  },
]
const INDENT_PX = 12
const ROW_PADDING_PX = 8

// VSCode 탐색기처럼 파일·폴더를 만들고, 이름을 바꾸고, 지운다
export function ExplorerView({
  activeTabId,
  getChildren,
  isProtected,
  onOpenFile,
  onCreateNode,
  onRenameNode,
  onDeleteNode,
  onRefresh,
  handleRef,
}: ExplorerViewProps) {
  // 지금 폴더 구조 테마의 파일 배치 (처음에 펼쳐 둘 폴더)
  const layout = useWorkspaceLayout()
  const [isWorkspaceOpen, setIsWorkspaceOpen] = useState(true)
  const [openFolderPaths, setOpenFolderPaths] = useState(
    () => new Set(layout.initiallyOpenFolderPaths),
  )
  const [selectedPath, setSelectedPath] = useState<string>()
  const [editing, setEditing] = useState<Editing>()
  const [contextMenu, setContextMenu] = useState<ContextMenuState>()
  // 펼친 아래쪽 구역 이름 (Outline·Timeline)
  const [openSections, setOpenSections] = useState(new Set<string>())

  const toggleSection = (name: string) => {
    const nextSections = new Set(openSections)
    if (!nextSections.delete(name)) {
      nextSections.add(name)
    }
    setOpenSections(nextSections)
  }

  const toggleFolder = (path: string) => {
    const nextPaths = new Set(openFolderPaths)
    if (nextPaths.has(path)) {
      nextPaths.delete(path)
    } else {
      nextPaths.add(path)
    }
    setOpenFolderPaths(nextPaths)
  }

  const handleClickNode = (node: ExplorerNode) => {
    setSelectedPath(node.path)
    if (node.kind === 'folder') {
      toggleFolder(node.path)
      return
    }
    onOpenFile(node.path)
  }

  // 선택한 것이 폴더면 그 안에, 파일이면 같은 폴더에, 없으면 맨 위에 만든다
  const startCreate = (
    kind: ExplorerNodeKind,
    targetPath: string | undefined,
  ) => {
    const parentPath = toCreateParentPath(targetPath)
    setIsWorkspaceOpen(true)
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

  // [React] useImperativeHandle: Workbench가 handleRef로 startNewFile을 부를 수 있게 한다
  useImperativeHandle(handleRef, () => ({
    startNewFile: () => startCreate('file', selectedPath),
  }))

  const submitEditing = (name: string) => {
    if (editing?.mode === 'create') {
      onCreateNode(editing.parentPath, name, editing.kind)
    }
    if (editing?.mode === 'rename') {
      onRenameNode(editing.path, name)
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

  const toContextMenuItems = (
    targetPath: string | undefined,
  ): ContextMenuItem[] => {
    const canChange = targetPath !== undefined && !isProtected(targetPath)
    const relativePath = targetPath ?? ''

    return [
      { label: 'New File...', onSelect: () => startCreate('file', targetPath) },
      {
        label: 'New Folder...',
        onSelect: () => startCreate('folder', targetPath),
      },
      'separator',
      {
        label: 'Copy Path',
        onSelect: () =>
          navigator.clipboard.writeText(WORKSPACE_PATH_PREFIX + relativePath),
      },
      {
        label: 'Copy Relative Path',
        onSelect: () => navigator.clipboard.writeText(relativePath),
      },
      'separator',
      {
        label: 'Rename...',
        isDisabled: !canChange,
        onSelect: () =>
          targetPath && setEditing({ mode: 'rename', path: targetPath }),
      },
      {
        label: 'Delete',
        isDisabled: !canChange,
        onSelect: () => targetPath && onDeleteNode(targetPath),
      },
    ]
  }

  const renderChildren = (parentPath: string, depth: number) => (
    <>
      {editing?.mode === 'create' && editing.parentPath === parentPath && (
        <NameInput
          depth={depth}
          kind={editing.kind}
          initialName=""
          onSubmit={submitEditing}
          onCancel={() => setEditing(undefined)}
        />
      )}
      {getChildren(parentPath).map((node) => (
        <Fragment key={node.path}>
          {editing?.mode === 'rename' && editing.path === node.path ? (
            <NameInput
              depth={depth}
              kind={node.kind}
              initialName={node.name}
              onSubmit={submitEditing}
              onCancel={() => setEditing(undefined)}
            />
          ) : (
            <TreeRow
              node={node}
              depth={depth}
              isOpen={openFolderPaths.has(node.path)}
              isSelected={node.path === (selectedPath ?? activeTabId)}
              onClick={() => handleClickNode(node)}
              onContextMenu={(event) => openContextMenu(event, node.path)}
            />
          )}
          {node.kind === 'folder' &&
            openFolderPaths.has(node.path) &&
            renderChildren(node.path, depth + 1)}
        </Fragment>
      ))}
    </>
  )

  return (
    <div className={styles.explorerView}>
      <div
        className={styles.tree}
        onContextMenu={(event) => openContextMenu(event, undefined)}
      >
        <div className={styles.workspaceHeader}>
          <button
            type="button"
            className={styles.sectionHeader}
            onClick={() => setIsWorkspaceOpen(!isWorkspaceOpen)}
          >
            <i
              className={`codicon codicon-chevron-${isWorkspaceOpen ? 'down' : 'right'}`}
            />
            {WORKSPACE_NAME}
          </button>
          <div className={styles.headerActions}>
            <IconButton
              icon="new-file"
              label="New File..."
              onClick={() => startCreate('file', selectedPath)}
            />
            <IconButton
              icon="new-folder"
              label="New Folder..."
              onClick={() => startCreate('folder', selectedPath)}
            />
            <IconButton
              icon="refresh"
              label="Refresh Explorer"
              onClick={onRefresh}
            />
            <IconButton
              icon="collapse-all"
              label="Collapse Folders in Explorer"
              onClick={() => setOpenFolderPaths(new Set())}
            />
          </div>
        </div>

        {isWorkspaceOpen && renderChildren(ROOT_PATH, 0)}
      </div>

      {EXTRA_SECTIONS.map(({ name, message }) => (
        <div key={name}>
          <button
            type="button"
            className={styles.sectionHeader}
            onClick={() => toggleSection(name)}
          >
            <i
              className={`codicon codicon-chevron-${openSections.has(name) ? 'down' : 'right'}`}
            />
            {name}
          </button>
          {openSections.has(name) && (
            <p className={styles.sectionMessage}>{message}</p>
          )}
        </div>
      ))}

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          items={toContextMenuItems(contextMenu.targetPath)}
          onClose={() => setContextMenu(undefined)}
        />
      )}
    </div>
  )
}

type TreeRowProps = {
  node: ExplorerNode
  depth: number
  isOpen: boolean
  isSelected: boolean
  onClick: () => void
  onContextMenu: (event: MouseEvent) => void
}

function TreeRow({
  node,
  depth,
  isOpen,
  isSelected,
  onClick,
  onContextMenu,
}: TreeRowProps) {
  return (
    <button
      type="button"
      className={isSelected ? styles.selectedRow : styles.row}
      style={{ paddingLeft: ROW_PADDING_PX + depth * INDENT_PX }}
      onClick={onClick}
      onContextMenu={onContextMenu}
    >
      <NodeIcon kind={node.kind} name={node.name} isOpen={isOpen} />
      {node.name}
    </button>
  )
}

type NameInputProps = {
  depth: number
  kind: ExplorerNodeKind
  initialName: string
  onSubmit: (name: string) => void
  onCancel: () => void
}

// Enter·포커스 이동은 확정, Esc는 취소. 확정 뒤 입력칸이 사라질 때 blur가 한 번 더 오는 것을 막는다
function NameInput({
  depth,
  kind,
  initialName,
  onSubmit,
  onCancel,
}: NameInputProps) {
  const isFinishedRef = useRef(false)

  const finish = (action: () => void) => {
    if (isFinishedRef.current) {
      return
    }
    isFinishedRef.current = true
    action()
  }

  return (
    <div
      className={styles.inputRow}
      style={{ paddingLeft: ROW_PADDING_PX + depth * INDENT_PX }}
    >
      <NodeIcon kind={kind} name={initialName} isOpen={false} />
      <input
        className={styles.nameInput}
        defaultValue={initialName}
        autoFocus
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            finish(() => onSubmit(event.currentTarget.value))
          }
          if (event.key === 'Escape') {
            finish(onCancel)
          }
        }}
        onBlur={(event) => {
          const name = event.currentTarget.value
          finish(() => onSubmit(name))
        }}
      />
    </div>
  )
}

function NodeIcon({
  kind,
  name,
  isOpen,
}: {
  kind: ExplorerNodeKind
  name: string
  isOpen: boolean
}) {
  // 폴더: 펼침 화살표 + (Material일 때만) 폴더 아이콘
  if (kind === 'folder') {
    return (
      <>
        <i className={`codicon codicon-chevron-${isOpen ? 'down' : 'right'}`} />
        <FolderIcon folderName={name} isOpen={isOpen} />
      </>
    )
  }
  return (
    <>
      <span className={styles.chevronSpace} />
      <FileIcon fileName={name} />
    </>
  )
}
