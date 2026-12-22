import { getForgeRanking } from '../../../api/forge'
import { usePagedRanking } from '../usePagedRanking'

// 대장간 무기 랭킹 탭 (#207). 한 사람당 대표 무기 하나, 전투력 순으로 20명씩.
// 받기·검색·더 보기는 오목 랭킹과 같은 usePagedRanking이 맡는다
export function useForgeRanking() {
  return usePagedRanking(getForgeRanking)
}
