FROM eclipse-temurin:17-jdk AS build
WORKDIR /app/market-data-consumer
COPY market-data-consumer/gradlew market-data-consumer/build.gradle market-data-consumer/settings.gradle ./
COPY market-data-consumer/gradle gradle
RUN chmod +x gradlew
COPY shared /app/shared
COPY market-data-consumer/src src
RUN --mount=type=cache,id=tradestream-gradle,target=/root/.gradle,sharing=locked ./gradlew --no-daemon --max-workers=2 bootJar testClasses

FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /app/market-data-consumer/build/libs/*.jar app.jar
ENTRYPOINT ["java","-jar","app.jar"]
