import { splitLinks } from '../domains/chat/messageLinks'
import styles from './MessageText.module.css'

type MessageTextProps = {
  message: { content: string; hidden: boolean }
}

// 채팅 메시지의 글 (#369). http와 https 주소만 새 탭으로 여는 링크가 되고 나머지는 글자로만 그려진다
export function MessageText({ message }: MessageTextProps) {
  if (message.hidden) {
    return message.content
  }
  return splitLinks(message.content).map(({ text, isLink }, index) =>
    isLink ? (
      <a
        key={index}
        className={styles.link}
        href={text}
        target="_blank"
        rel="noopener noreferrer"
      >
        {text}
      </a>
    ) : (
      text
    ),
  )
}
