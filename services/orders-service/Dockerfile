FROM eclipse-temurin:17-jdk AS build
WORKDIR /app/orders-service
COPY orders-service/gradlew orders-service/build.gradle orders-service/settings.gradle ./
COPY orders-service/gradle gradle
RUN chmod +x gradlew
COPY shared /app/shared
COPY orders-service/src src
RUN --mount=type=cache,id=tradestream-gradle,target=/root/.gradle,sharing=locked ./gradlew --no-daemon --max-workers=2 bootJar testClasses

FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /app/orders-service/build/libs/*.jar app.jar
ENTRYPOINT ["java","-jar","app.jar"]
