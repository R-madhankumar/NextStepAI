# Stage 1: Build
# Official Maven + JDK 21. pom.xml copied first so the dependency-download
# layer is cached separately from source file changes.
FROM maven:3.9.6-eclipse-temurin-21-alpine AS builder

WORKDIR /app

COPY pom.xml .
RUN mvn dependency:go-offline -B --no-transfer-progress

COPY src ./src
RUN mvn package -DskipTests -B --no-transfer-progress

# Stage 2: Runtime
# Minimal JRE — no JDK, no Maven, no build tools in the final image.
FROM eclipse-temurin:21-jre-alpine AS runtime

WORKDIR /app

RUN apk add --no-cache curl && addgroup -S nextstep && adduser -S nextstep -G nextstep
USER nextstep

COPY --from=builder /app/target/*.jar app.jar

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]
