# FlowForge: Assembly Line Scheduler

An interactive web app and API to model, analyze, and optimize multi-line assembly scheduling via dynamic programming. Built for the Design and Analysis of Algorithms (DAA) course project.

## Overview

FlowForge helps explore the classic assembly line scheduling problem with multiple lines and transfer costs. It computes optimal paths, visualizes station transitions, and surfaces analysis tables and bottlenecks.

- Server: Express API (`server/`) serving computation endpoints
- Web: Vite + Vanilla JS (`web/`) UI for inputs and visualization

## Features

- Dynamic resizing of lines and stations
- Random data generator and scenario save/load
- Entry/exit times and transfer matrix editing
- DP table of minimal times per station
- Bottleneck detection and contribution analysis
- Interactive visualization of optimal path vs other nodes
- Dark mode with theme-aware styling

## Tech Stack

- Frontend: Vite, Vanilla JS, CSS
- State: simple local store (Zustand)
- Backend: Node.js, Express, CORS

## Getting Started

### Prerequisites
- Node.js 18+
- npm

### Install
```bash
# From project root
cd server && npm install
cd ../web && npm install
```

### Run (Development)
```bash
# Start API (port 4000)
cd server && npm start

# Start Web (Vite dev server on 5173)
cd ../web && npm run dev
```
Open http://localhost:5173 and compute results; the frontend calls the API at http://localhost:4000.

### Build + Preview
```bash
cd web && npm run build
npm run start   # serves dist on port 5174
```

## Project Structure
```
server/
  index.js
  package.json
web/
  index.html
  main.js
  package.json
```

## Screenshots
Add screenshots of Visualization and Analysis tabs.

## Roadmap
- Export/import scenarios to JSON
- More overlay options (e.g., k-shortest paths)
- Persist scenarios in backend (optional)

## License
Academic use for DAA course project.
