package com.love.portfolio.common.config;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/**
 * Clean, shareable URLs for the static pages. Each route forwards to a static HTML file;
 * the page reads its id/slug from location.pathname. Ids are restricted to [a-z0-9-].
 */
@Controller
public class PageRoutes {

    private static final String ID = "{id:[a-z0-9-]+}";

    @GetMapping("/about")
    public String about() { return "forward:/pages/portfolio/about.html"; }

    @GetMapping("/projects")
    public String projects() { return "forward:/pages/portfolio/projects.html"; }

    @GetMapping("/projects/" + ID)
    public String project(@PathVariable String id) { return "forward:/pages/portfolio/project.html"; }

    @GetMapping("/cv")
    public String cv() { return "forward:/pages/portfolio/cv.html"; }

    @GetMapping("/studio")
    public String studio() { return "forward:/pages/studio/studio.html"; }

    @GetMapping("/apps/" + ID + "/privacy")
    public String privacy(@PathVariable String id) { return "forward:/pages/studio/privacy.html"; }

    @GetMapping("/apps/" + ID + "/support")
    public String support(@PathVariable String id) { return "forward:/pages/studio/support.html"; }

    @GetMapping("/notes")
    public String notes() { return "forward:/pages/notes/index.html"; }

    @GetMapping("/notes/" + ID)
    public String note(@PathVariable String id) { return "forward:/pages/notes/post.html"; }
}
