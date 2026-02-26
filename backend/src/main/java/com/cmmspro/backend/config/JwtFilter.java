package com.cmmspro.backend.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.ArrayList;

@Component
public class JwtFilter extends OncePerRequestFilter {

    @Autowired
    private JwtUtil jwtUtil;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {

        System.out.println("\n--- NEW REQUEST: " + request.getRequestURI() + " ---");

        String username = null;
        String jwt = null;

        // --- THE BULLETPROOF TOKEN EXTRACTOR ---

        String authHeader = request.getHeader("Authorization");

        // 1. Try to get the token from the Header (Fallback for React file uploads)
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String extractedToken = authHeader.substring(7).trim();

            // Ignore if React accidentally sent "Bearer null" or "Bearer undefined"
            if (!extractedToken.isEmpty() && !extractedToken.equals("null") && !extractedToken.equals("undefined")) {
                jwt = extractedToken;
                System.out.println("Valid Token Found in Authorization Header!");
            }
        }

        // 2. If header was invalid or missing, fallback to the HttpOnly Cookie
        if (jwt == null && request.getCookies() != null) {
            for (Cookie cookie : request.getCookies()) {
                if ("jwt".equals(cookie.getName())) {
                    jwt = cookie.getValue();
                    System.out.println("Token Found in Cookie!");
                    break;
                }
            }
        }

        if (jwt == null) {
            System.out.println("No valid cookies or headers found in request.");
        }

        // ... (Keep the rest of your jwt != null validation logic below this)

        // ... (Keep the rest of your jwt != null validation logic below this)

        if (jwt != null) {
            try {
                username = jwtUtil.extractUsername(jwt);
            } catch (Exception e) {
                System.out.println("JWT ERROR: " + e.getMessage());
            }
        }

        if (username != null && SecurityContextHolder.getContext().getAuthentication() == null) {
            if (jwtUtil.validateToken(jwt, username)) {
                System.out.println("SUCCESS: Token Validated for -> " + username);
                UsernamePasswordAuthenticationToken authToken = new UsernamePasswordAuthenticationToken(
                        username, null, new ArrayList<>());
                authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                SecurityContextHolder.getContext().setAuthentication(authToken);
            }
        }

        chain.doFilter(request, response);
    }
}