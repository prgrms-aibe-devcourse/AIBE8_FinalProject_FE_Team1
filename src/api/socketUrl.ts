// WebSocket 접속 주소를 만든다. 개발은 VITE_API_BASE_URL(http://localhost:8080)을 ws://로 바꾸고,
// 배포는 이 값이 비어 있어 지금 페이지 주소(https://teum.it.kr → wss://)를 쓴다
export function toSocketUrl(path: string): URL {
  const url = new URL(
    path,
    import.meta.env.VITE_API_BASE_URL || window.location.origin,
  )
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
  return url
}
