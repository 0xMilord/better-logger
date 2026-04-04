# V4 Implementation Plan — Cross-Language Standard

> **Version**: V4 — One Tracing Format, Every Language
> **Theme**: "Your core becomes a standard"
> **Target**: 2026-07 — 2027-01 (6 months)
> **Status**: Planned

---

## 1. Executive Summary

V4 transforms better-logger from a JavaScript debugging tool into a **cross-language execution tracing standard**. The goal is not to build more JavaScript features, but to lock the JSON schema, prove browser compatibility, and port the core model to Python, Go, and Rust with identical APIs and output.

**Key Principle**: The JavaScript/TypeScript implementation becomes the **reference implementation**. All other languages must produce identical JSON output and follow the same API patterns.

---

## 2. V4 Phases Overview

```mermaid
gantt
  title V4 Implementation Phases
  dateFormat  YYYY-MM
  axisFormat  %b %Y

  section Foundation
  V4a  Schema Registry v1         :v4a, 2026-07, 1mo
  V4b  Browser Testing + Perf     :v4b, after v4a, 1mo
  V4c  API Simplification         :v4c, after v4b, 1mo

  section Ports
  V4d  Python Port (@better-logger/py)   :v4d, after v4c, 2mo
  V4e  Go Port (@better-logger/go)       :v4e, after v4d, 2mo
  V4f  Rust Port (@better-logger/rs)     :v4f, after v4e, 2mo

  section Tooling
  V4g  Flow Viewer CLI            :v4g, after v4f, 1mo
  V4h  Cross-Language Tests       :v4h, after v4g, 1mo
```

---

## 3. Phase V4a: Schema Registry v1

**Objective**: Lock the FlowTrace JSON schema as a versioned standard that all languages will implement.

### 3.1 Deliverables

| Artifact | Description |
|----------|-------------|
| `schema/flow-trace-v1.json` | JSON Schema v1.0.0 for FlowTrace |
| `schema/step-trace-v1.json` | JSON Schema v1.0.0 for StepTrace |
| `schema/normalized-error-v1.json` | JSON Schema v1.0.0 for NormalizedError |
| `docs/SCHEMA.md` | Schema documentation with examples |
| `test/schema-validation.test.ts` | Tests validating all output against schema |

