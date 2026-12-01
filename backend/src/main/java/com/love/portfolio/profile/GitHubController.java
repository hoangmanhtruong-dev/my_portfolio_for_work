package com.love.portfolio.profile;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/github")
public class GitHubController {
    private final GitHubRepoService gitHubRepoService;

    public GitHubController(GitHubRepoService gitHubRepoService) {
        this.gitHubRepoService = gitHubRepoService;
    }

    @GetMapping("/repos")
    public List<GitHubRepoService.RepoSummary> repos() {
        return gitHubRepoService.repos();
    }
}
