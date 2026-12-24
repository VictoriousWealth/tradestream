FROM eclipse-temurin:17-jdk AS build
WORKDIR /app/portfolio-service
COPY portfolio-service/gradlew portfolio-service/build.gradle portfolio-service/settings.gradle ./
COPY portfolio-service/gradle gradle
RUN chmod +x gradlew
COPY shared /app/shared
COPY portfolio-service/src src
RUN --mount=type=cache,id=tradestream-gradle,target=/root/.gradle,sharing=locked ./gradlew --no-daemon --max-workers=2 bootJar testClasses

FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /app/portfolio-service/build/libs/*.jar app.jar
ENTRYPOINT ["java","-jar","app.jar"]
