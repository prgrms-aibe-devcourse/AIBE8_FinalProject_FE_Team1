import type { QuizItem } from './quiz'

// HTTP 상태 코드 퀴즈 문제. answer: 코드, label: 표준 이름(Reason Phrase), hint: 언제 오는지 한 줄.
// 문제는 "코드 → 이름"과 "이름 → 코드"를 섞어 낸다. 보기는 같은 목록에서 고르므로 서로 헷갈릴 만한 것을 골고루 넣었다
export const HTTP_STATUS_ITEMS: QuizItem[] = [
  { answer: '100', label: 'Continue', hint: '본문을 계속 보내도 된다' },
  {
    answer: '101',
    label: 'Switching Protocols',
    hint: 'WebSocket으로 바꿀 때',
  },
  { answer: '200', label: 'OK', hint: '요청 성공' },
  { answer: '201', label: 'Created', hint: 'POST로 새로 만들었다' },
  { answer: '202', label: 'Accepted', hint: '받았지만 처리는 나중에' },
  { answer: '204', label: 'No Content', hint: '성공했지만 돌려줄 본문이 없다' },
  { answer: '206', label: 'Partial Content', hint: 'Range 요청으로 일부만' },
  { answer: '301', label: 'Moved Permanently', hint: '주소가 영영 바뀌었다' },
  { answer: '302', label: 'Found', hint: '잠깐 다른 주소로' },
  { answer: '304', label: 'Not Modified', hint: '캐시를 그대로 써도 된다' },
  {
    answer: '307',
    label: 'Temporary Redirect',
    hint: '메서드를 바꾸지 않는 임시 이동',
  },
  {
    answer: '308',
    label: 'Permanent Redirect',
    hint: '메서드를 바꾸지 않는 영구 이동',
  },
  { answer: '400', label: 'Bad Request', hint: '요청 모양이 잘못됐다' },
  { answer: '401', label: 'Unauthorized', hint: '로그인(인증)이 필요하다' },
  { answer: '403', label: 'Forbidden', hint: '누군지 알지만 권한이 없다' },
  { answer: '404', label: 'Not Found', hint: '그런 리소스가 없다' },
  { answer: '405', label: 'Method Not Allowed', hint: '그 메서드는 안 받는다' },
  { answer: '406', label: 'Not Acceptable', hint: 'Accept에 맞는 응답이 없다' },
  { answer: '408', label: 'Request Timeout', hint: '요청이 너무 늦게 왔다' },
  { answer: '409', label: 'Conflict', hint: '지금 상태와 부딪힌다' },
  { answer: '410', label: 'Gone', hint: '있었는데 영영 없어졌다' },
  { answer: '413', label: 'Payload Too Large', hint: '본문이 너무 크다' },
  {
    answer: '415',
    label: 'Unsupported Media Type',
    hint: 'Content-Type을 못 읽는다',
  },
  {
    answer: '418',
    label: "I'm a teapot",
    hint: '저는 찻주전자입니다 (만우절 RFC)',
  },
  {
    answer: '422',
    label: 'Unprocessable Content',
    hint: '모양은 맞는데 내용이 틀렸다',
  },
  { answer: '429', label: 'Too Many Requests', hint: '너무 자주 보냈다' },
  { answer: '500', label: 'Internal Server Error', hint: '서버가 터졌다' },
  { answer: '501', label: 'Not Implemented', hint: '서버가 그 기능을 모른다' },
  {
    answer: '502',
    label: 'Bad Gateway',
    hint: '뒤쪽 서버가 이상한 응답을 줬다',
  },
  { answer: '503', label: 'Service Unavailable', hint: '점검 중이거나 과부하' },
  {
    answer: '504',
    label: 'Gateway Timeout',
    hint: '뒤쪽 서버가 제때 답하지 않았다',
  },
]
