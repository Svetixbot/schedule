.PHONY: build run dev

build:
	npm install

run:
	node server.js

dev:
	npx nodemon server.js
