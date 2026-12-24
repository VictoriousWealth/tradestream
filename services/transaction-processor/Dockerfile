FROM eclipse-temurin:17-jdk AS build
WORKDIR /app/transaction-processor
COPY transaction-processor/gradlew transaction-processor/build.gradle transaction-processor/settings.gradle ./
COPY transaction-processor/gradle gradle
RUN chmod +x gradlew
COPY shared /app/shared
COPY transaction-processor/src src
RUN --mount=type=cache,id=tradestream-gradle,target=/root/.gradle,sharing=locked ./gradlew --no-daemon --max-workers=2 bootJar testClasses

FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /app/transaction-processor/build/libs/*.jar app.jar
ENTRYPOINT ["java","-jar","app.jar"]