### 3.2 Schema Definition

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "$id": "https://better-logger.dev/schema/flow-trace/v1.json",
  "title": "FlowTrace",
  "description": "Execution flow trace from better-logger",
  "type": "object",
  "required": ["version", "flow"],
  "properties": {
    "version": {
      "type": "integer",
      "const": 1,
      "description": "Schema version — always 1 for v1"
    },
    "flow": {
      "$ref": "#/definitions/Flow"
    }
  },
  "definitions": {
    "Flow": {
      "type": "object",
      "required": ["id", "name", "state", "tags", "start", "context", "steps"],
      "properties": {
        "id": { "type": "string", "description": "Unique trace identifier (tid)" },
        "name": { "type": "string", "description": "Human-readable flow name" },
        "parentId": { "type": "string", "description": "Parent flow ID for child flows" },
        "state": { "type": "string", "enum": ["running", "completed"] },
        "status": { "type": "string", "enum": ["success", "error"] },
        "tags": { "type": "array", "items": { "type": "string" } },
        "start": { "type": "number", "description": "Epoch timestamp (ms)" },
        "end": { "type": "number", "description": "Epoch timestamp when completed" },
        "error": { "$ref": "#/definitions/NormalizedError" },
        "context": { "type": "object", "description": "Shared metadata" },
        "steps": {
          "type": "array",
          "items": { "$ref": "#/definitions/Step" }
        },
        "meta": {
          "type": "object",
          "properties": {
            "maxStepsExceeded": { "type": "boolean" }
          }
        }
      }
    },
    "Step": {
      "type": "object",
      "required": ["id", "name", "sequence", "state", "status", "start"],
      "properties": {
        "id": { "type": "string" },
        "name": { "type": "string" },
        "sequence": { "type": "integer", "minimum": 0 },
        "state": { "type": "string", "enum": ["running", "completed"] },
        "status": { "type": "string", "enum": ["pending", "success", "error"] },
        "start": { "type": "number" },
        "end": { "type": "number" },
        "data": {},
        "error": { "$ref": "#/definitions/NormalizedError" },
        "children": {
          "type": "array",
          "items": { "$ref": "#/definitions/Step" }
        }
      }
    },
    "NormalizedError": {
      "type": "object",
      "required": ["name", "message"],
      "properties": {
        "name": { "type": "string" },
        "message": { "type": "string" },
        "stack": { "type": "string" }
      }
    }
  }
}
```

### 3.3 Tasks

- [ ] Create `schema/` directory with JSON Schema files
- [ ] Document schema versioning strategy (semver for schema, not tied to library version)
- [ ] Add schema validation to `toJSON()` output
- [ ] Create test suite: generate flows in JS, validate against schema
- [ ] Publish schema to https://better-logger.dev/schema/flow-trace/v1.json
- [ ] Document schema extension process (how to add fields without breaking compatibility)

### 3.4 Acceptance Criteria

- [ ] Schema is valid JSON Schema draft-07
- [ ] All existing `toJSON()` output validates against schema
- [ ] Schema is published and versioned
- [ ] Schema documentation includes examples in JS, Python, Go, Rust
- [ ] Backward compatibility guaranteed: v1.x can add optional fields, v2.0 required for breaking changes

---

## 4. Phase V4b: Browser Testing + Performance

**Objective**: Prove better-logger works in browsers and measure real-world performance.

### 4.1 Deliverables

| Artifact | Description |
|----------|-------------|
| `test/browser/browser.test.ts` | jsdom-based browser tests |
| `test/browser/bundle.test.ts` | Bundle loading and execution tests |
| `benchmarks/performance.bench.ts` | Performance benchmarks vs console.log |
| `docs/BROWSER-SUPPORT.md` | Browser compatibility documentation |

### 4.2 Tasks

- [ ] Set up jsdom test environment in vitest
- [ ] Test `better.log()` in simulated browser
- [ ] Test `better.flow()` in simulated browser
- [ ] Test `createFlow()` in simulated browser
- [ ] Verify NO_NODE_API usage in browser bundle
- [ ] Test `NO_COLOR` and `window` detection
- [ ] Create performance benchmarks:
  - Single `better.log()` vs `console.log()`
  - 1000 `better.log()` calls vs 1000 `console.log()` calls
  - `better.flow()` with 10 steps vs manual console.log
  - Memory usage over 10,000 flows
- [ ] Document browser support matrix (Chrome, Firefox, Safari, Edge versions)

### 4.3 Acceptance Criteria

- [ ] All browser tests pass
- [ ] `better.log()` overhead < 2x `console.log()` for simple messages
- [ ] `better.flow()` overhead < 5x manual console.log for 10-step flow
- [ ] Memory growth < 1MB over 10,000 flows
- [ ] Bundle size < 10KB minified+gzipped
- [ ] Browser support documented

---

## 5. Phase V4c: API Simplification

**Objective**: Simplify the public API based on V3 learnings. Make `better.log()` the star, hide complexity.

### 5.1 Current API Surface (Too Complex)

```typescript
// Current — 20+ exports
better.log(), better.log.warn(), better.log.error(), better.log.info()
better.log.setIdleTimeout(), better.log.setFlowName(), better.log.setDefaultTags()
better.log.activeFlow(), better.log.flush()
better.flow()
createFlow(), subscribe(), toJSON()
setEnabled(), isEnabled(), setIdGenerator(), setClock()
NOOP_FLOW, NOOP_STEP
FlowTrace, StepTrace, FlowOptions, FlowState, FlowStatus, StepStatus, NormalizedError
FlowRenderer, Clock, IdGenerator, LogCallOptions, BetterFlowOptions
```

### 5.2 Simplified API (V4 Target)

```typescript
// V4 Target — Core + Advanced
import { better } from '@better-logger/core'

// === CORE (90% of users need only this) ===
better.log('message')
better.log('message', data)
better.log.warn('warning', data)
better.log.error('error', error)

better.flow('name', { tags: ['x'] })  // For explicit flows
  .step('step', data).success()
  .success()

