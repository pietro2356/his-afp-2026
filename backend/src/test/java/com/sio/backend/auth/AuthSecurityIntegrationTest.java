package com.sio.backend.auth;

import jakarta.persistence.EntityManager;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class AuthSecurityIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JwtEncoder jwtEncoder;

    @Autowired
    private SecurityProperties securityProperties;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private EntityManager entityManager;

    @Test
    @DisplayName("1. Login valido restituisce Access Token nel body e Refresh Token in Cookie HttpOnly")
    void loginSuccess_setsHttpOnlyCookieAndReturnsJwt() throws Exception {
        String cookieName = securityProperties.cookie().name();

        MvcResult result = performLogin("infermiere", "1234")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SUCCESS"))
                .andExpect(jsonPath("$.data.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.data.username").value("infermiere"))
                .andExpect(jsonPath("$.data.role").value("INF"))
                .andReturn();

        Cookie refreshCookie = result.getResponse().getCookie(cookieName);
        assertThat(refreshCookie).isNotNull();
        assertThat(refreshCookie.getValue()).isNotBlank();
        assertThat(refreshCookie.isHttpOnly()).isTrue();
        assertThat(refreshCookie.getPath()).isEqualTo("/auth");

        String setCookieHeader = result.getResponse().getHeader(HttpHeaders.SET_COOKIE);
        assertThat(setCookieHeader).contains("HttpOnly", "SameSite=Strict", "Path=/auth");
    }

    @Test
    @DisplayName("2. Login con credenziali errate restituisce 401 nel formato ApiResponse")
    void loginFailure_returns401ApiResponse() throws Exception {
        performLogin("infermiere", "password-errata")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value("FAIL"))
                .andExpect(jsonPath("$.statusCode").value(401))
                .andExpect(jsonPath("$.errorCode").value("AUTH_UNAUTHORIZED"));
    }

    @Test
    @DisplayName("3. Richiesta senza token o con Access Token scaduto restituisce 401")
    void protectedEndpoint_withoutOrExpiredToken_returns401() throws Exception {
        // Caso A: nessun header Authorization
        mockMvc.perform(get("/admissions"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.errorCode").value("AUTH_UNAUTHORIZED"));

        // Caso B: JWT firmato correttamente ma già scaduto oltre il clock skew di 60s
        Instant now = Instant.now();
        JwtClaimsSet expiredClaims = JwtClaimsSet.builder()
                .issuer("sio-backend")
                .subject("infermiere")
                .claim("role", "INF")
                .issuedAt(now.minusSeconds(300))
                .expiresAt(now.minusSeconds(180))
                .build();

        String expiredJwt = jwtEncoder.encode(
                JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), expiredClaims)
        ).getTokenValue();

        mockMvc.perform(get("/admissions")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expiredJwt))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.errorCode").value("AUTH_UNAUTHORIZED"));
    }

    @Test
    @DisplayName("4. RBAC: INF può mettere in visita (VIS) ma riceve 403 se tenta una dimissione (DIM)")
    void rbac_nurseCanVisitButCannotDischarge_doctorCanDischarge() throws Exception {
        Integer activeAdmissionId = jdbcTemplate.queryForObject(
                "SELECT id FROM sio.admissions WHERE stato = 'ATT' LIMIT 1",
                Integer.class
        );
        assertThat(activeAdmissionId).isNotNull();

        String infToken = extractAccessToken(performLogin("infermiere", "1234").andReturn());
        String docToken = extractAccessToken(performLogin("medico", "1234").andReturn());

        // INF -> VIS: consentito (200)
        mockMvc.perform(put("/admissions/{id}/stato", activeAdmissionId)
                        .param("stato", "VIS")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + infToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.stato").value("VIS"));

        // INF -> DIM: vietato (403 Forbidden)
        mockMvc.perform(put("/admissions/{id}/stato", activeAdmissionId)
                        .param("stato", "DIM")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + infToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value("FAIL"))
                .andExpect(jsonPath("$.statusCode").value(403))
                .andExpect(jsonPath("$.errorCode").value("AUTH_FORBIDDEN"));

        // DOC -> DIM: consentito (200)
        mockMvc.perform(put("/admissions/{id}/stato", activeAdmissionId)
                        .param("stato", "DIM")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + docToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.stato").value("DIM"));
    }

    @Test
    @DisplayName("5. RBAC: /actuator/health vietato a INF (403) e accessibile ad AMM")
    void rbac_actuatorHealthRestrictedToAdmin() throws Exception {
        String infToken = extractAccessToken(performLogin("infermiere", "1234").andReturn());
        String ammToken = extractAccessToken(performLogin("amministrativo", "1234").andReturn());

        mockMvc.perform(get("/actuator/health")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + infToken))
                .andExpect(status().isForbidden());

        int ammStatus = mockMvc.perform(get("/actuator/health")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ammToken))
                .andReturn()
                .getResponse()
                .getStatus();

        // 200 UP oppure 503 DOWN: in entrambi i casi Spring Security ha autorizzato la chiamata
        assertThat(ammStatus).isNotIn(401, 403);
    }

    @Test
    @DisplayName("6. Refresh Token Rotation e Reuse Detection revocano l'intera catena al riutilizzo")
    void refreshTokenRotation_andReuseDetection() throws Exception {
        String cookieName = securityProperties.cookie().name();

        MvcResult loginResult = performLogin("medico", "1234")
                .andExpect(status().isOk())
                .andReturn();

        Cookie firstCookie = loginResult.getResponse().getCookie(cookieName);
        assertThat(firstCookie).isNotNull();

        // Primo refresh legittimo -> ruota il cookie
        MvcResult refreshResult = mockMvc.perform(post("/auth/refresh")
                        .cookie(firstCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accessToken").isNotEmpty())
                .andReturn();

        Cookie secondCookie = refreshResult.getResponse().getCookie(cookieName);
        assertThat(secondCookie).isNotNull();
        assertThat(secondCookie.getValue()).isNotEqualTo(firstCookie.getValue());

        // Simulazione furto: replay del PRIMO cookie già consumato -> 401 + revoca della familyId
        mockMvc.perform(post("/auth/refresh")
                        .cookie(firstCookie))
                .andExpect(status().isUnauthorized());

        // Anche il SECONDO cookie (legittimo) ora deve risultare revocato
        mockMvc.perform(post("/auth/refresh")
                        .cookie(secondCookie))
                .andExpect(status().isUnauthorized());

        RefreshToken secondEntity = refreshTokenRepository.findByTokenWithUser(secondCookie.getValue())
                .orElseThrow();
        assertThat(secondEntity.isRevoked()).isTrue();
    }

    @Test
    @DisplayName("7. Utente disattivato (is_active = false) non può rinnovare il token")
    void disabledUser_cannotRefreshSession() throws Exception {
        String cookieName = securityProperties.cookie().name();

        MvcResult loginResult = performLogin("infermiere", "1234")
                .andExpect(status().isOk())
                .andReturn();

        Cookie cookie = loginResult.getResponse().getCookie(cookieName);
        assertThat(cookie).isNotNull();

        // L'amministratore disattiva l'utenza durante la sessione
        jdbcTemplate.update("UPDATE sio.users SET is_active = FALSE WHERE username = 'infermiere'");
        entityManager.flush();
        entityManager.clear();

        mockMvc.perform(post("/auth/refresh")
                        .cookie(cookie))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("8. Logout revoca la sessione e azzera il cookie (Max-Age=0)")
    void logout_revokesTokenAndClearsCookie() throws Exception {
        String cookieName = securityProperties.cookie().name();

        MvcResult loginResult = performLogin("infermiere", "1234")
                .andExpect(status().isOk())
                .andReturn();

        Cookie cookie = loginResult.getResponse().getCookie(cookieName);
        assertThat(cookie).isNotNull();

        MvcResult logoutResult = mockMvc.perform(post("/auth/logout")
                        .cookie(cookie))
                .andExpect(status().isOk())
                .andReturn();

        Cookie clearedCookie = logoutResult.getResponse().getCookie(cookieName);
        assertThat(clearedCookie).isNotNull();
        assertThat(clearedCookie.getMaxAge()).isZero();

        // Tentativo di refresh dopo il logout -> 401
        mockMvc.perform(post("/auth/refresh")
                        .cookie(cookie))
                .andExpect(status().isUnauthorized());
    }

    private ResultActions performLogin(String username, String password) throws Exception {
        String payload = """
                {
                  "username": "%s",
                  "password": "%s"
                }
                """.formatted(username, password);

        return mockMvc.perform(post("/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(payload));
    }

    private String extractAccessToken(MvcResult result) throws Exception {
        JsonNode root = objectMapper.readTree(result.getResponse().getContentAsString());
        return root.path("data").path("accessToken").asText();
    }
}