FROM ecplipse-temurin:25-jdk AS builder
WORKDIR /build

COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw dependency:go-offline -B

COPY src/ scr/
RUN ./mvnw clean package -DskipTests -B

## FASE 2: Runtime
FROM eclipse-temurin:25-jre
WORKDIR /app

RUN apt-get update && \
    apt-get install -y --no-install-recommends curl && \
    rm -rf /var/lib/apt/lists/*

RUN groupadd --system spring && \
    useradd --system --gid spring && \
    mkdir -p /app/logs

COPY --from=builder /bluild/target/*.jar app.jar
RUN chown -R spring:spring /app

USER spring:spring
EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]
