import {
  createSubscription,
  deleteSubscription,
  getKeywordGroups,
  getMySubscriptions,
} from '../../api/news'
import {
  useKeywordSubscription,
  type KeywordSubscriptionApi,
  type KeywordSubscriptionOptions,
} from '../../shared/useKeywordSubscription'

const NEWS_SUBSCRIPTION_API: KeywordSubscriptionApi = {
  getKeywordGroups,
  getMySubscriptions,
  createSubscription,
  deleteSubscription,
}

// 뉴스 키워드 파일(subscription/keywords)의 재료와 브레이크포인트 구독 (KEYWORD-04, #177).
// 구독이 바뀌면 Workbench가 구독한 키워드 기사 파일을 첫 페이지부터 다시 불러온다
export function useKeywordFile(options: KeywordSubscriptionOptions) {
  return useKeywordSubscription(NEWS_SUBSCRIPTION_API, options)
}