// === ADVANCED (10% of users, opt-in) ===
better.setEnabled(false)
better.setIdleTimeout(200)
better.subscribe((flow) => { ... })
better.toJSON(flow)
```

### 5.3 Tasks

- [ ] Audit all current exports — identify which are actually used
- [ ] Create `better.setEnabled()`, `better.setIdleTimeout()` etc. on main object
- [ ] Move `subscribe`, `toJSON` to `better.subscribe()`, `better.toJSON()`
- [ ] Keep backward compatibility — old exports still work but show deprecation warnings
- [ ] Update documentation to emphasize simplified API
- [ ] Update all 10 examples to use simplified API
- [ ] Add deprecation warnings for complex exports (not removed, just discouraged)

### 5.4 Acceptance Criteria

- [ ] Core API is ≤ 5 functions
- [ ] All examples updated to use simplified API
- [ ] Backward compatibility maintained (no breaking changes)
- [ ] Documentation updated with "Core vs Advanced" sections
- [ ] Bundle size unchanged (dead code elimination handles unused exports)

---

## 6. Phase V4d: Python Port (@better-logger/py)

**Objective**: Port better-logger to Python with identical API and JSON output.

### 6.1 Deliverables

| Artifact | Description |
|----------|-------------|
| `pybetter/` | Python package source |
| `pybetter/__init__.py` | Public API |
| `pybetter/core.py` | FlowTrace, StepTrace, FlowHandle |
| `pybetter/renderer.py` | ConsoleRenderer, JSONRenderer |
| `pybetter/serializer.py` | safeSerialize equivalent |
| `pybetter/noop.py` | NOOP_FLOW, NOOP_STEP equivalents |
| `tests/` | Python test suite |
| `setup.py` / `pyproject.toml` | Package configuration |
| `README.md` | Python-specific documentation |

### 6.2 Python API Design

```python
from pybetter import better

# === Drop-in for print() ===
better.log("User created", {"email": "test@example.com"})
better.log.warn("Slow query", {"duration": 250})
better.log.error("Database connection failed", error)

# === Explicit flows ===
flow = better.flow("user-onboarding", tags=["auth"])
flow.set_context({"userId": "abc"})

step = flow.step("create-user", {"email": "test@example.com"})
await create_user(email)
step.success()

flow.success()
```

### 6.3 Tasks

- [ ] Create Python package structure
- [ ] Implement FlowTrace, StepTrace as dataclasses
- [ ] Implement FlowHandle with step/child/success/fail
- [ ] Implement ConsoleRenderer with ANSI colors
- [ ] Implement JSONRenderer with schema validation
- [ ] Implement safeSerialize equivalent
- [ ] Implement better.log() with auto-flow management
- [ ] Implement better.flow() for explicit flows
- [ ] Write comprehensive test suite (mirror JS tests)
- [ ] Publish to PyPI as `pybetter`
- [ ] Create examples mirroring JS examples
- [ ] Document Python-specific differences

### 6.4 Acceptance Criteria

- [ ] Python API matches JS API (function names, parameters, behavior)
- [ ] JSON output from Python matches JS output exactly (schema validated)
- [ ] 100% test coverage on Python implementation
- [ ] Published to PyPI
- [ ] Examples work with Python 3.8+
- [ ] Zero dependencies in Python package

---

## 7. Phase V4e: Go Port (@better-logger/go)

**Objective**: Port better-logger to Go with identical API and JSON output.

### 7.1 Deliverables

| Artifact | Description |
|----------|-------------|
| `go/` | Go package source |
| `go/better.go` | Public API |
| `go/flow.go` | FlowTrace, FlowHandle |
| `go/step.go` | StepTrace, StepHandle |
| `go/renderer.go` | ConsoleRenderer, JSONRenderer |
| `go/serializer.go` | Safe serialization |
| `go/noop.go` | NoOp singletons |
| `go/better_test.go` | Go test suite |
| `go.mod` | Go module definition |
| `README.md` | Go-specific documentation |

### 7.2 Go API Design

```go
package main

import (
    "github.com/0xmilord/better-logger/go"
)

