# Electric Field Studio Implementation Plan

> **For agentic workers:** Execute this plan task-by-task with the approved native workflow. Steps use checkbox syntax.

**Goal:** Make the existing Coulomb-law visualizer a runnable academic MVP with validated calculations, comparison, history, exports, documentation, and health checks.

**Architecture:** Keep the existing React/Vite, Express/Mongoose, and Flask/NumPy services. Treat the current electric-field/electric-potential model as the assigned topic, preserve existing routes while adding the PRD route aliases, and keep the UI as one navigable workspace.

**Tech Stack:** React, Vite, Plotly, Express, Mongoose, Flask, NumPy.

**Spec:** User-provided Physics Simulation Studio PRD; current repo behavior is the concrete topic reference.

## Global Constraints

- Preserve SI units and the Coulomb-law/superposition implementation.
- Keep MongoDB optional for local use and clearly report when history is unavailable.
- Do not add authentication or a cloud deployment dependency.
- Support the installed Python 3.13 runtime with a compatible NumPy requirement.

## Review Focus

- Observation points at a charge must return finite values using the existing softening radius.
- Zero reference values must not divide by zero in validation error reporting.
- Engine or database outages must return useful structured errors without crashing the UI.
- Compare/export actions must use the exact displayed simulation data.
- Oversized or malformed simulation inputs must be rejected at the API boundary.

---

### Task 1: Runtime setup and scientific validation

**Files:**
- Modify: `physics-engine/requirements.txt`
- Modify: `physics-engine/test_validation.py`
- Modify: `physics-engine/app.py`
- Modify: `server/server.js`

- [ ] Add regression coverage for zero-reference error and malformed grid sizes.
- [ ] Run the focused Python validation tests and confirm the new cases fail first.
- [ ] Implement compatible dependency bounds, input validation, and a defined absolute-error result for zero references.
- [ ] Run Python validation and Node syntax checks.

### Task 2: API contract and persistence

**Files:**
- Modify: `server/server.js`
- Modify: `physics-engine/app.py`
- Modify: `server/models/Simulation.js`

- [ ] Add contract checks for the documented topic, simulation, validation, and history routes.
- [ ] Run the checks and confirm the missing aliases fail.
- [ ] Add aliases and structured topic metadata while retaining current client routes.
- [ ] Verify health, simulation, validation, and history responses.

### Task 3: Workspace features

**Files:**
- Modify: `client/src/App.jsx`
- Modify: `client/src/api.js`
- Modify: `client/src/components/ResultsPanel.jsx`
- Modify: `client/src/components/HistoryPanel.jsx`
- Create: `client/src/components/ValidationPanel.jsx`
- Create: `client/src/components/ComparisonPanel.jsx`

- [ ] Add focused checks for comparison dataset generation and CSV serialization.
- [ ] Implement navigation, validation display, saved scenario comparison, and CSV/graph download controls.
- [ ] Build the production client and exercise the main interactions in the running app.

### Task 4: Run instructions and end-to-end verification

**Files:**
- Modify: `README.md`
- Modify: `server/package.json`
- Create: `.env.example`

- [ ] Document install, environment, service startup, topic model, limitations, and API routes.
- [ ] Add one repeatable smoke-check command for the running backend.
- [ ] Run Python tests, Node checks, frontend build, and service/API smoke checks.
- [ ] Review the final file diff and state any unresolved limitations.
