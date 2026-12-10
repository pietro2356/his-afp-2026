package com.sio.backend.auth;

import com.sio.backend.generics.ApiResponse;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;

@Component
class SecurityExceptionHandlers implements AuthenticationEntryPoint, AccessDeniedHandler {

    private final ObjectMapper objectMapper;

    public SecurityExceptionHandlers(ObjectMapper objectMapper){
        this.objectMapper = objectMapper;
    }

    @Override
    public void commence(
            HttpServletRequest request,
            HttpServletResponse response,
            AuthenticationException authException) throws IOException, ServletException
    {
        writeErrorResponse(
                response,
                HttpStatus.UNAUTHORIZED,
                "AUTH_UNAUTHORIZED",
                "Autenticazione richiesta o sessione scaduta"
        );
    }

    @Override
    public void handle(HttpServletRequest request, HttpServletResponse response, AccessDeniedException accessDeniedException) throws IOException, ServletException {
        writeErrorResponse(
                response,
                HttpStatus.FORBIDDEN,
                "AUTH_FORBIDDEN",
                "Permessi insufficienti per eseguire la richiesta"
        );
    }

    private void writeErrorResponse(
            HttpServletResponse res,
            HttpStatus status,
            String errorCode,
            String message
    )throws IOException{
        res.setStatus(status.value());
        res.setContentType(MediaType.APPLICATION_JSON_VALUE);
        res.setCharacterEncoding("UTF-8");

        ApiResponse<Void> body = ApiResponse.fail(
                message,
                status.value(),
                errorCode
        );

        objectMapper.writeValue(res.getOutputStream(), body);
    }
}
