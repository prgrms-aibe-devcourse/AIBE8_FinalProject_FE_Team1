import { createAppMenus } from '../vscode/appMenus'
import type { ContextMenuItem } from '../vscode/ContextMenu'
import { MacWindowButtons } from '../vscode/MacWindowButtons'
import { NOT_READY_LABEL } from '../vscode/notReady'
import { useShortcutFormatter } from '../vscode/usePlatform'
import type { WorkbenchState } from '../vscode/useWorkbench'
import { WORKSPACE_NAME } from '../vscode/workspaceFiles'
import { AccountButton } from './AccountButton'
import { FileKindIcon } from './FileKindIcon'
import { IdeIcon } from './IdeIcon'
import type { IdeIconName } from './ideIcons'
import type { RunConfiguration } from './runConfigurations'
import { ToolbarMenuButton } from './ToolbarMenuButton'
import type { RunProcess } from './useRunProcess'
import styles from './IdeToolbar.module.css'

type IdeToolbarProps = {
  workbench: WorkbenchState
  runConfiguration: RunConfiguration
  runProcess: RunProcess
  // 실행과 재시작 버튼. 로그를 처음부터 내고 Run 창을 연다
  onRun: () => void
}

// 화면 맨 위 도구 줄. IntellijWorkbench가 그린다.
// 프로젝트 이름과 브랜치는 왼쪽, 실행 버튼과 검색, 설정은 오른쪽에 있다
export function IdeToolbar({
  workbench,
  runConfiguration,
  runProcess,
  onRun,
}: IdeToolbarProps) {
  const { layout } = workbench
  const { isRunning } = runProcess
  // 단축키를 지금 OS 모양(⌘, / Ctrl+,)으로 바꿔 주는 함수
  const shortcut = useShortcutFormatter()
  // VSCode 화면의 File~Help 메뉴와 같은 목록. 메뉴 이름마다 하위 메뉴로 넣는다
  const mainMenuItems = createAppMenus(workbench.menuActions, shortcut).map(
    (menu) => ({ label: menu.name, submenu: menu.items }),
  )
  return (
    <header className={styles.toolbar}>
      {/* [React] 설정의 Title Bar Style이 mac일 때만 맥 창 버튼(빨강, 노랑, 초록 점)을 그린다. 보이기만 하는 그림이다 */}
      {workbench.platform === 'mac' && (
        <MacWindowButtons className={styles.windowControls} />
      )}
      <ToolbarMenuButton
        icon="menu"
        label="Main Menu"
        items={mainMenuItems}
        align="left"
      />
      <button
        type="button"
        className={styles.widget}
        title={NOT_READY_LABEL}
        disabled
      >
        <span className={styles.projectBadge} aria-hidden="true">
          {WORKSPACE_NAME[0].toUpperCase()}
        </span>
        {WORKSPACE_NAME}
        <IdeIcon name="chevronDown" />
      </button>
      <button
        type="button"
        className={styles.widget}
        title={NOT_READY_LABEL}
        disabled
      >
        <IdeIcon name="vcs" />
        main
        <IdeIcon name="chevronDown" />
      </button>

      <div className={styles.spacer} />

      <button
        type="button"
        className={styles.widget}
        title={NOT_READY_LABEL}
        disabled
      >
        <FileKindIcon kind={runConfiguration.kind} />
        {runConfiguration.name}
        <IdeIcon name="chevronDown" />
      </button>
      {/* 실행 중이면 초록 바탕의 재시작 버튼, 꺼져 있으면 초록 세모.
          [React] 같은 자리에 같은 컴포넌트를 두고 값만 바꿔서, 눌러도 포커스가 버튼에 남아 있다 */}
      <ToolbarButton
        icon={isRunning ? 'rerunWidget' : 'run'}
        label={
          isRunning
            ? `Rerun '${runConfiguration.name}'`
            : `Run '${runConfiguration.name}'`
        }
        className={isRunning ? styles.rerunButton : undefined}
        onClick={onRun}
      />
      {/* Debug는 모양만 있다 */}
      <ToolbarButton icon="debug" label="Debug" />
      {/* [React] 조건 && 요소: 실행 중일 때만 빨간 정지 버튼을 그린다 */}
      {isRunning && (
        <ToolbarButton
          icon="stopWidget"
          label={`Stop '${runConfiguration.name}'`}
          className={styles.stopButton}
          onClick={runProcess.stop}
        />
      )}
      <ToolbarButton icon="moreVertical" label="More actions" />
      <AccountButton workbench={workbench} />
      <ToolbarButton
        icon="search"
        label="Search Everywhere (Shift Shift)"
        onClick={layout.openCommandPalette}
      />
      <ToolbarMenuButton
        icon="settings"
        label="IDE and Project Settings"
        items={createSettingsMenuItems(workbench, shortcut)}
        align="right"
      />
    </header>
  )
}

// 톱니바퀴 메뉴. 고르면 설정 창의 그 목차가 열린다
function createSettingsMenuItems(
  workbench: WorkbenchState,
  shortcut: (keys: string) => string,
): ContextMenuItem[] {
  return [
    {
      label: 'Settings...',
      shortcut: shortcut('Cmd+,'),
      onSelect: () => workbench.openSettings(),
    },
    {
      label: 'Folder Structure Theme...',
      onSelect: () => workbench.openSettings('Appearance'),
    },
    { label: 'Plugins...', onSelect: workbench.openPlugins },
  ]
}

type ToolbarButtonProps = {
  icon: IdeIconName
  // 마우스를 올리면 보이는 이름이자 화면 읽기 프로그램이 읽는 이름
  label: string
  // 재시작과 정지 버튼에만 배경색을 넣으려고 넘긴다
  className?: string
  // 없으면 모양만 있는 버튼이라 누를 수 없고, 이름 뒤에 '개발 중'이 붙는다
  onClick?: () => void
}

function ToolbarButton({
  icon,
  label,
  className = '',
  onClick,
}: ToolbarButtonProps) {
  const title = onClick ? label : `${label} (${NOT_READY_LABEL})`
  return (
    <button
      type="button"
      className={`${styles.iconButton} ${className}`}
      title={title}
      aria-label={title}
      disabled={!onClick}
      onClick={onClick}
    >
      <IdeIcon name={icon} />
    </button>
  )
}
