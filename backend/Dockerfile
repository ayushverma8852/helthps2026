FROM maven:3.9-eclipse-temurin-21 AS build

WORKDIR /app

COPY pom.xml .
RUN mvn -B dependency:go-offline

COPY src ./src
RUN mvn -B clean package -DskipTests

FROM eclipse-temurin:21-jre-jammy

RUN apt-get update && apt-get install -y --no-install-recommends \
    tesseract-ocr \
    tesseract-ocr-eng \
    tesseract-ocr-hin \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY --from=build /app/target/healthnavigator-backend-1.0.0.jar app.jar

RUN mkdir -p /app/uploads && chown -R 10001:10001 /app

COPY aiven-ca.crt /tmp/aiven-ca.crt

RUN keytool -importcert -noprompt \
    -trustcacerts \
    -alias aiven-mysql-ca \
    -file /tmp/aiven-ca.crt \
    -cacerts \
    -storepass changeit \
    && rm /tmp/aiven-ca.crt

USER 10001:10001

ENV SERVER_PORT=10000
ENV TESSERACT_CMD=/usr/bin/tesseract
ENV UPLOAD_DIR=/app/uploads
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=55.0 -XX:+UseSerialGC"

EXPOSE 10000

ENTRYPOINT ["java", "-jar", "app.jar"]

