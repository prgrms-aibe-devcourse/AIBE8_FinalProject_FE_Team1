import type { ReactNode } from 'react'
import { CountBadge } from '../vscode/CountBadge'
import { NOT_READY_LABEL } from '../vscode/notReady'
import { IdeIcon } from './IdeIcon'
import type { IdeIconName } from './ideIcons'
import styles from './ToolStripe.module.css'

type StripeButton = {
  icon: IdeIconName
  label: string
  // 이 버튼이 여는 창이 지금 열려 있는지. 열려 있으면 버튼 배경이 밝아진다
  isOpen?: boolean
  // 새로 온 것의 개수. 0보다 크면 아이콘 오른쪽 위에 배지로 보인다
  badgeCount?: number
  // true면 아이콘 오른쪽 위에 초록 점을 찍는다 (실행 중인 Run 버튼)
  hasLiveDot?: boolean
  // 없으면 모양만 있는 버튼이라 누를 수 없고, 이름 뒤에 '개발 중'이 붙는다
  onClick?: () => void
}

type StripeItem = StripeButton | 'separator'

// [React] props: 버튼 목록은 IntellijWorkbench가 정해서 넘긴다. 왼쪽과 오른쪽 줄이 이 컴포넌트를 같이 쓴다
type ToolStripeProps = {
  label: string
  topButtons: StripeItem[]
  bottomButtons: StripeItem[]
  // 위쪽 버튼 맨 아래에 붙일 버튼. 스스로 창을 여는 시계 버튼이 쓴다. 버튼 모양을 받아서 그린다
  renderTopExtra?: (className: string) => ReactNode
}

// 화면 양쪽 끝의 도구 창 아이콘 줄
export function ToolStripe({
  label,
  topButtons,
  bottomButtons,
  renderTopExtra,
}: ToolStripeProps) {
  return (
    <nav className={styles.stripe} aria-label={label}>
      <StripeGroup items={topButtons}>
        {renderTopExtra?.(styles.button)}
      </StripeGroup>
      <StripeGroup items={bottomButtons} />
    </nav>
  )
}

function toButtonTitle({ label, onClick }: StripeButton): string {
  return onClick ? label : `${label} (${NOT_READY_LABEL})`
}

type StripeGroupProps = {
  items: StripeItem[]
  children?: ReactNode
}

function StripeGroup({ items, children }: StripeGroupProps) {
  return (
    <div className={styles.group}>
      {/* [React] map: 목록의 항목마다 버튼 또는 구분선을 하나씩 그린다. key는 React가 항목을 구별하는 이름이다 */}
      {items.map((item) =>
        item === 'separator' ? (
          <div key={item} className={styles.separator} />
        ) : (
          <button
            key={item.label}
            type="button"
            className={item.isOpen ? styles.openButton : styles.button}
            title={toButtonTitle(item)}
            aria-label={toButtonTitle(item)}
            disabled={!item.onClick}
            aria-pressed={item.isOpen}
            onClick={item.onClick}
          >
            <IdeIcon name={item.icon} />
            <span className={styles.badge}>
              <CountBadge count={item.badgeCount ?? 0} />
            </span>
            {item.hasLiveDot && <span className={styles.liveDot} />}
          </button>
        ),
      )}
      {children}
    </div>
  )
}
