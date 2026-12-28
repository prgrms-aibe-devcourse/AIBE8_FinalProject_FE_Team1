// 글자 수를 서버와 같은 방법으로 센다. '😀'.length는 2지만 서버는 1글자로 센다
export function countCharacters(text: string): number {
  return [...text].length
}
