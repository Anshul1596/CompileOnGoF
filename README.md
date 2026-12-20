# CompileOnGo — Frontend

An online multi-language code editor: write code in the browser, run it, feed it stdin, and get AI help when it breaks.

Backend: [CompileOnGoB](https://github.com/Anshul1596/CompileOnGoB) (Express API for code execution + AI debugging)

## Features

- CodeMirror editor with syntax highlighting for multiple languages
- Run code and see stdout/stderr, with integrated stdin input
- AI assistance with three modes:
  - **Normal** — clear explanation of the error and how to fix it
  - **Fix** — returns corrected code, ready to run
  - **Bro Mode** — the same debugging help, explained like a friend roasting your bug
- Light/dark mode
- Hosting guide modal with options for self-hosting the compiler

## Tech stack

React 18 · Vite · CodeMirror (`@uiw/react-codemirror`) · Axios

## Run locally

You need the [backend](https://github.com/Anshul1596/CompileOnGoB) running first (default: `http://localhost:5000`).

```bash
npm install
VITE_API_URL=http://localhost:5000 npm run dev
```

`VITE_API_URL` points the frontend at your backend. If it is not set, API calls go to the same origin the frontend is served from.

## Project structure

```
src/
  App.jsx     editor UI, run/AI actions, theme and hosting modal
  App.css     styling (light/dark themes)
  main.jsx    entry point
  assets/     images
```

## How it works

1. The frontend fetches the supported language list from `GET /api/languages`.
2. Running code sends `{ language, code, stdin }` to `POST /api/run` and renders stdout, stderr and the exit code.
3. AI help sends the code plus its output/error to `POST /api/ai` with a mode (`normal`, `fix`, or `bro`).
