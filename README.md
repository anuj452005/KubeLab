# KubeLab

**Learn Kubernetes and GKE production engineering by breaking systems safely.**

KubeLab is an interactive, browser-based SRE learning platform. Instead of only reading about reconciliation, readiness, routing, rollouts, or regional failover, you change a simulated production system, inspect the result, and guide it back to a healthy state.

Every scenario runs locally in the browser with a deterministic simulator. No Kubernetes cluster, Google Cloud account, API key, or backend service is required.

**[Open the live app on Vercel →](https://kubelab-anujtr455.vercel.app)**

## Watch the product tour

![Animated KubeLab product tour](docs/assets/kubelab-demo.gif)

The 21-second high-resolution preview plays directly in this README. **[Download the narrated MP4](https://github.com/anuj452005/KubeLab/raw/4dd6079/docs/assets/kubelab-demo.mp4)** for the full 65-second walkthrough with voice narration.

The tour covers Pod crash recovery, rolling updates and rollback, Cloud NAT troubleshooting, and regional disaster recovery. Captions are included, and the voice-over was generated with ElevenLabs.

## What you can learn

- **Kubernetes fundamentals:** Linux and networking primitives, containers, Pods, probes, Deployments, Services, scheduling, and rolling updates.
- **Production operations:** node failures, capacity pressure, observability, incident response, reliability, and security.
- **GKE production engineering:** HTTPS load balancing, managed certificates, Cloud Armor, private nodes, Cloud NAT, Workload Identity, IAM, cell-based delivery, and regional disaster recovery.
- **Evidence-driven debugging:** compare desired and observed state, follow controller events, inspect endpoints with `kubectl`-style output, and watch readiness metrics change.

## Interactive labs

### Kubernetes core

| Lab | What you practice |
| --- | --- |
| Pod lifecycle | Crash a container and follow Pending, ContainerCreating, readiness, and endpoint restoration. |
| Deployments | Delete a Pod and watch reconciliation create and schedule its replacement. |
| Services and endpoints | Change selectors and readiness to see how endpoint membership affects routing. |
| Scaling and capacity | Exceed node CPU capacity, observe unschedulable Pods, and recover safely. |
| Rolling updates | Deploy a new version, follow surge and readiness behavior, and roll back. |
| Node failure | Watch heartbeat loss, Unknown Pods, eviction, replacement, and planned drains. |
| Troubleshooting | Separate application HTTP failures from readiness and Service routing failures. |

### GKE production

| Lab | What you practice |
| --- | --- |
| Request path and certificates | Trace requests through DNS, HTTPS load balancing, Cloud Armor, CDN, Ingress, and backends. |
| Private networking and Cloud NAT | Diagnose outbound timeouts caused by missing primary or secondary range mappings. |
| Workload Identity | Distinguish a 401 identity failure from a 403 IAM authorization failure without service-account keys. |
| Cells and progressive delivery | Route accounts consistently and advance releases across isolated production cells. |
| Regional disaster recovery | Declare a regional outage, verify dependencies, start standby compute, and shift traffic. |
| Cluster operations | Apply node-failure and maintenance concepts in a GKE operations scenario. |

## Learning experience

- **Action-driven tutorials:** every lab has its own guided sequence. Steps advance only after the required action, not merely because the simulator reaches a matching state.
- **Control and evidence spotlights:** the required control is highlighted separately from the object, event, metric, packet hop, or status you should inspect.
- **Review navigation:** use Back and Next to revisit instructions without accidentally advancing the scenario.
- **Live guidance:** each lab explains what is happening, why it matters, and what to do next.
- **Interactive workbench:** switch between controller events, `kubectl`-style terminal output, and live readiness/endpoint metrics.
- **Responsive lab library:** search all lessons, see the active lab, and collapse or reopen the sidebar on desktop and mobile.
- **Keyboard-accessible controls:** tutorial, navigation, and sidebar controls support keyboard interaction, focus management, and Escape where appropriate.
- **Local progress:** completed lessons are saved in browser storage on the current device.

## Getting started

### Prerequisites

- Node.js 20 or newer
- npm 10 or newer

### Install and run

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite, normally **http://localhost:5173**.

### Production build

```bash
npm run build
npm run preview
```

The static production output is generated in `dist/` and can be hosted on any static-site provider.

## Deploy to Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fanuj452005%2FKubeLab)

The repository includes `vercel.json` with Vite's build command, `dist` output, and SPA fallback routing. No environment variables or backend services are required.

To deploy with the Vercel CLI:

```bash
npx vercel@latest --yes
npx vercel@latest --prod
```

After importing the GitHub repository into Vercel, subsequent pushes to `main` can deploy automatically.

## Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server. |
| `npm test` | Run the complete Vitest and Testing Library suite once. |
| `npm run test:watch` | Run tests in watch mode during development. |
| `npm run build` | Type-check the project and create a production build. |
| `npm run preview` | Serve the production build locally. |

## How the simulator works

KubeLab models **desired state**, **observed state**, and the transitions between them.

- Use **Step** to advance one deterministic reconciliation or recovery transition at a time.
- Use **Run** to advance automatically until the system becomes stable.
- Use **Reset** to restore the active scenario to its initial state.
- Trigger failures and configuration changes from the experiment controls.
- Inspect the object graph, event log, endpoint count, terminal output, and metrics for evidence.

The simulator intentionally simplifies real infrastructure so individual concepts remain visible and reproducible. It does not create cloud resources or replace testing on a real cluster.

## Technology

- React 19
- TypeScript
- Vite
- Vitest and Testing Library
- Lucide React icons
- Browser-local persistence; no application backend

## Project structure

```text
src/
├── components/          # Labs, tutorials, navigation, workbench, and guidance
├── data/                # Curriculum, lessons, and lab objectives
├── simulation/          # Deterministic Kubernetes and GKE scenario engines
├── state/               # Learning-progress persistence helpers
├── test/                # Shared test setup
├── App.tsx              # Application navigation and progress state
├── main.tsx             # React entry point
└── styles.css           # Responsive interface and spotlight styles
```

## Verification

```bash
npm test
npm run build
npm audit
```

The test suite covers reconciliation and recovery engines, navigation, sidebar accessibility, guided actions, complete tutorial flows, and regressions that previously allowed tutorial steps to skip or overlap controls.

## Contributing

1. Create a focused branch.
2. Keep scenarios deterministic and reproducible.
3. Add or update tests for behavior and tutorial changes.
4. Verify desktop and mobile layouts when changing the interface.
5. Run `npm test` and `npm run build` before submitting changes.
