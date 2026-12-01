package com.love.portfolio.profile;

import org.springframework.web.bind.annotation.*;

/**
 * Read-only site settings, e.g. "hero_image_url" used by the home page.
 * Values are edited directly in the database; there is no public write endpoint.
 */
@RestController
@RequestMapping("/api/settings")
public class SystemSettingController {

    private final SystemSettingRepository systemSettingRepository;

    public SystemSettingController(SystemSettingRepository systemSettingRepository) {
        this.systemSettingRepository = systemSettingRepository;
    }

    @GetMapping("/{key}")
    public SystemSetting getSetting(@PathVariable String key) {
        return systemSettingRepository.findById(key)
                .orElseGet(() -> {
                    SystemSetting defaultSetting = new SystemSetting();
                    defaultSetting.setSettingKey(key);
                    defaultSetting.setSettingValue("");
                    return defaultSetting;
                });
    }
}
