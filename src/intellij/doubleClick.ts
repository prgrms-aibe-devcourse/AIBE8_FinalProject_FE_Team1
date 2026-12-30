// 이어서 누른 횟수가 짝수면 더블 클릭으로 본다 (2번, 4번, 6번...).
// 브라우저의 dblclick 이벤트는 2번째에만 오고, 쉬지 않고 이어 누른 4번째부터는 오지 않는다.
// 그래서 클릭할 때마다 브라우저가 알려 주는 횟수(event.detail)를 넣어 직접 판단한다.
// 키보드로 버튼을 누르면 횟수가 0이라 더블 클릭이 아니다
export function isDoubleClick(clickCount: number): boolean {
  return clickCount > 0 && clickCount % 2 === 0
}
