import { getOmokRanking } from '../../api/game'
import { usePagedRanking } from './usePagedRanking'

// 오목 랭킹 탭 (#203). 처음 화면 "내 전적" 카드의 랭킹 탭이 열릴 때 1쪽(20명)을 받는다.
// 받기·검색·더 보기는 usePagedRanking이 맡는다
export function useOmokRanking() {
  return usePagedRanking(getOmokRanking)
}
