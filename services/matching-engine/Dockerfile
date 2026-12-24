FROM eclipse-temurin:17-jdk AS build
WORKDIR /app/matching-engine
COPY matching-engine/gradlew matching-engine/build.gradle matching-engine/settings.gradle ./
COPY matching-engine/gradle gradle
RUN chmod +x gradlew
COPY shared /app/shared
COPY matching-engine/src src
RUN --mount=type=cache,id=tradestream-gradle,target=/root/.gradle,sharing=locked ./gradlew --no-daemon --max-workers=2 bootJar testClasses

FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /app/matching-engine/build/libs/*.jar app.jar
ENTRYPOINT ["java","-jar","app.jar"]
