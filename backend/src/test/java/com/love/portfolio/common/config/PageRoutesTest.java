package com.love.portfolio.common.config;

import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class PageRoutesTest {
    private final MockMvc mvc = MockMvcBuilders.standaloneSetup(new PageRoutes()).build();

    @Test
    void cleanUrlsForwardToStaticPages() throws Exception {
        mvc.perform(get("/about")).andExpect(forwardedUrl("/pages/portfolio/about.html"));
        mvc.perform(get("/projects/lumina")).andExpect(forwardedUrl("/pages/portfolio/project.html"));
        mvc.perform(get("/apps/quick-audio/privacy")).andExpect(forwardedUrl("/pages/studio/privacy.html"));
        mvc.perform(get("/notes/my-first-note")).andExpect(forwardedUrl("/pages/notes/post.html"));
    }

    @Test
    void rejectsIdsOutsideTheAllowedPattern() throws Exception {
        mvc.perform(get("/projects/Bad_Id")).andExpect(status().isNotFound());
        mvc.perform(get("/apps/../privacy")).andExpect(status().isNotFound());
    }
}
