package com.love.portfolio.profile;

import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Supplier;

import static org.junit.jupiter.api.Assertions.assertEquals;

class GitHubRepoServiceTest {
    private static final GitHubRepoService.RepoSummary REPO =
            new GitHubRepoService.RepoSummary("fileflow-studio", 2, "C#", "2026-11-30T00:00:00Z", "https://github.com/x/fileflow-studio");

    private static class MutableClock extends Clock {
        Instant now = Instant.parse("2026-12-01T00:00:00Z");
        @Override public ZoneOffset getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(java.time.ZoneId zone) { return this; }
        @Override public Instant instant() { return now; }
    }

    @Test
    void cachesResultsUntilTtlExpires() {
        AtomicInteger calls = new AtomicInteger();
        MutableClock clock = new MutableClock();
        GitHubRepoService service = new GitHubRepoService(() -> { calls.incrementAndGet(); return List.of(REPO); }, clock);

        assertEquals(List.of(REPO), service.repos());
        clock.now = clock.now.plus(GitHubRepoService.TTL).minusSeconds(1);
        service.repos();
        assertEquals(1, calls.get());

        clock.now = clock.now.plusSeconds(2);
        service.repos();
        assertEquals(2, calls.get());
    }

    @Test
    void keepsLastGoodDataWhenGitHubFailsAndRetriesLater() {
        AtomicInteger calls = new AtomicInteger();
        MutableClock clock = new MutableClock();
        Supplier<List<GitHubRepoService.RepoSummary>> flaky = () -> {
            if (calls.incrementAndGet() > 1) throw new IllegalStateException("rate limited");
            return List.of(REPO);
        };
        GitHubRepoService service = new GitHubRepoService(flaky, clock);

        service.repos();
        clock.now = clock.now.plus(GitHubRepoService.TTL);
        assertEquals(List.of(REPO), service.repos());

        clock.now = clock.now.plus(GitHubRepoService.RETRY_AFTER_FAILURE).minusSeconds(1);
        service.repos();
        assertEquals(2, calls.get());
        clock.now = clock.now.plusSeconds(2);
        service.repos();
        assertEquals(3, calls.get());
    }

    @Test
    void returnsEmptyListWhenFirstFetchFails() {
        GitHubRepoService service = new GitHubRepoService(() -> { throw new IllegalStateException("offline"); }, new MutableClock());
        assertEquals(List.of(), service.repos());
    }
}
