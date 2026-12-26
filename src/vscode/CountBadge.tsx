import styles from './CountBadge.module.css'

type CountBadgeProps = {
  // 0이면 아무것도 그리지 않는다
  count: number
}

// 새로 온 것의 개수를 적는 작은 배지 (#266)
export function CountBadge({ count }: CountBadgeProps) {
  if (count === 0) {
    // [React] null을 돌려주면 아무것도 그리지 않는다
    return null
  }
  return <span className={styles.badge}>{count > 99 ? '99+' : count}</span>
}
