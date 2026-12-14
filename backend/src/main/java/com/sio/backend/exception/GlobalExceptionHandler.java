package com.sio.backend.exception;

import com.sio.backend.generics.ApiResponse;
import jakarta.persistence.EntityNotFoundException;
import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.transaction.TransactionSystemException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.util.NoSuchElementException;

/**
 * Gestore globale delle eccezioni per l'applicazione SIO.
 * Intercetta le eccezioni sollevate dai controller, registra l'evento nei log
 * e incapsula la risposta HTTP standardizzata tramite {@link ApiResponse}.
 */
@RestControllerAdvice
@Slf4j
public class GlobalExceptionHandler {

    /**
     * Gestisce qualsiasi eccezione non prevista (Fallback generale).
     * Restituisce HTTP 500 Internal Server Error.
     */
    @ExceptionHandler(Exception.class)
    @ResponseStatus(HttpStatus.INTERNAL_SERVER_ERROR)
    public ApiResponse<Void> handleAll(Exception ex, HttpServletRequest request) {
        log.error(
                "[THX403] Errore imprevisto su {} {}: {}",
                request.getMethod(),
                request.getRequestURI(),
                ex.getMessage(),
                ex
        );

        return ApiResponse.error(
                "Errore inaspettato dal server",
                HttpStatus.INTERNAL_SERVER_ERROR.value(),
                "THX403"
        );
    }

    /**
     * Gestisce argomenti non validi o violazioni di regole di dominio.
     * Restituisce HTTP 400 Bad Request.
     */
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiResponse<Void>> handleBadRequest(
            IllegalArgumentException ex,
            HttpServletRequest request
    ) {
        log.warn(
                "[400 Bad Request] {} {} - {}",
                request.getMethod(),
                request.getRequestURI(),
                ex.getMessage()
        );

        ApiResponse<Void> body = ApiResponse.fail(
                ex.getMessage(),
                HttpStatus.BAD_REQUEST.value()
        );

        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(body);
    }

