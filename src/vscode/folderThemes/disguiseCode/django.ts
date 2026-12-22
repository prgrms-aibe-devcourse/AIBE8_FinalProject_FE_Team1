import { toDisguiseRole, type DisguiseRole } from '../disguiseRoles'
import { toBaseName, toPascalCase, toSnakeCase } from '../types'

// Django(Python) 테마의 위장 코드. 역할마다 다른 종류의 코드(뷰, 폼, 모델, 필터 …)처럼 보인다
// name: 클래스 이름 앞부분 ('bigtech' → 'Bigtech'), section: snake_case 이름 ('tech_blog')
type CodeNames = { name: string; section: string }

export function toDjangoDisguiseCode(filePath: string): string {
  const section = toSnakeCase(toBaseName(filePath))
  const names = { name: toPascalCase(section), section }
  return DJANGO_CODE_BY_ROLE[toDisguiseRole(filePath)](names)
}

const DJANGO_CODE_BY_ROLE: Record<DisguiseRole, (names: CodeNames) => string> =
  {
    // AI 어시스턴트: 질문을 받아 모델 API의 답을 흘려보내는 뷰
    assistant: ({ name }) => `from django.http import StreamingHttpResponse
from rest_framework.permissions import IsAuthenticated
from rest_framework.views import APIView

from assistant.client import AssistantClient
from assistant.serializers import PromptSerializer


class ${name}AssistantView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = PromptSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        client = AssistantClient()
        chunks = client.stream(
            prompt=serializer.validated_data["prompt"],
            user_id=request.user.id,
        )
        return StreamingHttpResponse(chunks, content_type="text/event-stream")
`,

    // 파트너 목록 표: 정렬·페이지를 지원하는 목록 API
    partnerTable: ({
      name,
      section,
    }) => `from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.generics import ListAPIView
from rest_framework.pagination import PageNumberPagination

from partners.models import Partner
from partners.serializers import PartnerSerializer


class PartnerPagination(PageNumberPagination):
    page_size = 20
    max_page_size = 100
    page_size_query_param = "page_size"


class ${name}PartnerListView(ListAPIView):
    serializer_class = PartnerSerializer
    pagination_class = PartnerPagination
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = ["name", "region"]
    ordering_fields = ["name", "region", "contract_ends_at", "monthly_volume"]
    ordering = ["name"]

    def get_queryset(self):
        return Partner.objects.filter(section="${section}", is_active=True)
`,

    // API 키 발급: 이름을 검사하고 키를 만드는 시리얼라이저
    apiKeyForm: ({ name }) => `import re
import secrets

from django.contrib.auth.hashers import make_password
from rest_framework import serializers

from api_keys.models import ApiKey

KEY_NAME_PATTERN = re.compile(r"^[a-z0-9-]{3,32}$")
SECRET_BYTES = 32


class ${name}ApiKeySerializer(serializers.ModelSerializer):
    secret = serializers.CharField(read_only=True)

    class Meta:
        model = ApiKey
        fields = ["id", "name", "scopes", "created_at", "secret"]
        read_only_fields = ["id", "created_at"]

    def validate_name(self, value):
        if not KEY_NAME_PATTERN.match(value):
            raise serializers.ValidationError("Use 3-32 lowercase letters, numbers or dashes.")
        owner = self.context["request"].user
        if ApiKey.objects.filter(owner=owner, name=value).exists():
            raise serializers.ValidationError("A key with this name already exists.")
        return value

    def create(self, validated_data):
        secret = "sk_" + secrets.token_hex(SECRET_BYTES)
        api_key = ApiKey.objects.create(
            owner=self.context["request"].user,
            hashed_secret=make_password(secret),
            **validated_data,
        )
        api_key.secret = secret
        return api_key
`,

    // 보안 설정: 로그인한 기기 목록과 로그아웃시키기
    securitySettings: ({
      name,
    }) => `from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ViewSet

from accounts.models import UserSession
from accounts.serializers import UserSessionSerializer


class ${name}SessionViewSet(ViewSet):
    permission_classes = [IsAuthenticated]

    def list(self, request):
        sessions = UserSession.objects.filter(user=request.user).order_by("-last_seen_at")
        serializer = UserSessionSerializer(
            sessions,
            many=True,
            context={"current_session_key": request.session.session_key},
        )
        return Response(serializer.data)

    def destroy(self, request, pk=None):
        session = get_object_or_404(UserSession, pk=pk, user=request.user)
        if session.session_key == request.session.session_key:
            return Response(
                {"detail": "Use sign out to end the current session."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        session.revoke()
        return Response(status=status.HTTP_204_NO_CONTENT)
`,

    // 가입 첫 안내: 단계를 하나씩 넘기는 모델
    onboarding: ({ name }) => `from django.conf import settings
from django.db import models
from django.utils import timezone


class ${name}Onboarding(models.Model):
    class Step(models.TextChoices):
        PROFILE = "profile"
        TEAM = "team"
        INVITE = "invite"
        DONE = "done"

    ORDER = [Step.PROFILE, Step.TEAM, Step.INVITE, Step.DONE]

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    step = models.CharField(max_length=16, choices=Step.choices, default=Step.PROFILE)
    team_name = models.CharField(max_length=60, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    @property
    def is_completed(self):
        return self.step == self.Step.DONE

    def advance(self):
        if self.is_completed:
            raise ValueError(f"onboarding for user {self.user_id} is already completed")
        self.step = self.ORDER[self.ORDER.index(self.step) + 1]
        if self.is_completed:
            self.completed_at = timezone.now()
        self.save(update_fields=["step", "completed_at"])
`,

    // 알림 설정: 매주 정해진 시간에 알림 요약을 보내는 작업
    notificationSettings: ({ name }) => `import logging
from datetime import timedelta

from celery import shared_task
from django.utils import timezone

from notifications.digest import send_digest
from notifications.models import NotificationPreference

logger = logging.getLogger(__name__)


@shared_task(name="notifications.${name.toLowerCase()}_weekly_digest")
def send_weekly_digest():
    since = timezone.now() - timedelta(weeks=1)
    preferences = NotificationPreference.objects.filter(email_digest=True).select_related("user")

    sent_count = 0
    for preference in preferences.iterator():
        send_digest(preference.user, since=since)
        sent_count += 1

    logger.info("weekly digest sent to %s members", sent_count)
    return sent_count
`,

    // 피드 목록: 커서로 다음 페이지를 이어 주는 목록 API
    feedList: ({
      name,
      section,
    }) => `from rest_framework.generics import ListAPIView
from rest_framework.pagination import CursorPagination

from feed.models import FeedItem
from feed.serializers import FeedItemSerializer


class FeedCursorPagination(CursorPagination):
    page_size = 20
    ordering = "-published_at"


class ${name}FeedView(ListAPIView):
    serializer_class = FeedItemSerializer
    pagination_class = FeedCursorPagination

    def get_queryset(self):
        return FeedItem.objects.filter(source="${section}").only(
            "id", "title", "url", "points", "published_at"
        )
`,

    // 검색 필터: 주소의 조건(?q=&tag=)으로 목록을 거르는 필터
    searchFilter: ({ name }) => `import django_filters
from django.db.models import Q

from documents.models import Document


class ${name}Filter(django_filters.FilterSet):
    q = django_filters.CharFilter(method="filter_query")
    tag = django_filters.AllValuesMultipleFilter(field_name="tags__name")
    created_from = django_filters.DateFilter(field_name="created_at", lookup_expr="gte")
    created_to = django_filters.DateFilter(field_name="created_at", lookup_expr="lte")
    sort = django_filters.OrderingFilter(fields=(("created_at", "recent"), ("score", "relevance")))

    class Meta:
        model = Document
        fields = ["q", "tag", "created_from", "created_to"]

    def filter_query(self, queryset, name, value):
        value = value.strip()
        if not value:
            return queryset
        return queryset.filter(Q(title__icontains=value) | Q(body__icontains=value))
`,

    // 지표 대시보드: 섹션의 지표를 모아 합계와 함께 돌려주는 뷰
    metricsDashboard: ({ name, section }) => `from django.db.models import Sum
from rest_framework.response import Response
from rest_framework.views import APIView

from metrics.models import Metric
from metrics.serializers import MetricSerializer

SECTION = "${section}"


class ${name}SummaryView(APIView):
    def get(self, request):
        metrics = Metric.objects.filter(section=SECTION).order_by("-value")
        total = metrics.aggregate(total=Sum("value"))["total"] or 0

        return Response(
            {
                "section": SECTION,
                "total": total,
                "metrics": MetricSerializer(metrics, many=True).data,
            }
        )
`,
  }
