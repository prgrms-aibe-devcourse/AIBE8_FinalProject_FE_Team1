import { toDisguiseRole, type DisguiseRole } from '../disguiseRoles'
import { toBaseName, toPascalCase } from '../types'

// Spring Boot(Java) 테마의 위장 코드. 역할마다 다른 종류의 클래스(컨트롤러, 서비스, 설정 …)처럼 보인다.
// Java는 public 클래스 이름이 파일 이름과 같아야 해서, 클래스 이름은 역할과 상관없이 파일 이름을 그대로 쓴다 (Ai.java → class Ai)
// className: 클래스 이름, packageName: 파일이 있는 폴더 (com.dashboard.news), section: 원래 이름을 소문자로 ('ai')
type CodeNames = { className: string; packageName: string; section: string }

const JAVA_SOURCE_ROOT = 'src/main/java/'

export function toSpringDisguiseCode(filePath: string): string {
  const baseName = toBaseName(filePath)
  const names = {
    className: toPascalCase(baseName),
    packageName: filePath
      .slice(JAVA_SOURCE_ROOT.length, filePath.lastIndexOf('/'))
      .replaceAll('/', '.'),
    section: baseName.toLowerCase(),
  }
  return SPRING_CODE_BY_ROLE[toDisguiseRole(filePath)](names)
}

