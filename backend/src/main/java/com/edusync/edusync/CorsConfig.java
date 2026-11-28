package com.edusync.edusync;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Lets the frontend (running on another port, e.g. React on 3000 / Vite on 5173 or 5174)
 * call this backend from the browser. Without it the browser blocks the requests with a
 * "CORS" error, which fetch() reports as "Failed to fetch".
 *
 * Any port on localhost / 127.0.0.1 is allowed, so a changed Vite port needs no code change.
 */
@Configuration
public class CorsConfig implements WebMvcConfigurer {

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOriginPatterns(
                        "http://localhost:*",
                        "http://127.0.0.1:*")
                .allowedMethods("GET", "POST", "OPTIONS")
                .allowedHeaders("*");
    }
}