import { useState } from 'react'
import type { PostImage } from '../api/community'
import { IconButton } from './IconButton'
import styles from './PostImages.module.css'

type PostImagesProps = {
  images: PostImage[]
  // 주면 줄마다 빼는 버튼이 보인다 (글을 쓰거나 고칠 때)
  onRemove?: (imageId: number) => void
}

// 글에 붙은 사진 (#289). 큰 사진이 바로 보이면 눈에 띄어서 첨부 파일 이름만 보이고, 누르면 펼쳐진다
export function PostImages({ images, onRemove }: PostImagesProps) {
  return (
    <ul className={styles.images}>
      {images.map((image, index) => (
        <PostImageRow
          key={image.imageId}
          image={image}
          name={`image-${index + 1}.jpg`}
          onRemove={onRemove && (() => onRemove(image.imageId))}
        />
      ))}
    </ul>
  )
}

type PostImageRowProps = {
  image: PostImage
  name: string
  onRemove?: () => void
}

// 사진 한 장: 파일 이름 줄 | 펼치면 사진
function PostImageRow({ image, name, onRemove }: PostImageRowProps) {
  // [React] useState: 펼쳤는지, 사진을 받지 못했는지
  const [isOpen, setIsOpen] = useState(false)
  const [isBroken, setIsBroken] = useState(false)

  return (
    <li>
      <div className={styles.row}>
        <button
          type="button"
          className={styles.nameButton}
          aria-expanded={isOpen}
          onClick={() => {
            setIsOpen(!isOpen)
            setIsBroken(false)
          }}
        >
          <i
            className={`codicon codicon-chevron-${isOpen ? 'down' : 'right'}`}
          />
          <i className="codicon codicon-file-media" />
          {name}
        </button>
        {onRemove && (
          <IconButton
            icon="close"
            label={`Remove ${name}`}
            onClick={onRemove}
          />
        )}
      </div>
      {isOpen && !isBroken && (
        <img
          // [React] key: 글을 새로고침해 주소가 바뀌면 사진을 새로 받는다
          key={image.url}
          className={styles.image}
          src={image.url}
          alt={name}
          onError={() => setIsBroken(true)}
        />
      )}
      {/* 사진 주소는 1시간만 열린다. 글을 다시 받으면 새 주소가 온다 */}
      {isOpen && isBroken && (
        <p className={styles.message} role="alert">
          사진을 불러오지 못했습니다. 위쪽의 새로고침을 눌러 주세요.
        </p>
      )}
    </li>
  )
}
