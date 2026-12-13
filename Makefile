.PHONY: help run dev backend frontend install test test-backend test-frontend build

help:
	@echo "Available commands:"
	@echo "  make run            - Run both backend and frontend concurrently"
	@echo "  make backend        - Run Spring Boot backend (server/)"
	@echo "  make frontend       - Run Angular frontend (client/)"
	@echo "  make install        - Install frontend npm dependencies"
	@echo "  make test           - Run backend and frontend tests"
	@echo "  make build          - Build both backend and frontend"

dev: run

run:
	@echo "Starting backend and frontend (Ctrl+C to stop both)..."
	@bash -c 'trap "kill 0" EXIT INT TERM; (cd server && mvn spring-boot:run) & (cd client && npm start) & wait'

backend:
	cd server && mvn spring-boot:run

frontend:
	cd client && npm start

install:
	cd client && npm install

test: test-backend test-frontend

test-backend:
	cd server && mvn test

test-frontend:
	cd client && npm test -- --watch=false

build:
	cd server && mvn package -DskipTests
	cd client && npm run build
