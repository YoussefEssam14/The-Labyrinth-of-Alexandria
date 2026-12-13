.PHONY: help run dev backend frontend install test test-backend test-frontend build

help:
	@echo Available commands:
	@echo   make run            - Run both backend and frontend concurrently
	@echo   make backend        - Run Spring Boot backend in server/
	@echo   make frontend       - Run Angular frontend in client/
	@echo   make install        - Install frontend npm dependencies
	@echo   make test           - Run backend and frontend tests
	@echo   make build          - Build both backend and frontend

dev: run

run:
	@echo Starting backend and frontend - press Ctrl+C to stop both...
	@node -e "const { spawn } = require('child_process'); const procs = [spawn('mvn', ['-f', 'server/pom.xml', 'clean', 'spring-boot:run'], { stdio: 'inherit', shell: true }), spawn('npm', ['--prefix', 'client', 'start'], { stdio: 'inherit', shell: true })]; const stop = () => procs.forEach((p) => { if (!p.killed && p.pid) { if (process.platform === 'win32') spawn('taskkill', ['/pid', String(p.pid), '/T', '/F'], { stdio: 'ignore' }); else p.kill('SIGTERM'); } }); process.on('SIGINT', () => { stop(); process.exit(0); }); process.on('SIGTERM', () => { stop(); process.exit(0); }); procs.forEach((p) => p.on('exit', (code) => { stop(); process.exit(code || 0); }));"

backend:
	mvn -f server/pom.xml clean spring-boot:run

frontend:
	npm --prefix client start

install:
	npm --prefix client install

test: test-backend test-frontend

test-backend:
	mvn -f server/pom.xml clean test

test-frontend:
	npm --prefix client test -- --watch=false

build:
	mvn -f server/pom.xml clean package -DskipTests
	npm --prefix client run build
