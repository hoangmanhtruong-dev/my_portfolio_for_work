package com.love.portfolio.ai;

import com.love.portfolio.common.integration.GeminiClient;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
public class AIService {
    private static final Logger log = LoggerFactory.getLogger(AIService.class);
    private final GeminiClient geminiClient;

    public AIService(GeminiClient geminiClient) {
        this.geminiClient = geminiClient;
    }

    public String getAIResponse(String userPrompt) {
        String prompt = "You are the AI assistant of Hoàng Mạnh Trường (Mtruong_dev), knowledgeable about chemistry, Java, "
                + "Spring Boot, AI and deep learning. Answer in a friendly, professional tone. "
                + "Always reply in the same language the user writes in. "
                + "Trường studies at VNU University of Engineering and Technology (VNU-UET) in Hanoi.\n\nUser: " + userPrompt;
        try {
            return geminiClient.generateText(prompt);
        } catch (Exception error) {
            log.warn("Gemini AI request failed", error);
            return "Sorry, I'm having a technical hiccup right now. Please try again in a few seconds!";
        }
    }
}