func main() {
    // Drop-in for fmt.Println
    better.Log("User created", map[string]interface{}{
        "email": "test@example.com",
    })
    better.Log.Warn("Slow query", map[string]interface{}{
        "duration": 250,
    })
    better.Log.Error("Database connection failed", err)

    // Explicit flows
    flow := better.Flow("user-onboarding", better.Tags("auth"))
    flow.SetContext(map[string]interface{}{"userId": "abc"})

    step := flow.Step("create-user", map[string]interface{}{"email": "test@example.com"})
    createUser(email)
    step.Success()

    flow.Success()
}
```

### 7.3 Tasks

- [ ] Create Go module structure
- [ ] Implement FlowTrace, StepTrace as structs
- [ ] Implement FlowHandle with step/child/success/fail
- [ ] Implement ConsoleRenderer with ANSI colors
- [ ] Implement JSONRenderer with schema validation
- [ ] Implement safe serialization
- [ ] Implement better.Log() with auto-flow
- [ ] Implement better.Flow() for explicit flows
- [ ] Write comprehensive test suite
- [ ] Publish to pkg.go.dev
- [ ] Create examples
- [ ] Document Go-specific patterns (goroutines, context)

### 7.4 Acceptance Criteria

- [ ] Go API idiomatic for Go while matching JS behavior
- [ ] JSON output matches JS output exactly
- [ ] 100% test coverage
- [ ] Published to pkg.go.dev
- [ ] Examples work with Go 1.21+
- [ ] Zero dependencies
- [ ] Goroutine-safe (concurrent flow creation works)

---

## 8. Phase V4f: Rust Port (@better-logger/rs)

**Objective**: Port better-logger to Rust with identical API and JSON output.

### 8.1 Deliverables

| Artifact | Description |
|----------|-------------|
| `rust/` | Rust crate source |
| `rust/src/lib.rs` | Public API |
| `rust/src/flow.rs` | FlowTrace, FlowHandle |
| `rust/src/step.rs` | StepTrace, StepHandle |
| `rust/src/renderer.rs` | ConsoleRenderer, JSONRenderer |
| `rust/src/serializer.rs` | Safe serialization |
| `rust/src/noop.rs` | NoOp singletons |
| `rust/tests/` | Rust test suite |
| `rust/Cargo.toml` | Crate configuration |
| `rust/README.md` | Rust-specific documentation |

### 8.2 Rust API Design

```rust
use better_logger::better;

fn main() {
    // Drop-in for println!
    better::log("User created", serde_json::json!({
        "email": "test@example.com"
    }));
    better::log::warn("Slow query", serde_json::json!({
        "duration": 250
    }));
    better::log::error("Database connection failed", &error);

    // Explicit flows
    let flow = better::flow("user-onboarding")
        .tags(&["auth"])
        .context("userId", "abc");

    let step = flow.step("create-user", serde_json::json!({
        "email": "test@example.com"
    }));
    create_user(email).await;
    step.success();

    flow.success();
}
```

### 8.3 Tasks

- [ ] Create Rust crate structure
- [ ] Implement FlowTrace, StepTrace as structs
- [ ] Implement FlowHandle with step/child/success/fail
- [ ] Implement ConsoleRenderer with ANSI colors
- [ ] Implement JSONRenderer with schema validation
- [ ] Implement safe serialization
- [ ] Implement better::log() with auto-flow
- [ ] Implement better::flow() for explicit flows
- [ ] Write comprehensive test suite
- [ ] Publish to crates.io
- [ ] Create examples
- [ ] Document Rust-specific patterns (async, Send/Sync, lifetimes)

### 8.4 Acceptance Criteria

- [ ] Rust API idiomatic for Rust while matching JS behavior
- [ ] JSON output matches JS output exactly
- [ ] 100% test coverage
- [ ] Published to crates.io
- [ ] Examples work with Rust 1.75+
- [ ] Zero dependencies (except serde/serde_json for serialization)
- [ ] Thread-safe (Send + Sync for FlowHandle)
- <1ms overhead per step creation/completion

---

## 9. Phase V4g: Flow Viewer CLI

**Objective**: Create a CLI tool that can read and render flow traces from any language.

### 9.1 Deliverables

| Artifact | Description |
|----------|-------------|
| `cli/` | CLI tool source |
| `cli/src/main.rs` | CLI entry point (Rust for performance) |
| `cli/src/render.rs` | Terminal rendering |
| `cli/src/validate.rs` | Schema validation |
| `cli/Cargo.toml` | Crate configuration |
| `docs/CLI.md` | CLI documentation |

### 9.2 CLI Usage

```bash
# Render a flow trace from stdin
echo '{"version":1,"flow":{...}}' | flowlog view

# Render from file
flowlog view trace.json

# Render with filtering
flowlog view trace.json --status error
flowlog view trace.json --tag auth
flowlog view trace.json --min-duration 100ms

# Compare two traces
flowlog diff trace1.json trace2.json

