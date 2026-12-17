# --- STAGE 1: Build con Maven e JDK 25 ---
FROM eclipse-temurin:25-jdk AS builder
WORKDIR /build

COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw dependency:go-offline -B

COPY src/ src/
RUN ./mvnw clean package -DskipTests -B

# --- STAGE 2: Runtime leggero con sola JRE 25 ---
FROM eclipse-temurin:25-jre
WORKDIR /app

# Installa curl per l'healthcheck Docker
RUN apt-get update && \
  apt-get install -y --no-install-recommends curl && \
  rm -rf /var/lib/apt/lists/*

# Crea utente non-root e directory dei log scrivibile
RUN groupadd --system spring && \
  useradd --system --gid spring spring && \
  mkdir -p /app/logs

COPY --from=builder /build/target/*.jar app.jar
RUN chown -R spring:spring /app

USER spring:spring
EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]

