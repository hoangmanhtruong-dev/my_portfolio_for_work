# Hoàng Mạnh Trường — Portfolio & MTD Studio

Personal website of **Hoàng Mạnh Trường**, an IT student at VNU-UET and the developer behind **MTD Studio**. The site brings together selected Windows apps and web tools, project case studies, and an online CV.

Spring Boot serves both the site and its REST API. The frontend uses HTML, CSS, and vanilla JavaScript and is packaged with the backend in a single executable JAR.

## Explore the site

| Page | URL | Content |
| --- | --- | --- |
| Home | `/` | Introduction and featured work |
| About | `/about` | Profile, tools, and background |
| Projects | `/projects` | Filterable catalog of MTD Studio projects |
| Project details | `/projects/{id}` | Individual project pages |
| CV | `/cv` | Online résumé |

The project catalog is maintained in [`projects.json`](backend/src/main/resources/static/assets/data/projects.json). GitHub repository data adds star counts, primary languages, and recent activity.

## Run locally

You need **JDK 25**, **Maven 3.9+**, a **MySQL 8** database, and a **Gemini API key**. You can use an existing MySQL instance or a hosted database such as Aiven.

1. Create or select a MySQL database for the application.
2. Copy the configuration template from the repository root.

   ```powershell
   Copy-Item .env.example .env
   ```

3. Set the database credentials and Gemini key in `.env`. Remove the `SPRING_PROFILES_ACTIVE=prod` line for local development so Hibernate can initialize the tables with its default `DDL_AUTO=update` setting.
4. Start the server from the repository root.

   ```powershell
   .\run-backend.ps1
   ```

   The PowerShell script loads `.env`. If you already exported the variables in your shell, you can run `mvn -f backend/pom.xml spring-boot:run` directly.

5. Open [localhost:8080](http://localhost:8080).

### Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `DB_URL` | Required | MySQL JDBC URL, such as `jdbc:mysql://localhost:3306/portfolio`. Use the TLS options supplied by your hosted database provider. |
| `DB_USER` | Required | MySQL username |
| `DB_PASS` | Required | MySQL password |
| `GEMINI_API_KEY` | Required | Key for the Gemini chatbot |
| `PORT` | `8080` | HTTP port |
| `SPRING_PROFILES_ACTIVE` | Unset | Set to `prod` to validate the database schema at startup |
| `DDL_AUTO` | `update` | Hibernate schema behavior outside the `prod` profile |
| `ALLOWED_ORIGINS` | `*` | Comma-separated origins permitted to make cross-origin API requests |
| `GITHUB_OWNER` | `hoangmanhtruong-dev` | GitHub account used for repository metadata |

Keep `.env` local. The file is excluded by Git.

## Test and build

Run these commands from the repository root. The test suite covers page routing and GitHub repository caching and runs without a live database.

```bash
mvn clean package
```

To run only the tests, use `mvn test`. The packaged application is available at `backend/target/portfolio-0.0.1-SNAPSHOT.jar`.

## Deploy

Apply [`backend/database/schema.sql`](backend/database/schema.sql) to the target MySQL database before starting with the `prod` profile. Configure the database credentials, Gemini key, `SPRING_PROFILES_ACTIVE=prod`, and the allowed origins on the hosting platform. Use HTTPS for the public site.

### Executable JAR

Build from the repository root with `mvn clean package`. Export the production environment variables before starting the JAR.

```bash
java -jar backend/target/portfolio-0.0.1-SNAPSHOT.jar
```

On platforms that supply `PORT`, Spring Boot uses that value automatically.

### Docker

Build with `backend/` as the context. The command below maps port 8080 and assumes the database is reachable from the container.

```bash
docker build -t mtd-portfolio ./backend
docker run --rm --name mtd-portfolio --env-file .env -e SPRING_PROFILES_ACTIVE=prod -e PORT=8080 -p 8080:8080 mtd-portfolio
```

## API reference

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/github/repos` | Repository metadata with a one-hour cache |
| GET | `/api/codelearn/stats/{username}` | CodeLearn profile statistics |
| GET | `/api/hackerrank/stats/{username}` | HackerRank profile statistics |
| GET | `/api/settings/{key}` | Read a value from the `system_setting` table, such as `hero_image_url` |
| POST | `/api/ai/chat` | Send a JSON body such as `{"prompt":"What has MTD Studio built?"}` and receive a `response` field |

## Repository layout

| Location | Contents |
| --- | --- |
| [`backend/src/main/java/com/love/portfolio/`](backend/src/main/java/com/love/portfolio/) | Spring MVC routes, profile endpoints, and Gemini integration |
| [`backend/src/main/resources/static/`](backend/src/main/resources/static/) | HTML pages and frontend assets |
| [`backend/src/main/resources/static/assets/data/`](backend/src/main/resources/static/assets/data/) | Project catalog and technical-note metadata |
| [`backend/src/test/`](backend/src/test/) | JUnit and Mockito tests |
| [`backend/database/`](backend/database/) | MySQL schema |
| [`backend/Dockerfile`](backend/Dockerfile) | Multi-stage build with Maven and Eclipse Temurin 25 |

## Contact

**Hoàng Mạnh Trường** · VNU-UET, Hanoi

[Email](mailto:truongcri0101@gmail.com) · [GitHub](https://github.com/hoangmanhtruong-dev) · [Facebook](https://www.facebook.com/Mtruongdayyy)

© 2026 Hoàng Mạnh Trường. All rights reserved.
