import type { MouseEvent } from 'react'
import { NOT_READY_LABEL } from './notReady'
import { useCloseOnOutsideClick } from './useCloseOnOutsideClick'
import styles from './ContextMenu.module.css'

// 메뉴 한 줄. 'separator'는 항목 사이 구분선
// - shortcut: 오른쪽에 흐리게 보이는 단축키 글자 (이미 OS 모양으로 바꾼 글자를 넣는다)
// - submenu: 있으면 오른쪽에 > 표시가 붙고, 마우스를 올리면 옆으로 하위 메뉴가 열린다
// - onSelect: 눌렀을 때 할 일. submenu도 없이 비어 있으면 아직 만들지 않은 항목이라 누를 수 없다
export type ContextMenuItem =
  | {
      label: string
      shortcut?: string
      isDisabled?: boolean
      submenu?: ContextMenuItem[]
      onSelect?: () => void
    }
  | 'separator'

type ContextMenuProps = {
  // 메뉴 왼쪽 위 모서리의 화면 위치(px). opensUpward면 y는 메뉴 아래쪽 끝 위치다
  x: number
  y: number
  // 화면 아래쪽 버튼(톱니바퀴)의 메뉴처럼 위로 열 때 true. 하위 메뉴도 아래쪽 끝을 맞춘다
  opensUpward?: boolean
  // Codex 탭의 메뉴일 때 true. 모서리가 크게 둥글고, x가 메뉴 오른쪽 끝 위치이며, 하위 메뉴가 왼쪽으로 열린다.
  // Codex 탭은 화면 오른쪽 끝에 있어서 오른쪽으로 열면 메뉴가 화면 밖으로 나간다
  isCodexMenu?: boolean
  // 화면 오른쪽 끝 버튼의 메뉴일 때 true. x가 메뉴 오른쪽 끝 위치가 된다
  alignsRight?: boolean
  items: ContextMenuItem[]
  onClose: () => void
}

// 브라우저 기본 우클릭 메뉴 대신 보여주는 VSCode 모양 메뉴.
// 탐색기 우클릭 메뉴와 타이틀바 메뉴(File·Edit… / ☰)와 Codex 탭의 제목 줄 메뉴가 같이 쓴다
export function ContextMenu({
  x,
  y,
  opensUpward = false,
  isCodexMenu = false,
  alignsRight = isCodexMenu,
  items,
  onClose,
}: ContextMenuProps) {
  // 메뉴 밖을 누르거나, 창을 떠나거나, Esc를 누르면 닫는다
  useCloseOnOutsideClick(onClose)

  return (
    // [React] style={{ left, top }}: 메뉴를 x, y 위치에 띄운다
    <ul
      // 해당하는 모양의 클래스만 골라 한 줄로 잇는다
      className={[
        styles.contextMenu,
        opensUpward && styles.upward,
        isCodexMenu && styles.codexMenu,
      ]
        .filter(Boolean)
        .join(' ')}
      style={{
        ...(alignsRight ? { right: window.innerWidth - x } : { left: x }),
        ...(opensUpward ? { bottom: window.innerHeight - y } : { top: y }),
      }}
      role="menu"
    >
      <MenuItems items={items} />
    </ul>
  )
}

// 할 일도 하위 메뉴도 없으면 아직 만들지 않은 항목이다. isDisabled로 일부러 막은 항목은 빼고 본다
function isNotReady(item: Exclude<ContextMenuItem, 'separator'>): boolean {
  return !item.onSelect && !item.submenu && !item.isDisabled
}

// 메뉴 항목 목록. 하위 메뉴도 같은 컴포넌트로 그린다
function MenuItems({ items }: { items: ContextMenuItem[] }) {
  return (
    // [React] <>...</>(Fragment): 감싸는 태그 없이 여러 요소를 돌려준다
    <>
      {/* [React] 배열.map: 항목마다 <li>를 하나씩 만든다. key는 React가 항목을 구분하는 이름 */}
      {items.map((item, index) =>
        item === 'separator' ? (
          <li key={`separator-${index}`} className={styles.separator} />
        ) : (
          <li
            key={item.label}
            // 하위 메뉴가 있는 줄은 마우스를 올렸을 때 하위 메뉴를 보여주는 스타일을 쓴다
            className={item.submenu ? styles.submenuParent : undefined}
          >
            <button
              type="button"
              className={styles.item}
              title={isNotReady(item) ? NOT_READY_LABEL : undefined}
              disabled={item.isDisabled || isNotReady(item)}
              onClick={(event: MouseEvent) => {
                // 하위 메뉴가 있는 줄을 눌렀을 때는 메뉴를 닫지 않는다.
                // 클릭이 window까지 올라가면 위 useCloseOnOutsideClick이 메뉴를 닫으므로 여기서 멈춘다
                if (item.submenu) {
                  event.stopPropagation()
                  return
                }
                item.onSelect?.()
              }}
            >
              <span>{item.label}</span>
              {/* [React] 조건 && 요소: 단축키가 있을 때만 그린다 */}
              {item.shortcut && (
                <span className={styles.shortcut}>{item.shortcut}</span>
              )}
              {item.submenu && <i className="codicon codicon-chevron-right" />}
            </button>
            {item.submenu && (
              <ul className={styles.submenu} role="menu">
                <MenuItems items={item.submenu} />
              </ul>
            )}
          </li>
        ),
      )}
    </>
  )
}
