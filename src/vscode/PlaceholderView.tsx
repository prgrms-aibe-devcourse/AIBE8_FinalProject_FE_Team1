import styles from './PlaceholderView.module.css'

export type PlaceholderViewContent = {
  message?: string
  buttonLabel?: string
}

type PlaceholderViewProps = {
  content: PlaceholderViewContent
  // 버튼을 누르면 할 일
  onClickButton: () => void
}

export function PlaceholderView({
  content,
  onClickButton,
}: PlaceholderViewProps) {
  return (
    <div className={styles.placeholderView}>
      {content.message && <p className={styles.message}>{content.message}</p>}
      {content.buttonLabel && (
        <button type="button" className={styles.button} onClick={onClickButton}>
          {content.buttonLabel}
        </button>
      )}
    </div>
  )
}
