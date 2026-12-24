FROM eclipse-temurin:17-jdk AS build
WORKDIR /app/user-registration-service
COPY user-registration-service/gradlew user-registration-service/build.gradle user-registration-service/settings.gradle ./
COPY user-registration-service/gradle gradle
RUN chmod +x gradlew
COPY shared /app/shared
COPY user-registration-service/src src
RUN --mount=type=cache,id=tradestream-gradle,target=/root/.gradle,sharing=locked ./gradlew --no-daemon --max-workers=2 bootJar testClasses

FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /app/user-registration-service/build/libs/*.jar app.jar
ENTRYPOINT ["java","-jar","app.jar"]
