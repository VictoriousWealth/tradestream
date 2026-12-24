FROM eclipse-temurin:17-jdk AS build
WORKDIR /app/authentication-service
COPY authentication-service/gradlew authentication-service/build.gradle authentication-service/settings.gradle ./
COPY authentication-service/gradle gradle
RUN chmod +x gradlew
COPY shared /app/shared
COPY authentication-service/src src
RUN --mount=type=cache,id=tradestream-gradle,target=/root/.gradle,sharing=locked ./gradlew --no-daemon --max-workers=2 bootJar testClasses

FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /app/authentication-service/build/libs/*.jar app.jar
ENTRYPOINT ["java","-jar","app.jar"]
