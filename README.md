# The Labyrinth of Alexandria

Turn-based maze-escape game built with **Spring Boot** (`/server`) and **Angular** (`/client`).

## Requirements

- **Java JDK 17+**
- **Apache Maven 3.9+**
- **Node.js 20+** and **npm**
- **Angular CLI** (`npm install -g @angular/cli`)

## How to Run 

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
