import styles from './MacWindowButtons.module.css'

type MacWindowButtonsProps = {
  // 버튼 크기(--window-button-size), 간격(gap), 바깥 여백(margin)을 정하는 클래스. 두 화면의 값이 달라서 받는다
  className: string
}

// 맥 창 버튼(빨강 닫기, 노랑 최소화, 초록 전체 화면). VSCode 화면과 IntelliJ 화면이 같이 쓴다.
// 보이기만 하는 그림이라 눌러도 아무 일이 없다. 기호를 보이고 숨기는 것은 CSS가 한다.
// 기호의 모양과 크기는 macOS가 그리는 14px 버튼에서 재서, 좌표(viewBox)도 14칸이다
export function MacWindowButtons({ className }: MacWindowButtonsProps) {
  return (
    // [React] aria-hidden: 꾸미기용 그림이라 화면을 읽어 주는 프로그램이 건너뛰게 한다
    <div className={`${styles.buttons} ${className}`} aria-hidden="true">
      <span className={styles.close}>
        <svg viewBox="0 0 14 14">
          <path
            d="M4 4 L10 10 M10 4 L4 10"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className={styles.minimize}>
        <svg viewBox="0 0 14 14">
          <rect x="3" y="6" width="8" height="2" rx="0.5" fill="currentColor" />
        </svg>
      </span>
      <span className={styles.zoom}>
        {/* 왼쪽 위와 오른쪽 아래로 벌어지는 세모 두 개 */}
        <svg viewBox="0 0 14 14">
          <path
            d="M4 4 H9.3 L4 9.3 Z M10 10 H4.7 L10 4.7 Z"
            fill="currentColor"
          />
        </svg>
      </span>
    </div>
  )
}