    /**
     * Gestisce il fallimento nel recupero di un'entità JPA dal database.
     * Restituisce HTTP 404 Not Found.
     */
    @ExceptionHandler(EntityNotFoundException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public ApiResponse<Void> handleNotFound(
            EntityNotFoundException ex,
            HttpServletRequest request
    ) {
        log.warn(
                "[404 Not Found] {} {} - {}",
                request.getMethod(),
                request.getRequestURI(),
                ex.getMessage()
        );

        return ApiResponse.fail(
                ex.getMessage(),
                HttpStatus.NOT_FOUND.value()
        );
    }

    /**
     * Gestisce il tentativo di accesso a elementi inesistenti.
     * Restituisce HTTP 404 Not Found.
     */
    @ExceptionHandler(NoSuchElementException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public ApiResponse<Void> handleNoSuchElement(
            NoSuchElementException ex,
            HttpServletRequest request
    ) {
        log.warn(
                "[404 NoSuchElement] {} {} - {}",
                request.getMethod(),
                request.getRequestURI(),
                ex.getMessage()
        );

        return ApiResponse.fail(
                ex.getMessage(),
                HttpStatus.NOT_FOUND.value()
        );
    }

    /**
     * Gestisce gli errori di validazione dei DTO (@NotNull, @Size, @Pattern).
     * Restituisce HTTP 400 Bad Request aggregando i messaggi d'errore dei singoli campi.
     */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ApiResponse<Void> handleMethNotValid(
            MethodArgumentNotValidException ex,
            HttpServletRequest request
    ) {
        String validationDetails = ex.getBindingResult().getFieldErrors().stream()
                .map(fe -> fe.getField() + ": " + fe.getDefaultMessage())
                .reduce((s1, s2) -> s1 + "; " + s2)
                .orElse("Validation error");

        log.warn(
                "[400 Validation] {} {} - {}",
                request.getMethod(),
                request.getRequestURI(),
                validationDetails
        );

        return ApiResponse.fail(
                ex.getMessage(),
                HttpStatus.BAD_REQUEST.value(),
                validationDetails
        );
    }

    /**
     * Gestisce corpi di richieste HTTP illeggibili o JSON non parsabili.
     * Restituisce HTTP 400 Bad Request.
     */
    @ExceptionHandler(HttpMessageNotReadableException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ApiResponse<Void> handleMessageNotReadable(
            HttpMessageNotReadableException ex,
            HttpServletRequest request
    ) {
        log.warn(
                "[400 Malformed JSON] {} {} - {}",
                request.getMethod(),
                request.getRequestURI(),
                ex.getMostSpecificCause().getMessage()
        );

        return ApiResponse.fail(
                ex.getMessage(),
                HttpStatus.BAD_REQUEST.value()
        );
    }

    /**
     * Gestisce errori generati a livello di transazione sul database.
     * Restituisce HTTP 400 Bad Request.
     */
    @ExceptionHandler(TransactionSystemException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ApiResponse<Void> handleTransaction(
            TransactionSystemException ex,
            HttpServletRequest request
    ) {
        log.error(
                "[400 Transaction Error] {} {} - {}",
                request.getMethod(),
                request.getRequestURI(),
                ex.getMostSpecificCause().getMessage(),
                ex
        );

        return ApiResponse.fail(
                ex.getMessage(),
                HttpStatus.BAD_REQUEST.value()
        );
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ApiResponse<Void> handleMethodArgumentTypeMismatch(
            MethodArgumentTypeMismatchException ex,
            HttpServletRequest request
    ) {
        log.warn(
                "[400 Type Mismatch] {} {} - Parametro '{}' non valido: {}",
                request.getMethod(),
                request.getRequestURI(),
                ex.getName(),
                ex.getMessage()
        );

        return ApiResponse.fail(
                ex.getMessage(),
                HttpStatus.BAD_REQUEST.value()
        );
    }

    @ExceptionHandler(UnsupportedOperationException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ApiResponse<Void> handleUnsupportedOperation(
            UnsupportedOperationException ex,
            HttpServletRequest request
    ) {
        log.warn(
                "[400 Unsupported Operation] {} {} - {}",
                request.getMethod(),
                request.getRequestURI(),
                ex.getMessage()
        );

        return ApiResponse.fail(
                ex.getMessage(),
                HttpStatus.BAD_REQUEST.value()
        );
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ApiResponse<Void>> handleAuthenticationException(
            AuthenticationException ex,
            HttpServletRequest request
    ) {
        log.warn(
                "[401 Unauthorized] Tentativo di accesso fallito su {} {} - Causa: {}",
                request.getMethod(),
                request.getRequestURI(),
                ex.getMessage()
        );

        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(
                        ApiResponse.fail(
                                "Credenziali non valide o sessione scaduta",
                                HttpStatus.UNAUTHORIZED.value(),
                                "AUTH_UNAUTHORIZED"
                        )
                );
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiResponse<Void>> handleAccessDeniedException(
            AccessDeniedException ex,
            HttpServletRequest request,
            Authentication authentication
    ) {
        String principal = (authentication != null) ? authentication.getName() : "anonymous";
        log.warn(
                "[403 Forbidden] Utente '{}' non autorizzato per {} {}",
                principal,
                request.getMethod(),
                request.getRequestURI()
        );

        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(
                        ApiResponse.fail(
                                "Permessi insufficienti per eseguire questa operazione",
                                HttpStatus.FORBIDDEN.value(),
                                "AUTH_FORBIDDEN"
                        )
                );
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ApiResponse<Void>> handleMethodNotSupported(
            HttpRequestMethodNotSupportedException ex,
            HttpServletRequest request
    ) {
        log.warn(
                "[405 Method Not Allowed] {} {} - Metodo non supportato",
                request.getMethod(),
                request.getRequestURI()
        );

        return ResponseEntity.status(HttpStatus.METHOD_NOT_ALLOWED)
                .body(ApiResponse.fail(
                        "Metodo HTTP non supportato per questo endpoint: " + ex.getMethod(),
                        HttpStatus.METHOD_NOT_ALLOWED.value(),
                        "METHOD_NOT_ALLOWED"
                ));
    }
}