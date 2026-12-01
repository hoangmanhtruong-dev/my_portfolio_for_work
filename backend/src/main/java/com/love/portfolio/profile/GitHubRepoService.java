package com.love.portfolio.profile;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Supplier;

/**
 * Live repository stats (stars, last push) for the portfolio pages.
 * Results are cached so the page never hits GitHub's 60 requests/hour anonymous limit.
 */
@Service
public class GitHubRepoService {
    static final Duration TTL = Duration.ofHours(1);
    static final Duration RETRY_AFTER_FAILURE = Duration.ofMinutes(5);
    private static final Logger log = LoggerFactory.getLogger(GitHubRepoService.class);

    public record RepoSummary(String name, int stars, String language, String pushedAt, String htmlUrl) {}

    private final Supplier<List<RepoSummary>> fetcher;
    private final Clock clock;
    private volatile List<RepoSummary> cached = List.of();
    private volatile Instant nextRefresh = Instant.EPOCH;

    @Autowired
    public GitHubRepoService(RestClient.Builder builder,
                             @Value("${github.owner:hoangmanhtruong-dev}") String owner) {
        this(() -> fetchFromGitHub(builder.baseUrl("https://api.github.com").build(), owner), Clock.systemUTC());
    }

    GitHubRepoService(Supplier<List<RepoSummary>> fetcher, Clock clock) {
        this.fetcher = fetcher;
        this.clock = clock;
    }

    public List<RepoSummary> repos() {
        if (clock.instant().isBefore(nextRefresh)) return cached;
        synchronized (this) {
            Instant now = clock.instant();
            if (now.isBefore(nextRefresh)) return cached;
            try {
                cached = List.copyOf(fetcher.get());
                nextRefresh = now.plus(TTL);
            } catch (RuntimeException error) {
                // Keep serving the last good data and try again soon
                log.warn("Unable to refresh GitHub repositories: {}", error.getMessage());
                nextRefresh = now.plus(RETRY_AFTER_FAILURE);
            }
            return cached;
        }
    }

    private static List<RepoSummary> fetchFromGitHub(RestClient client, String owner) {
        List<Map<String, Object>> body = client.get()
                .uri("/users/{owner}/repos?per_page=100&type=owner", owner)
                .header("Accept", "application/vnd.github+json")
                .header("User-Agent", "portfolio-site")
                .retrieve()
                .body(new ParameterizedTypeReference<>() {});
        return Objects.requireNonNull(body, "Empty GitHub response").stream()
                .filter(repo -> !Boolean.TRUE.equals(repo.get("fork")))
                .map(repo -> new RepoSummary(
                        String.valueOf(repo.get("name")),
                        repo.get("stargazers_count") instanceof Number n ? n.intValue() : 0,
                        (String) repo.get("language"),
                        (String) repo.get("pushed_at"),
                        (String) repo.get("html_url")))
                .toList();
    }
}