const SPRING_CODE_BY_ROLE: Record<DisguiseRole, (names: CodeNames) => string> =
  {
    // AI 어시스턴트: 외부 모델 API를 부르는 클라이언트
    assistant: ({ className, packageName }) => `package ${packageName};

import java.time.Duration;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import com.dashboard.assistant.CompletionRequest;
import com.dashboard.assistant.CompletionResponse;
import com.dashboard.assistant.Message;

@Component
public class ${className} {

    private static final Duration TIMEOUT = Duration.ofSeconds(30);

    private final RestClient restClient;
    private final String model;

    public ${className}(RestClient.Builder builder,
                        @Value("\${assistant.base-url}") String baseUrl,
                        @Value("\${assistant.model}") String model) {
        this.restClient = builder.baseUrl(baseUrl).build();
        this.model = model;
    }

    public String complete(List<Message> messages) {
        CompletionResponse response = restClient.post()
                .uri("/v1/completions")
                .contentType(MediaType.APPLICATION_JSON)
                .body(new CompletionRequest(model, messages, TIMEOUT.toSeconds()))
                .retrieve()
                .body(CompletionResponse.class);
        return response.firstText();
    }
}
`,

    // 파트너 목록 표: 페이지·정렬을 받아 목록을 돌려주는 컨트롤러
    partnerTable: ({
      className,
      packageName,
      section,
    }) => `package ${packageName};

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.dashboard.partner.PartnerResponse;
import com.dashboard.partner.PartnerService;

@RestController
@RequestMapping("/api/${section}/partners")
public class ${className} {

    private final PartnerService partnerService;

    public ${className}(PartnerService partnerService) {
        this.partnerService = partnerService;
    }

    @GetMapping
    public Page<PartnerResponse> getPartners(
            @RequestParam(required = false) String region,
            @PageableDefault(size = 20, sort = "name", direction = Sort.Direction.ASC) Pageable pageable) {
        return partnerService.getPartners(region, pageable)
                .map(PartnerResponse::from);
    }
}
`,

    // API 키 발급: 이름을 검사하고 키를 만들어 저장하는 서비스
    apiKeyForm: ({ className, packageName }) => `package ${packageName};

import java.security.SecureRandom;
import java.util.HexFormat;
import java.util.regex.Pattern;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.dashboard.apikey.ApiKey;
import com.dashboard.apikey.ApiKeyCreateRequest;
import com.dashboard.apikey.ApiKeyRepository;
import com.dashboard.global.error.BusinessException;
import com.dashboard.global.error.ErrorCode;

@Service
@Transactional(readOnly = true)
public class ${className} {

    private static final Pattern KEY_NAME_PATTERN = Pattern.compile("^[a-z0-9-]{3,32}$");
    private static final int SECRET_BYTES = 32;

    private final ApiKeyRepository apiKeyRepository;
    private final PasswordEncoder passwordEncoder;
    private final SecureRandom secureRandom = new SecureRandom();

    public ${className}(ApiKeyRepository apiKeyRepository, PasswordEncoder passwordEncoder) {
        this.apiKeyRepository = apiKeyRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public String createApiKey(Long memberId, ApiKeyCreateRequest request) {
        validateKeyName(memberId, request.name());
        String secret = generateSecret();
        apiKeyRepository.save(ApiKey.create(memberId, request.name(), request.scopes(),
                passwordEncoder.encode(secret)));
        return secret;
    }

    private void validateKeyName(Long memberId, String name) {
        if (!KEY_NAME_PATTERN.matcher(name).matches()) {
            throw new BusinessException(ErrorCode.INVALID_API_KEY_NAME);
        }
        if (apiKeyRepository.existsByMemberIdAndName(memberId, name)) {
            throw new BusinessException(ErrorCode.DUPLICATE_API_KEY_NAME);
        }
    }

    private String generateSecret() {
        byte[] bytes = new byte[SECRET_BYTES];
        secureRandom.nextBytes(bytes);
        return "sk_" + HexFormat.of().formatHex(bytes);
    }
}
`,

    // 보안 설정: 어떤 주소에 누가 들어올 수 있는지 정하는 Spring Security 설정
    securitySettings: ({ className, packageName }) => `package ${packageName};

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import com.dashboard.auth.JwtAuthenticationFilter;

@Configuration
public class ${className} {

    private static final String[] PUBLIC_PATHS = {
            "/api/auth/**", "/actuator/health", "/swagger-ui/**", "/v3/api-docs/**"
    };

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    public ${className}(JwtAuthenticationFilter jwtAuthenticationFilter) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        return http
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(PUBLIC_PATHS).permitAll()
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .anyRequest().authenticated())
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class)
                .build();
    }
}
`,

    // 가입 첫 안내: 단계를 하나씩 넘기는 서비스
    onboarding: ({ className, packageName }) => `package ${packageName};

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.dashboard.onboarding.Onboarding;
import com.dashboard.onboarding.OnboardingRepository;
import com.dashboard.onboarding.OnboardingStep;
import com.dashboard.global.error.BusinessException;
import com.dashboard.global.error.ErrorCode;

@Service
@Transactional(readOnly = true)
public class ${className} {

    private final OnboardingRepository onboardingRepository;

    public ${className}(OnboardingRepository onboardingRepository) {
        this.onboardingRepository = onboardingRepository;
    }

    public OnboardingStep getCurrentStep(Long memberId) {
        return getOnboarding(memberId).getStep();
    }

    @Transactional
    public OnboardingStep moveToNextStep(Long memberId) {
        Onboarding onboarding = getOnboarding(memberId);
        if (onboarding.isCompleted()) {
            throw new BusinessException(ErrorCode.ONBOARDING_ALREADY_COMPLETED);
        }
        onboarding.advance();
        return onboarding.getStep();
    }

    private Onboarding getOnboarding(Long memberId) {
        return onboardingRepository.findByMemberId(memberId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ONBOARDING_NOT_FOUND));
    }
}
`,

    // 알림 설정: 정해진 시간에 알림 요약을 보내는 스케줄러
    notificationSettings: ({
      className,
      packageName,
    }) => `package ${packageName};

import java.time.LocalDate;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.dashboard.notification.DigestSender;
import com.dashboard.notification.NotificationPreference;
import com.dashboard.notification.NotificationPreferenceRepository;

@Component
public class ${className} {

    private static final Logger log = LoggerFactory.getLogger(${className}.class);

    private final NotificationPreferenceRepository preferenceRepository;
    private final DigestSender digestSender;

    public ${className}(NotificationPreferenceRepository preferenceRepository, DigestSender digestSender) {
        this.preferenceRepository = preferenceRepository;
        this.digestSender = digestSender;
    }

    @Scheduled(cron = "0 0 9 * * MON", zone = "Asia/Seoul")
    public void sendWeeklyDigest() {
        List<NotificationPreference> subscribers = preferenceRepository.findAllByEmailDigestTrue();
        LocalDate since = LocalDate.now().minusWeeks(1);
        for (NotificationPreference subscriber : subscribers) {
            digestSender.send(subscriber.getMemberId(), since);
        }
        log.info("weekly digest sent to {} members", subscribers.size());
    }
}
`,

    // 피드 목록: 커서(마지막으로 본 id) 다음 글을 정해진 개수만큼 조회하는 서비스
    feedList: ({ className, packageName, section }) => `package ${packageName};

import java.util.List;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.dashboard.feed.FeedItem;
import com.dashboard.feed.FeedItemRepository;
import com.dashboard.feed.FeedPageResponse;

@Service
@Transactional(readOnly = true)
public class ${className} {

    private static final String SOURCE = "${section}";
    private static final int PAGE_SIZE = 20;

    private final FeedItemRepository feedItemRepository;

    public ${className}(FeedItemRepository feedItemRepository) {
        this.feedItemRepository = feedItemRepository;
    }

    public FeedPageResponse getFeedPage(Long cursorId) {
        List<FeedItem> items = feedItemRepository.findNextPage(SOURCE, cursorId,
                PageRequest.ofSize(PAGE_SIZE + 1));
        boolean hasNext = items.size() > PAGE_SIZE;
        List<FeedItem> pageItems = hasNext ? items.subList(0, PAGE_SIZE) : items;
        Long nextCursor = hasNext ? pageItems.get(pageItems.size() - 1).getId() : null;
        return FeedPageResponse.of(pageItems, nextCursor);
    }
}
`,

    // 검색 필터: 검색 조건을 담고 빈 값은 걸러 주는 객체
    searchFilter: ({ className, packageName }) => `package ${packageName};

import java.time.LocalDate;
import java.util.List;

public record ${className}(
        String query,
        List<String> tags,
        LocalDate from,
        LocalDate to,
        SortType sort
) {

    public enum SortType {
        RECENT, RELEVANCE
    }

    public ${className} {
        query = query == null ? "" : query.strip();
        tags = tags == null ? List.of() : List.copyOf(tags);
        sort = sort == null ? SortType.RECENT : sort;
        if (from != null && to != null && from.isAfter(to)) {
            throw new IllegalArgumentException("from must be before to: " + from + " > " + to);
        }
    }

    public boolean hasQuery() {
        return !query.isEmpty();
    }

    public boolean hasTags() {
        return !tags.isEmpty();
    }
}
`,

    // 지표 대시보드: 섹션의 지표를 모아 합계와 함께 돌려주는 서비스
    metricsDashboard: ({
      className,
      packageName,
      section,
    }) => `package ${packageName};

import java.util.Comparator;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.dashboard.metric.Metric;
import com.dashboard.metric.MetricRepository;
import com.dashboard.metric.MetricSummary;

@Service
@Transactional(readOnly = true)
public class ${className} {

    private static final String SECTION = "${section}";

    private final MetricRepository metricRepository;

    public ${className}(MetricRepository metricRepository) {
        this.metricRepository = metricRepository;
    }

    public MetricSummary summarize() {
        List<Metric> metrics = metricRepository.findAllBySection(SECTION);
        long total = metrics.stream().mapToLong(Metric::getValue).sum();
        List<Metric> sortedMetrics = metrics.stream()
                .sorted(Comparator.comparingLong(Metric::getValue).reversed())
                .toList();
        return new MetricSummary(SECTION, total, sortedMetrics);
    }
}
`,
  }
