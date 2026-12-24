package com.tradestream.shared;

import java.io.IOException;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.filter.OncePerRequestFilter;

public class InternalFilter extends OncePerRequestFilter {
    @Value("${INTERNAL_TOKEN:}")
    private String token;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain chain) throws IOException, ServletException {
        if (!"/actuator/health".equals(request.getRequestURI()) &&
                (token.isBlank() || !token.equals(request.getHeader("X-Internal-Token")))) {
            response.sendError(403);
            return;
        }
        chain.doFilter(request, response);
    }
}
