# FindIt: one container for Render (or any Docker host).
# Stage 1 builds the React site, stage 2 builds the Spring Boot API, stage 3 runs the API,
# which also serves the built site, so everything is on one URL.

# 1. Frontend (Vite, live mode: the site asks /api on the same domain)
FROM node:22-alpine AS web
WORKDIR /web
COPY findit-frontend/package.json findit-frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY findit-frontend/ ./
RUN npm run build:live

# 2. Backend (Spring Boot, Java 21)
FROM maven:3.9-eclipse-temurin-21 AS api
WORKDIR /api
COPY findit-backend/pom.xml ./
RUN mvn -B -q dependency:go-offline
COPY findit-backend/src ./src
RUN mvn -B -q -DskipTests package

# 3. Run
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=api /api/target/findit-backend-*.jar app.jar
COPY --from=web /web/dist ./public/
# Render's free plan has 512 MB of memory: keep the JVM small.
ENV FINDIT_DIST=/app/public/ \
    PORT=8787 \
    JAVA_OPTS="-XX:MaxRAMPercentage=70 -XX:+UseSerialGC -Xss512k -XX:TieredStopAtLevel=1"
EXPOSE 8787
USER 1000
CMD ["sh", "-c", "exec java $JAVA_OPTS -jar app.jar"]