# Validate trace against schema
flowlog validate trace.json
```

### 9.3 Tasks

- [ ] Create CLI tool in Rust
- [ ] Implement `flowlog view` command
- [ ] Implement `flowlog validate` command
- [ ] Implement `flowlog diff` command
- [ ] Add filtering by status, tags, duration
- [ ] Add color output with pagination
- [ ] Publish to crates.io
- [ ] Document CLI usage
- [ ] Create examples for each command

### 9.4 Acceptance Criteria

- [ ] CLI renders flow traces from JS, Python, Go, Rust
- [ ] Schema validation works on all traces
- [ ] Diff command shows differences between two traces
- [ ] Filtering works correctly
- [ ] Published to crates.io
- [ ] Zero dependencies except schema validation
- <10ms startup time

---

## 10. Phase V4h: Cross-Language Tests

**Objective**: Verify all languages produce identical output for the same inputs.

### 10.1 Deliverables

| Artifact | Description |
|----------|-------------|
| `cross-tests/` | Cross-language test suite |
| `cross-tests/fixtures/` | Input data and expected output |
| `cross-tests/run.sh` | Test runner script |
| `docs/CROSS-LANGUAGE.md` | Cross-language compatibility documentation |

### 10.2 Test Strategy

```
For each test case:
  1. Run test in JavaScript → capture output
  2. Run test in Python → capture output
  3. Run test in Go → capture output
  4. Run test in Rust → capture output
  5. Compare all outputs — must be identical
  6. Validate all outputs against schema
```

### 10.3 Tasks

- [ ] Create test fixtures with input data and expected output
- [ ] Create test runner that executes tests in all languages
- [ ] Add comparison logic to detect differences
- [ ] Add schema validation for all outputs
- [ ] Create CI workflow to run cross-tests on every commit
- [ ] Document any language-specific differences (and why they exist)

### 10.4 Acceptance Criteria

- [ ] All cross-tests pass (identical output across languages)
- [ ] Schema validation passes for all outputs
- [ ] CI workflow runs on every commit to any language repo
- [ ] Differences are documented and justified

---

## 11. Release Strategy

### 11.1 Versioning

Each language has independent versioning, but shares the same schema version:

| Language | Package | Initial Version | Schema Version |
|----------|---------|-----------------|----------------|
| JavaScript | `@better-logger/core` | 0.9.0 | v1.0.0 |
| Python | `pybetter` | 0.1.0 | v1.0.0 |
| Go | `github.com/0xmilord/better-logger/go` | v0.1.0 | v1.0.0 |
| Rust | `better-logger` | 0.1.0 | v1.0.0 |
| CLI | `flowlog` | 0.1.0 | v1.0.0 |

### 11.2 Release Order

1. **V4a** (Schema) — Lock schema first, everything else depends on it
2. **V4b** (Browser) — Prove JS works everywhere
3. **V4c** (Simplify) — Clean up JS API before ports
4. **V4d** (Python) — First port, learn from it
5. **V4e** (Go) — Second port, apply lessons
6. **V4f** (Rust) — Third port, apply lessons
7. **V4g** (CLI) — Tooling to view traces from any language
8. **V4h** (Cross-tests) — Verify everything works together

### 11.3 Risk Mitigation

| Risk | Mitigation |
|------|-----------|
| Schema changes break ports | Schema versioning with backward compatibility guarantees |
| Language ports diverge | Cross-language tests catch differences |
| Maintenance burden | Each port has independent release cycle |
| Bundle size grows | Dead code elimination, tree-shaking support |
| Performance degrades | Performance benchmarks in CI |

---

## 12. Success Metrics

| Metric | Target | Measurement |
|--------|--------|-------------|
| Cross-language tests pass | 100% | Automated CI |
| Schema compliance | 100% | JSON Schema validation |
| Python package downloads | 1,000/week | PyPI stats |
| Go package downloads | 500/week | pkg.go.dev stats |
| Rust crate downloads | 500/week | crates.io stats |
| CLI tool stars | 50+ | GitHub stars |
| Issues resolved | 90% within 48h | GitHub issues |
| Community renderers | 3+ | Community contributions |

---

## 13. What's NOT in V4

| Feature | Reason |
|---------|--------|
| Browser DevTools extension | V5 — Need user base first |
| Timeline UI | V5 — Need visual design work |
| Log aggregation | Against product vision |
| Transport layers | Zero-config philosophy |
| Framework integrations | Opt-in adapters, not core |

---

## 14. V4 → V5+ Roadmap

```
V4: Cross-Language Standard
  ↓
V5: Visual Timeline (Browser DevTools, Timeline UI)
  ↓
V6: Framework Adapters (FastAPI, Gin, Actix, Express)
  ↓
V7: Production Features (sampling, filtering, export)
```

---

*Document Version: 1.0 | Created: 2026-04-04 | Status: Draft*
