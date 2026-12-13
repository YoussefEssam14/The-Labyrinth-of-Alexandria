# The Labyrinth of Alexandria

Turn-based maze-escape game built with **Spring Boot** (`/server`) and **Angular** (`/client`).

## Requirements

- **Java JDK 17+**
- **Apache Maven 3.9+**
- **Node.js 20+** and **npm**
- **Angular CLI** (`npm install -g @angular/cli`)

## How to Run

### Using the `Makefile` (Recommended)

Run commands from the project root on Windows, macOS, or Linux (with `make` installed):

1. **Install front-end packages** (first time only):
   ```bash
   make install
   ```
2. **Start both back end and front end together** (`http://localhost:8080` & `http://localhost:4200`):
   ```bash
   make run
   ```

Other available `make` targets (run `make help` to list them):
- `make backend` — start only the Spring Boot back end
- `make frontend` — start only the Angular front end
- `make test` — run both back-end (`make test-backend`) and front-end (`make test-frontend`) tests
- `make build` — package the back end and build the front end

### Manual Commands

1. **Start the back end** (`http://localhost:8080`):
   ```bash
   cd server && mvn spring-boot:run
   ```
2. **Install front-end packages** (first time only):
   ```bash
   cd client && npm install
   ```
3. **Start the front end** (`http://localhost:4200`):
   ```bash
   cd client && ng serve --open
   ```

## Folders

- `/server` — Spring Boot back end & JUnit tests
- `/client` — Angular front end
- `/docs` — UML diagrams, Javadoc, JaCoCo coverage report, and `report.pdf`
