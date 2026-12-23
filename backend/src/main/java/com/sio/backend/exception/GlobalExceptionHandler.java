package com.sio.backend.exception;

import com.sio.backend.generics.ApiResponse;
import jakarta.persistence.EntityNotFoundException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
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
 * Intercetta le eccezioni sollevate dai controller e le incapsula
 * in risposte HTTP standardizzate tramite {@link ApiResponse}.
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
    public ApiResponse<Void> handleAll(Exception ex) {
        log.error("Codifica errore: THX403 - Errore imprevisto non gestito", ex);

        return ApiResponse.error(
                "Errore inaspettato dal server",
                HttpStatus.INTERNAL_SERVER_ERROR.value(),
                "THX403"
        );
    }

    /**
     * Gestisce argomenti non validi o richieste malformate.
     * Restituisce HTTP 400 Bad Request.
     */
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiResponse<Void>> handleBadRequest(IllegalArgumentException ex) {
        log.warn("Richiesta non valida: {}", ex.getMessage());

        ApiResponse<Void> body = ApiResponse.fail(
                ex.getMessage(),
                HttpStatus.BAD_REQUEST.value(),
                "BAD_REQUEST"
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
    public ApiResponse<Void> handleNotFound(EntityNotFoundException ex) {
        return ApiResponse.fail(
                ex.getMessage(),
                HttpStatus.NOT_FOUND.value(),
                "NOT_FOUND"
        );
    }

    /**
     * Gestisce il tentativo di accesso a elementi inesistenti.
     * Restituisce HTTP 404 Not Found.
     */
    @ExceptionHandler(NoSuchElementException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public ApiResponse<Void> handleNoSuchElement(NoSuchElementException ex) {
        return ApiResponse.fail(
                ex.getMessage(),
                HttpStatus.NOT_FOUND.value(),
                "NOT_FOUND"
        );
    }

    /**
     * Gestisce gli errori di validazione dei DTO (es. annotazioni @NotNull, @Size).
     * Restituisce HTTP 400 Bad Request con i messaggi aggregati per campo
     * e codice errore VALIDATION_ERROR.
     */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ApiResponse<Void> handleMethodNotValid(MethodArgumentNotValidException ex) {
        String details = ex.getBindingResult().getFieldErrors().stream()
                .map(fe -> fe.getField() + ": " + fe.getDefaultMessage())
                .reduce((s1, s2) -> s1 + "; " + s2)
                .orElse("Dati non validi");

        log.warn("Errore di validazione: {}", details);

        return ApiResponse.fail(
                details,
                HttpStatus.BAD_REQUEST.value(),
                "VALIDATION_ERROR"
        );
    }

    /**
     * Gestisce corpi di richieste HTTP illeggibili o JSON non parsabili.
     * Restituisce HTTP 400 Bad Request senza esporre dettagli interni.
     */
    @ExceptionHandler(HttpMessageNotReadableException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ApiResponse<Void> handleMessageNotReadable(HttpMessageNotReadableException ex) {
        log.warn("Corpo della richiesta illeggibile o JSON malformato: {}", ex.getMessage());

        return ApiResponse.fail(
                "Formato della richiesta non valido",
                HttpStatus.BAD_REQUEST.value(),
                "MALFORMED_JSON"
        );
    }

    /**
     * Gestisce errori generati a livello di transazione sul database.
     * Restituisce HTTP 400 Bad Request senza esporre eccezioni JPA interne.
     */
    @ExceptionHandler(TransactionSystemException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ApiResponse<Void> handleTransaction(TransactionSystemException ex) {
        log.error("Errore durante la transazione sul database", ex);

        return ApiResponse.fail(
                "Errore durante il salvataggio dei dati",
                HttpStatus.BAD_REQUEST.value(),
                "TRANSACTION_ERROR"
        );
    }

    /**
     * Gestisce parametri di URL/query con tipo non corrispondente.
     * Restituisce HTTP 400 Bad Request con messaggio leggibile.
     */
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ApiResponse<Void> handleMethodArgumentTypeMismatch(MethodArgumentTypeMismatchException ex) {
        log.warn("Parametro non valido '{}': {}", ex.getName(), ex.getMessage());

        return ApiResponse.fail(
                "Valore non valido per il parametro: " + ex.getName(),
                HttpStatus.BAD_REQUEST.value(),
                "INVALID_PARAMETER"
        );
    }

    @ExceptionHandler(UnsupportedOperationException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ApiResponse<Void> handleUnsupportedOperation(UnsupportedOperationException ex) {
        log.warn("Operazione non supportata: {}", ex.getMessage());

        return ApiResponse.fail(
                ex.getMessage(),
                HttpStatus.BAD_REQUEST.value(),
                "UNSUPPORTED_OPERATION"
        );
    }

    @ExceptionHandler(AuthenticationException.class)
    @ResponseStatus(HttpStatus.UNAUTHORIZED)
    public ApiResponse<Void> handleAuthenticationException(AuthenticationException ex) {
        log.warn("Accesso non autenticato: {}", ex.getMessage());

        return ApiResponse.fail(
                "Credenziali non valide o sessione scaduta",
                HttpStatus.UNAUTHORIZED.value(),
                "AUTH_UNAUTHORIZED"
        );
    }

    @ExceptionHandler(AccessDeniedException.class)
    @ResponseStatus(HttpStatus.FORBIDDEN)
    public ApiResponse<Void> handleAccessDeniedException(AccessDeniedException ex) {
        log.warn("Accesso negato: {}", ex.getMessage());

        return ApiResponse.fail(
                "Permessi insufficienti per eseguire la richiesta",
                HttpStatus.FORBIDDEN.value(),
                "AUTH_FORBIDDEN"
        );
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    @ResponseStatus(HttpStatus.METHOD_NOT_ALLOWED)
    public ApiResponse<Void> handleMethodNotSupported(HttpRequestMethodNotSupportedException ex) {
        log.warn("Metodo HTTP non supportato: {}", ex.getMethod());

        return ApiResponse.fail(
                "Metodo HTTP non supportato per questo endpoint: " + ex.getMethod(),
                HttpStatus.METHOD_NOT_ALLOWED.value(),
                "METHOD_NOT_ALLOWED"
        );
    }
}