package com.love.portfolio.profile;

import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.select.Elements;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/codelearn")
@CrossOrigin(origins = "*")
public class CodeLearnController {

    @GetMapping("/stats/{username}")
    public ResponseEntity<Map<String, Object>> getStats(@PathVariable String username) {
        Map<String, Object> response = new HashMap<>();
        try {
            String url = "https://codelearn.io/profile/" + username;
            // Use Jsoup to connect to the profile
            Document doc = Jsoup.connect(url)
                    .userAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")
                    .timeout(10000)
                    .get();

            response.put("status", "success");
            response.put("username", username);
            response.put("profileUrl", url);
            
            // --- Start of the actual web scraping ---
            // Inspect the HTML structure of the CodeLearn profile page to find the exact selectors.
            // E.g. look for div, span or a tags whose class or id holds skill and score information.
            Map<String, Integer> skills = new HashMap<>();
            
            // Example: assume a structure like <div class="skill-item"><span class="skill-name">Java</span><span class="skill-score">85</span></div>
            Elements skillElements = doc.select(".skill-item"); // Replace with the actual CSS selector
            for (org.jsoup.nodes.Element skillElement : skillElements) {
                String skillName = skillElement.select(".skill-name").text(); // Replace with the actual CSS selector
                String skillScoreStr = skillElement.select(".skill-score").text(); // Replace with the actual CSS selector
                try {
                    int skillScore = Integer.parseInt(skillScoreStr);
                    skills.put(skillName, skillScore);
                } catch (NumberFormatException ignored) { /* Skip if not a number */ }
            }
            // --- End of the actual web scraping ---
            
            response.put("skills", skills);
            response.put("message", "Scraping API is ready! The actual CSS selectors from CodeLearn's HTML still need to be filled in.");

            return ResponseEntity.ok(response);
        } catch (IOException e) {
            response.put("status", "error");
            response.put("message", "Error while scraping CodeLearn data: " + e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }
}
