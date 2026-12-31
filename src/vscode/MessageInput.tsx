import type { ComponentProps, KeyboardEvent } from 'react'
import {
  countMessageLength,
  isTooLong,
  MAX_MESSAGE_LENGTH,
} from '../domains/chat/messageLength'
import styles from './MessageInput.module.css'

// 이 글자 수부터 글자 수를 보여 준다
const LENGTH_VISIBLE_FROM = 250
const MAX_ROWS = 6

type MessageInputProps = Omit<ComponentProps<'textarea'>, 'value'> & {
  value: string
}

// 전체 채팅과 1:1 채팅의 메시지 입력창 (#368). Enter로 보내고 Shift+Enter로 줄을 바꾼다
export function MessageInput({
  className,
  value,
  ...props
}: MessageInputProps) {
  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // 한글을 조합하는 중에 누른 Enter는 글자를 완성하는 키라서 보내지 않는다. Safari는 keyCode 229로만 알 수 있다
    const isComposing =
      event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229
    if (event.key !== 'Enter' || event.shiftKey || isComposing) {
      return
    }
    event.preventDefault()
    event.currentTarget.form?.requestSubmit()
  }

  return (
    <textarea
      {...props}
      className={`${styles.input} ${className ?? ''}`}
      value={value}
      // 내용에 맞춰 늘어나는 CSS(field-sizing)가 없는 브라우저에서도 줄바꿈만큼은 늘린다
      rows={Math.min(value.split('\n').length, MAX_ROWS)}
      onKeyDown={handleKeyDown}
    />
  )
}

type MessageLengthProps = {
  content: string
}

// 300자에 가까워지면 보이는 글자 수. 넘으면 보낼 수 없다고 알린다
export function MessageLength({ content }: MessageLengthProps) {
  const length = countMessageLength(content)
  if (length < LENGTH_VISIBLE_FROM) {
    return null
  }
  return isTooLong(content) ? (
    <p role="alert" className={styles.length}>
      {MAX_MESSAGE_LENGTH}자까지 보낼 수 있습니다 ({length}/{MAX_MESSAGE_LENGTH}
      )
    </p>
  ) : (
    <p className={styles.length}>
      {length}/{MAX_MESSAGE_LENGTH}
    </p>
  )
}
