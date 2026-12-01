# Hoàng Mạnh Trường · Portfolio

[![Java](https://img.shields.io/badge/Java-25-ED8B00?logo=openjdk&logoColor=white)](https://www.oracle.com/java/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.5.16-6DB33F?logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![MySQL](https://img.shields.io/badge/Database-MySQL%20(Aiven)-4479A1?logo=mysql&logoColor=white)](https://aiven.io/)
[![License](https://img.shields.io/badge/License-Private-lightgrey.svg)]()

Personal website of **Hoàng Mạnh Trường**, a second-year IT student at VNU-UET who builds Windows apps and web tools under the name **MTD Studio**.

A single Spring Boot 3.5 app serves the static pages (HTML, vanilla CSS/JS) and a small REST API: live GitHub stats, read-only site settings, coding-practice stats and a Gemini chatbot.

## Contents

1. [Pages](#pages)
2. [Tech stack](#tech-stack)
3. [Requirements](#requirements)
4. [Environment variables](#environment-variables)
5. [Run locally](#run-locally)
6. [Build and test](#build-and-test)
7. [Deploy](#deploy)
8. [API](#api)
9. [Project structure](#project-structure)
10. [Pre-launch checklist](#pre-launch-checklist)

## Pages

| Page | Path | What it shows |
| --- | --- | --- |
| Home | `/index.html` | Landing page |
| About | `/pages/portfolio/about.html` | Profile, selected work (case studies), all projects, tools, journey, contact |
| Projects | `/pages/portfolio/projects.html` | Every MTD Studio project with filters |
| Other | `/pages/portfolio/{skills,education,experience,practice,contact,auction}.html` | Older profile pages, not linked from the menu |

Project data lives in `static/assets/data/projects.json`; stars, language and last push come live from GitHub via `GET /api/github/repos`.

Navigation is a "Dynamic Island" component: `assets/js/shared/island.js` + `assets/css/shared/island.css`. Edit the `NAV` array at the top of `island.js` to change the menu.

## Tech stack

- **Backend:** Java 25, Spring Boot 3.5.16 (Spring MVC, Spring Data JPA/Hibernate), MySQL Connector/J, Lombok, Jsoup.
- **Frontend:** HTML5, vanilla JavaScript (ES6+), vanilla CSS, Font Awesome 6. The API base URL is `http://localhost:8080` in local dev and same-origin in production (`assets/js/shared/config.js`).
- **Cloud services:** Aiven MySQL (SSL), Google Gemini API.
- **Tests:** JUnit 5, Mockito, Spring Boot Starter Test.

## Requirements

- JDK 25 (the Docker image uses Temurin 25).
- Maven 3.9+.
- MySQL 8.0+ (local or cloud, e.g. Aiven).
- A Google AI Studio key (`GEMINI_API_KEY`).

## Environment variables

All secrets are read from environment variables. Start from the template:

```powershell
Copy-Item .env.example .env
```

| Variable | Required | Default | Description |
| --- | :---: | :---: | --- |
| `DB_URL` | Yes | - | JDBC URL, e.g. `jdbc:mysql://HOST:PORT/DB?sslMode=REQUIRED&serverTimezone=UTC` |
| `DB_USER` | Yes | - | MySQL user |
| `DB_PASS` | Yes | - | MySQL password |
| `GEMINI_API_KEY` | Yes | - | Gemini API key from Google AI Studio |
| `PORT` | No | `8080` | HTTP port (set automatically on Render/Railway) |
| `SPRING_PROFILES_ACTIVE` | No | - | Set to `prod` in production: Hibernate runs with `ddl-auto=validate` and lazy init is off |
| `DDL_AUTO` | No | `update` | Hibernate `ddl-auto` when the `prod` profile is not active |
| `ALLOWED_ORIGINS` | No | `*` | Comma-separated CORS origins, e.g. `https://hoangmanhtruong.dev` |

The GitHub account shown on the site is the Spring property `github.owner` (default `hoangmanhtruong-dev`).

## Run locally

Windows (loads `.env` from the repo root, then runs Spring Boot):

```powershell
.\run-backend.ps1
```

Or with Maven directly (set the environment variables first):

```powershell
Set-Location backend
mvn spring-boot:run
```

Then open http://localhost:8080. Internal links use root-absolute paths (`/pages/...`, `/assets/...`), so open pages through the server, not as local files.

## Build and test

Tests are unit tests (JUnit 5 + Mockito) and need no database.

```powershell
mvn test                         # run tests
mvn clean package -DskipTests    # build the JAR
java -jar backend/target/portfolio-0.0.1-SNAPSHOT.jar
```

## Deploy

### Render / Railway (recommended)

1. Create a web service from this GitHub repository.
2. Build command: `mvn clean package -DskipTests`
3. Start command: `java -XX:+UseSerialGC -Xss256k -XX:MaxRAMPercentage=70.0 -jar backend/target/portfolio-0.0.1-SNAPSHOT.jar`
4. Set environment variables: `SPRING_PROFILES_ACTIVE=prod`, `DB_URL`, `DB_USER`, `DB_PASS`, `ALLOWED_ORIGINS`, `GEMINI_API_KEY`.

The platform provides `$PORT` and HTTPS. With the `prod` profile, create the tables first with [backend/database/schema.sql](backend/database/schema.sql).

### Docker

[backend/Dockerfile](backend/Dockerfile) is a multi-stage build (Temurin 25 Alpine):

```bash
cd backend
docker build -t mtruong-portfolio:latest .
docker run -d --name mtruong-web --restart always -p 8080:8080 \
  --env-file ../.env -e SPRING_PROFILES_ACTIVE=prod \
  mtruong-portfolio:latest
```

### Linux VPS (systemd)

1. Build the JAR (`mvn clean package -DskipTests`) and copy `backend/target/portfolio-0.0.1-SNAPSHOT.jar` to `/opt/portfolio/app.jar`.
2. Create `/opt/portfolio/.env`.
3. Create `/etc/systemd/system/portfolio.service`:
   ```ini
   [Unit]
   Description=Hoang Manh Truong Portfolio Service
   After=network.target

   [Service]
   User=www-data
   WorkingDirectory=/opt/portfolio
   EnvironmentFile=/opt/portfolio/.env
   ExecStart=/usr/bin/java -Xms128m -Xmx384m -jar /opt/portfolio/app.jar
   Restart=always
   RestartSec=10

   [Install]
   WantedBy=multi-user.target
   ```
4. Enable and start it:
   ```bash
   sudo systemctl daemon-reload
   sudo systemctl enable --now portfolio
   ```

## API

All endpoints are public and read-only, except the chatbot.

| Area | Endpoints |
| --- | --- |
| GitHub | `GET /api/github/repos`: stars, language and last push for the owner's repositories (cached 1 hour) |
| Coding stats | `GET /api/codelearn/stats/{username}`, `GET /api/hackerrank/stats/{username}` |
| Settings | `GET /api/settings/{key}`, e.g. `hero_image_url` for the home page. Values are edited in the `system_setting` table directly. |
| AI | `POST /api/ai/chat` with `{"prompt": "..."}` (Gemini chatbot) |

## Project structure

```text
.
├── .env.example                 # environment variable template
├── pom.xml                      # Maven root (reactor)
├── run-backend.ps1              # Windows run script
└── backend/
    ├── Dockerfile
    ├── pom.xml                  # Spring Boot 3.5, Java 25
    ├── database/schema.sql
    └── src/
        ├── main/java/com/love/portfolio/    # packaged by feature
        │   ├── common/
        │   │   ├── config/      # WebConfig (CORS)
        │   │   └── integration/ # Gemini client
        │   ├── profile/         # settings, GitHub repos, coding stats
        │   └── ai/              # chatbot
        ├── main/resources/
        │   ├── application.properties
        │   ├── application-prod.properties
        │   └── static/
        │       ├── index.html
        │       ├── pages/portfolio/
        │       └── assets/
        │           ├── css/{shared,portfolio}/
        │           ├── js/{shared,portfolio}/
        │           ├── data/projects.json
        │           └── images/
        └── test/                # JUnit 5 + Mockito
```

## Pre-launch checklist

- [ ] `SPRING_PROFILES_ACTIVE=prod`, so Hibernate only validates the schema.
- [ ] `ALLOWED_ORIGINS` lists your real domains instead of `*`.
- [ ] Any key ever committed to Git (Gemini, MySQL password) has been revoked and regenerated.
- [ ] `.env` is git-ignored and not in the public repository.
- [ ] The site runs over HTTPS.

## Author

- **Author:** Hoàng Mạnh Trường (VNU-UET, Hanoi)
- **Email:** truongcri0101@gmail.com
- **GitHub:** [hoangmanhtruong-dev](https://github.com/hoangmanhtruong-dev)
- **Facebook:** [Mtruongdayyy](https://www.facebook.com/Mtruongdayyy)
- **Copyright:** © 2026 Hoàng Mạnh Trường. All rights reserved.
