import { toIdeIconUrl, type IdeIconName } from './ideIcons'

// 아이콘 하나. 크기와 색은 SVG 파일에 정해진 그대로 쓴다 (대부분 16×16).
// [React] props: name은 그릴 아이콘 이름.
// alt="": 뜻은 버튼의 aria-label이나 옆의 글자가 알려 주므로 화면 읽기 프로그램은 그림을 건너뛴다
export function IdeIcon({ name }: { name: IdeIconName }) {
  return <img src={toIdeIconUrl(name)} alt="" draggable={false} />
}
