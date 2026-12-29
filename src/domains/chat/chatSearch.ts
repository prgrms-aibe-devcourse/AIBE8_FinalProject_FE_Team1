// 대화 목록 검색창에 쓴 글자가 대화 제목에 들어 있으면 true (#296).
// 앞뒤 빈칸과 대소문자는 가리지 않고, 비어 있으면 모든 대화가 맞는다
export function matchesChatTitle(title: string, query: string): boolean {
  return title.toLowerCase().includes(query.trim().toLowerCase())
}
