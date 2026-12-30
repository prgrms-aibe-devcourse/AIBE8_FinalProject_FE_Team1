import { useCallback, useState, type MouseEvent } from 'react'
import { ContextMenu, type ContextMenuItem } from '../vscode/ContextMenu'
import { IdeIcon } from './IdeIcon'
import type { IdeIconName } from './ideIcons'
import styles from './IdeToolbar.module.css'

type ToolbarMenuButtonProps = {
  icon: IdeIconName
  // 마우스를 올리면 보이는 이름이자 화면 읽기 프로그램이 읽는 이름
  label: string
  items: ContextMenuItem[]
  // 메뉴를 버튼의 어느 쪽 끝에 맞출지. 화면 오른쪽에 있는 버튼은 'right'로 해야 메뉴가 화면 밖으로 나가지 않는다
  align: 'left' | 'right'
  // 계정 버튼에 로그인 표시(초록 점)를 넣을 때만 넘긴다
  className?: string
}

const MENU_WIDTH_PX = 240
const MENU_GAP_PX = 4

// 누르면 바로 아래에 메뉴가 열리는 도구 줄 버튼. 메인 메뉴, 계정, 설정 버튼이 쓴다
export function ToolbarMenuButton({
  icon,
  label,
  items,
  align,
  className = '',
}: ToolbarMenuButtonProps) {
  // [React] useState: 메뉴가 뜰 화면 위치. undefined면 메뉴가 닫혀 있다
  const [menuPosition, setMenuPosition] = useState<{ x: number; y: number }>()
  // [React] useCallback: 다시 그려도 같은 함수를 넘겨, ContextMenu가 닫기 이벤트를 매번 다시 등록하지 않게 한다
  const closeMenu = useCallback(() => setMenuPosition(undefined), [])

  // 닫혀 있으면 열고, 열려 있으면 닫는다
  const toggleMenu = (event: MouseEvent<HTMLButtonElement>) => {
    if (menuPosition) {
      closeMenu()
      return
    }
    const button = event.currentTarget.getBoundingClientRect()
    setMenuPosition({
      x: align === 'left' ? button.left : button.right - MENU_WIDTH_PX,
      y: button.bottom + MENU_GAP_PX,
    })
  }

  return (
    // ContextMenu는 창 전체의 클릭에 닫힌다. 메뉴를 연 클릭이 창까지 올라가 바로 닫히지 않게 버튼에서 막는다
    <>
      <button
        type="button"
        className={`${styles.iconButton} ${className}`}
        title={label}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={menuPosition !== undefined}
        onClick={(event) => {
          event.stopPropagation()
          toggleMenu(event)
        }}
      >
        <IdeIcon name={icon} />
      </button>
      {/* [React] 위치가 정해졌을 때만 메뉴를 그린다 */}
      {menuPosition && (
        <ContextMenu
          x={menuPosition.x}
          y={menuPosition.y}
          items={items}
          onClose={closeMenu}
        />
      )}
    </>
  )
}
