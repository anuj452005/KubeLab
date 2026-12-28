export type LabKind =
  | 'pods'
  | 'deployments'
  | 'services'
  | 'scaling'
  | 'rollout'
  | 'nodes'
  | 'troubleshooting'
  | 'gke-traffic'
  | 'gke-nat'
  | 'gke-identity'
  | 'gke-cells'
  | 'gke-dr'
  | 'gke-ops';

export type LessonLevel = 'Foundation' | 'Core' | 'Advanced' | 'Production';

export interface Lesson {
  id: string;
  title: string;
  shortTitle: string;
  moduleId: string;
  level: LessonLevel;
  minutes: number;
  summary: string;
  explanation: string;
  sre: string;
  lab: LabKind;
  objectives: string[];
}

export interface CurriculumModule {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  description: string;
  accent: string;
}

export interface LabGuide {
  title: string;
  eyebrow: string;
  explanation: string[];
  sre: string;
  yaml: string;
  objectives: string[];
  prediction: string;
  source?: { label: string; url: string };
}

export const modules: CurriculumModule[] = [
  {
    id: 'foundations',
    number: '01',
    title: 'Build the mental model',
    subtitle: 'Linux, networking & containers',
    description: 'Understand what Kubernetes automates before asking it to automate anything.',
    accent: '#a3e635',
  },
  {
    id: 'core',
    number: '02',
    title: 'Speak Kubernetes fluently',
    subtitle: 'Workloads, networking & reconciliation',
    description: 'Learn the objects and controllers you will use every day as an SRE.',
    accent: '#5eead4',
  },
  {
    id: 'production',
    number: '03',
    title: 'Operate with evidence',
    subtitle: 'Observe, troubleshoot & protect',
    description: 'Move from “it works” to measurable reliability and repeatable incident response.',
    accent: '#fbbf24',
  },
  {
    id: 'gke',
    number: '04',
    title: 'Run production on GKE',
    subtitle: 'Cloud networking, delivery & disaster recovery',
    description: 'Follow a request through real production layers, then break each layer safely.',
    accent: '#7dd3fc',
  },
];

export const lessons: Lesson[] = [
  {
    id: 'linux', title: 'Linux: processes, namespaces & cgroups', shortTitle: 'Linux primitives', moduleId: 'foundations', level: 'Foundation', minutes: 18, lab: 'pods',
    summary: 'See why a container is an isolated process tree, not a lightweight virtual machine.',
    explanation: 'Containers share the host kernel. Namespaces limit what a process can see; cgroups limit the CPU, memory, and other resources it can use.',
    sre: 'Pod failures often become Linux problems: OOM kills, CPU throttling, filesystem permissions, and DNS behavior.',
    objectives: ['Distinguish isolation from resource limits', 'Relate a container to a Linux process', 'Explain why host kernel version matters'],
  },
  {
    id: 'networking', title: 'Networking: IP, DNS, ports & packets', shortTitle: 'Networking essentials', moduleId: 'foundations', level: 'Foundation', minutes: 24, lab: 'services',
    summary: 'Follow a request from hostname lookup to a ready application endpoint.',
    explanation: 'A request involves separate steps: DNS resolution, TCP connection, TLS negotiation, and HTTP handling. A working Service name only proves the first step.',
    sre: 'Debug each step separately so you can tell a DNS error from a refused connection, timeout, TLS failure, or application error.',
    objectives: ['Trace DNS separately from TCP and HTTP', 'Explain virtual IPs and endpoints', 'Identify where a timeout differs from a 502'],
  },
  {
    id: 'containers', title: 'Containers: images, filesystems & immutability', shortTitle: 'Containers in detail', moduleId: 'foundations', level: 'Foundation', minutes: 20, lab: 'pods',
    summary: 'Understand image layers, running containers, writable state, and why restarts lose local files.',
    explanation: 'An image is an immutable filesystem and process specification. A container adds a writable layer, which is discarded when that container is replaced.',
    sre: 'Keep durable data in volumes or external services, and send logs to stdout/stderr instead of relying on container files.',
    objectives: ['Differentiate an image from a container', 'Predict what a restart discards', 'Choose external state for durable data'],
  },
  {
    id: 'pods', title: 'Pods: lifecycle, probes & restart policy', shortTitle: 'Pods & probes', moduleId: 'core', level: 'Core', minutes: 25, lab: 'pods',
    summary: 'Watch a Pod move through scheduling, readiness, failure, and restart.',
    explanation: 'Running only means the container started. Ready means the readiness probe passed, which is what allows Service traffic.',
    sre: 'Use readiness for traffic, liveness for restart, and startup probes for slow boot; check events and restart counts before changing them.',
    objectives: ['Read Pod phase and conditions independently', 'Use readiness to stop premature traffic', 'Explain restart versus replacement'],
  },
  {
    id: 'deployments', title: 'Deployments & self-healing reconciliation', shortTitle: 'Deployments', moduleId: 'core', level: 'Core', minutes: 22, lab: 'deployments',
    summary: 'Change desired replicas, delete a Pod, and watch the controller close the gap.',
    explanation: 'A Deployment manages ReplicaSets, and a ReplicaSet maintains the desired number of Pods. Deleting a Pod changes observed state, so the controller creates a replacement.',
    sre: 'Self-healing restores Pod count, not application health. Readiness, capacity, and dependencies still determine whether users recover.',
    objectives: ['Describe the reconciliation loop', 'Differentiate Deployment and ReplicaSet roles', 'Test self-healing without changing desired state'],
  },
  {
    id: 'services', title: 'Services, selectors & endpoint routing', shortTitle: 'Services & endpoints', moduleId: 'core', level: 'Core', minutes: 26, lab: 'services',
    summary: 'Change selectors and readiness to see exactly when a Service loses endpoints.',
    explanation: 'A Service selects Pods by label. EndpointSliceController includes only ready matching endpoints, so a Service can exist with zero usable backends.',
    sre: 'For a 502, compare the Service selector, Pod labels, readiness, and EndpointSlices before investigating application code.',
    objectives: ['Explain selector-to-EndpointSlice flow', 'Remove an endpoint without deleting a Pod', 'Diagnose a zero-endpoint Service'],
  },
  {
    id: 'scaling', title: 'Scaling, requests & node capacity', shortTitle: 'Scaling & capacity', moduleId: 'core', level: 'Core', minutes: 24, lab: 'scaling',
    summary: 'Scale beyond available CPU and learn why replicas can remain Pending.',
    explanation: 'The scheduler uses resource requests to decide whether a Pod fits. Pods that cannot be placed stay Pending; they do not slow down existing workloads by sharing their CPU.',
    sre: 'Use requests for placement and limits for runtime enforcement. Check Pending events and downstream capacity before adding replicas.',
    objectives: ['Use requests to predict placement', 'Read Pending scheduling events', 'Explain why autoscaling needs multiple signals'],
  },
  {
    id: 'rollouts', title: 'Rolling updates, surge & rollback', shortTitle: 'Rolling updates', moduleId: 'core', level: 'Core', minutes: 30, lab: 'rollout',
    summary: 'Step through two ReplicaSets and control availability with maxSurge and maxUnavailable.',
    explanation: 'Rolling updates scale up a new ReplicaSet while scaling down the old one. maxSurge controls extra Pods; maxUnavailable limits unavailable desired Pods.',
    sre: 'Readiness gates rollout progress. Rollback restores the Pod template, but cannot reverse a database migration.',
    objectives: ['Calculate rollout capacity', 'Read old and new ReplicaSet counts', 'Explain rollback limits with stateful changes'],
  },
  {
    id: 'nodes', title: 'Node failure, cordon, drain & eviction', shortTitle: 'Node failure', moduleId: 'core', level: 'Core', minutes: 28, lab: 'nodes',
    summary: 'Compare an unplanned node outage with a controlled maintenance drain.',
    explanation: 'Cordon blocks new scheduling; drain evicts existing Pods for maintenance. An unexpected outage first makes Pods Unknown, then triggers eviction after configured timeouts.',
    sre: 'PodDisruptionBudgets constrain voluntary disruptions, not crashes. Keep enough spare capacity for evicted workloads.',
    objectives: ['Contrast cordon and drain', 'Explain the node grace period', 'Understand PDB scope and spare capacity'],
  },
  {
    id: 'observability', title: 'Metrics, logs, events & traces', shortTitle: 'Observability', moduleId: 'production', level: 'Advanced', minutes: 30, lab: 'troubleshooting',
    summary: 'Use different evidence types to locate an incident instead of staring at one dashboard.',
    explanation: 'Metrics show trends, logs record application events, Kubernetes events record control-plane actions, and traces follow work across services. Use them together.',
    sre: 'Start with user impact, then correlate deployments, golden signals, object events, and request traces.',
    objectives: ['Choose the right evidence type', 'Correlate a deploy with user impact', 'Avoid treating a green uptime check as full health'],
  },
  {
    id: 'troubleshooting', title: 'A repeatable Kubernetes debugging loop', shortTitle: 'Troubleshooting', moduleId: 'production', level: 'Advanced', minutes: 32, lab: 'troubleshooting',
    summary: 'Work from symptom to scope, object state, events, logs, and a verified fix.',
    explanation: 'Scope the symptom, inspect desired and observed state, then check endpoints, events, and logs. Change one variable and verify the user journey.',
    sre: 'Random restarts destroy evidence. A fix is complete only when it explains the evidence and users recover.',
    objectives: ['Localize before changing configuration', 'Use events and logs for different facts', 'Verify recovery at the user journey'],
  },
  {
    id: 'reliability', title: 'Reliability: SLOs, probes & disruption budgets', shortTitle: 'Reliability engineering', moduleId: 'production', level: 'Advanced', minutes: 28, lab: 'nodes',
    summary: 'Connect object configuration to user-level reliability and error-budget decisions.',
    explanation: 'Redundancy, probes, and disruption budgets support availability, but the SLO measures the user result. Replica count alone says nothing about correctness.',
    sre: 'Use error budgets to prioritize work and PDBs for planned maintenance, while treating readiness as a traffic signal.',
    objectives: ['Link readiness to user availability', 'Use PDBs for maintenance', 'Avoid using replica count as an SLO'],
  },
  {
    id: 'security', title: 'Security: RBAC, IAM & workload identity', shortTitle: 'Security & identity', moduleId: 'production', level: 'Advanced', minutes: 30, lab: 'gke-identity',
    summary: 'Separate Kubernetes API authorization from a Pod calling a cloud API.',
    explanation: 'Kubernetes RBAC authorizes Kubernetes API actions; cloud IAM authorizes cloud API actions. Workload Identity connects a Kubernetes ServiceAccount to a GCP service account.',
    sre: 'Use short-lived federated credentials and diagnose authentication (401) separately from authorization (403).',
    objectives: ['Distinguish RBAC from cloud IAM', 'Trace ServiceAccount federation', 'Diagnose 401 separately from 403'],
  },
  {
    id: 'gke-architecture', title: 'GKE production request path', shortTitle: 'GKE architecture', moduleId: 'gke', level: 'Production', minutes: 32, lab: 'gke-traffic',
    summary: 'Follow DNS, HTTPS load balancing, WAF/CDN, ingress, account routing, Services, and Pods.',
    explanation: 'Production traffic crosses cloud and Kubernetes layers before reaching an application. DNS, load balancing, edge policy, ingress, and endpoints can each fail independently.',
    sre: 'Map the response and latency to a layer before restarting Pods; many production failures begin outside the cluster.',
    objectives: ['Draw the complete request path', 'Assign ownership to each layer', 'Localize failures by response evidence'],
  },
  {
    id: 'gke-certificates', title: 'HTTPS load balancers & managed certificates', shortTitle: 'LB & certificates', moduleId: 'gke', level: 'Production', minutes: 24, lab: 'gke-traffic',
    summary: 'Provision certificates, terminate TLS, and diagnose unhealthy backends.',
    explanation: 'GKE Ingress or Gateway turns Kubernetes configuration into Cloud Load Balancing resources. The target proxy presents a managed certificate and terminates TLS before backend routing.',
    sre: 'Check certificate state separately from backend health. TLS failures and 502s have different causes.',
    objectives: ['Explain managed-certificate prerequisites', 'Locate TLS termination', 'Distinguish TLS failure from backend health'],
  },
  {
    id: 'gke-nat', title: 'Private nodes, Cloud NAT & outbound access', shortTitle: 'Cloud NAT & egress', moduleId: 'gke', level: 'Production', minutes: 28, lab: 'gke-nat',
    summary: 'Give private workloads outbound access without exposing inbound node addresses.',
    explanation: 'Private nodes have no external IP, so general internet egress needs Cloud NAT. Include the primary node subnet and secondary Pod range; Private Google Access is only for Google APIs.',
    sre: 'When one workload cannot reach an external API, inspect source ranges, NAT mappings, and port allocation before adding retries.',
    objectives: ['Explain why private nodes need NAT', 'Include secondary Pod ranges', 'Differentiate NAT from Private Google Access'],
  },
  {
    id: 'gke-identity', title: 'GKE Workload Identity & Secret Manager', shortTitle: 'Workload Identity', moduleId: 'gke', level: 'Production', minutes: 24, lab: 'gke-identity',
    summary: 'Call Google APIs using federated, short-lived identity instead of mounted static keys.',
    explanation: 'Workload Identity maps a Kubernetes ServiceAccount to a GCP service account for short-lived credentials. IAM then decides whether the API operation is allowed.',
    sre: 'Do not mount service-account JSON keys. Treat trust configuration and IAM role changes as production changes.',
    objectives: ['Trace KSA-to-GSA federation', 'Test missing IAM permissions', 'Avoid static service-account keys'],
  },
  {
    id: 'gke-cells', title: 'Cell-based production & staged releases', shortTitle: 'Cells & delivery', moduleId: 'gke', level: 'Production', minutes: 30, lab: 'gke-cells',
    summary: 'Route accounts into Prod1–3 and limit release blast radius with staged rollout.',
    explanation: 'Cell-based architectures route accounts into isolated production cells. Releasing to one cell at a time limits customer exposure to a bad version.',
    sre: 'Cell isolation needs stable routing, independent capacity, and health gates. Shared data dependencies can still widen the blast radius.',
    objectives: ['Explain account-aware cell routing', 'Compare staged and global rollout', 'Measure release blast radius'],
  },
  {
    id: 'gke-dr', title: 'Regional failover: compute, traffic & data', shortTitle: 'Regional DR', moduleId: 'gke', level: 'Production', minutes: 34, lab: 'gke-dr',
    summary: 'Scale a standby region and learn why traffic failover is only one part of recovery.',
    explanation: 'A primary region serves production while a standby region starts with zero Pods. Recovery must cover data readiness, compute scaling, and traffic movement.',
    sre: 'Test RTO and RPO together. Healthy standby Pods do not prove that data or dependent services are ready.',
    objectives: ['Sequence detection, capacity, and traffic changes', 'Differentiate RTO from RPO', 'Identify dependencies beyond compute'],
  },
  {
    id: 'gke-ops', title: 'GKE operations: upgrades, nodes & observability', shortTitle: 'Cluster operations', moduleId: 'gke', level: 'Production', minutes: 30, lab: 'gke-ops',
    summary: 'Coordinate node pools, upgrades, disruption budgets, logs, metrics, and release windows.',
    explanation: 'Node-pool changes need capacity, PodDisruptionBudgets, and workload health checks. Control-plane and node upgrades are related but different operational events.',
    sre: 'Treat upgrades as production changes with an owner, canary, rollback criteria, and user-level verification.',
    objectives: ['Plan node-pool upgrades around PDBs', 'Keep spare zonal capacity', 'Correlate cloud and workload telemetry'],
  },
];

export const labGuides: Record<LabKind, LabGuide> = {
  pods: {
    title: 'Pod lifecycle laboratory', eyebrow: 'LAB 01 · WORKLOAD BASICS',
    explanation: ['Scheduling, container creation, and readiness are separate states. Deleting a Pod is different from restarting its container.'],
    sre: 'Use Pod events to distinguish scheduling, image, probe, and runtime failures. Restart count is evidence, not a diagnosis.',
    yaml: 'apiVersion: v1\nkind: Pod\nmetadata:\n  name: api\nspec:\n  containers:\n    - name: api\n      image: api:1.0.0\n      readinessProbe:\n        httpGet:\n          path: /ready\n          port: 8080\n      livenessProbe:\n        httpGet:\n          path: /healthz\n          port: 8080',
    objectives: ['Schedule and make a Pod ready', 'Crash and restart a container', 'Compare running with ready'],
    prediction: 'If a container crashes but its Pod remains on the node, which component restarts it—and does the Pod IP have to change?',
  },
  deployments: {
    title: 'Self-healing deployment laboratory', eyebrow: 'LAB 02 · RECONCILIATION',
    explanation: ['Watch desired and ready counts independently. A replacement keeps the Deployment’s desired state but receives a new Pod identity.'],
    sre: 'During incidents, check both desired and ready counts. Self-healing replaces missing Pods, but cannot fix a bad image or an overloaded dependency.',
    yaml: 'apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: api\nspec:\n  replicas: 3\n  selector:\n    matchLabels:\n      app: api\n  template:\n    metadata:\n      labels:\n        app: api\n    spec:\n      containers:\n        - name: api\n          image: api:1.0.0',
    objectives: ['Change desired replica count', 'Delete a running Pod', 'Observe desired state return'],
    prediction: 'Before deleting a Pod: will Kubernetes reduce the Deployment replica count, or create a replacement? Why?',
  },
  services: {
    title: 'Service routing laboratory', eyebrow: 'LAB 03 · CONNECTIVITY',
    explanation: ['Changing readiness alters endpoints without deleting the Pod. Changing the selector can remove every backend immediately.'],
    sre: 'When debugging a 502, compare Service selector, Pod labels, EndpointSlices, readiness, and application health in that order.',
    yaml: 'apiVersion: v1\nkind: Service\nmetadata:\n  name: api\nspec:\n  selector:\n    app: api\n  ports:\n    - port: 80\n      targetPort: 8080',
    objectives: ['Inspect ready endpoints', 'Break and restore selector matching', 'Remove one backend using readiness'],
    prediction: 'The Service and all three Pods still exist, but users receive 502s. Which two object relationships would you inspect first?',
  },
  scaling: {
    title: 'Scaling & capacity laboratory', eyebrow: 'LAB 04 · SCHEDULING',
    explanation: ['A Pod with no feasible node remains Pending. Look for the scheduler’s Insufficient CPU event instead of assuming a crash.'],
    sre: 'Use Pending events and utilization to choose between lowering requests, reducing replicas, or adding node capacity. Autoscaling the application alone cannot create physical capacity.',
    yaml: 'resources:\n  requests:\n    cpu: 250m\n    memory: 256Mi\n  limits:\n    cpu: 500m\n    memory: 512Mi',
    objectives: ['Scale within available capacity', 'Create a Pending scheduling failure', 'Identify the limiting resource'],
    prediction: 'If desired replicas exceed node capacity, do existing Pods share CPU evenly with all desired Pods, or do unscheduled Pods remain Pending?',
  },
  rollout: {
    title: 'Rolling update control room', eyebrow: 'LAB 05 · SAFE DELIVERY',
    explanation: ['Surge and unavailable counts apply to the transition, not normal operation. Old Pods retire only after new capacity is ready.'],
    sre: 'A safe rollout needs enough capacity and meaningful readiness. Rollback changes the Pod template, not external state or database migrations.',
    yaml: 'strategy:\n  type: RollingUpdate\n  rollingUpdate:\n    maxSurge: 1\n    maxUnavailable: 1',
    objectives: ['Start a staged rollout', 'Observe surge and unavailability', 'Roll back before completion'],
    prediction: 'With replicas=3, maxSurge=1, and maxUnavailable=1, what is the largest total Pod count—and the minimum desired available count?',
  },
  nodes: {
    title: 'Node failure & maintenance laboratory', eyebrow: 'LAB 06 · RESILIENCE',
    explanation: ['Unknown is a waiting state, not proof of permanent workload failure. The grace period avoids unnecessary replacement during short partitions.'],
    sre: 'Test whether remaining zones can run the full workload. PDBs help during drains, but spare capacity is what helps during an unexpected node or zone loss.',
    yaml: 'apiVersion: policy/v1\nkind: PodDisruptionBudget\nmetadata:\n  name: api\nspec:\n  minAvailable: 2\n  selector:\n    matchLabels:\n      app: api',
    objectives: ['Detect lost node heartbeats', 'Watch eviction after a grace period', 'Verify recovery on healthy nodes'],
    prediction: 'A node disappears without warning. Why do its Pods not instantly reappear on another node?',
  },
  troubleshooting: {
    title: 'Production incident: checkout degraded', eyebrow: 'LAB 07 · INCIDENT RESPONSE',
    explanation: ['A ready backend can still return an application error. Endpoint health and HTTP correctness must be checked separately.'],
    sre: 'Resist restarting everything. A small, verified hypothesis loop preserves evidence and makes the postmortem useful.',
    yaml: 'kubectl get pods -o wide\nkubectl get endpointslice -l kubernetes.io/service-name=api\nkubectl describe pod api-7f9c6d5b4-x2v9q\nkubectl logs api-7f9c6d5b4-x2v9q --previous',
    objectives: ['Scope the user impact', 'Correlate rollout and readiness', 'Verify recovery after one targeted change'],
    prediction: 'Pods are Running and the Service exists. What evidence can still prove a backend should not receive traffic?',
  },
  'gke-traffic': {
    title: 'GKE request-path laboratory', eyebrow: 'GKE LAB 01 · INGRESS & EDGE',
    explanation: ['The step log stops at the first failing layer. A healthy application cannot compensate for a certificate, edge policy, or routing failure.'],
    sre: 'Use the failing layer to choose the next command or cloud dashboard. Do not restart Pods for a certificate or WAF problem.',
    yaml: 'apiVersion: networking.gke.io/v1\nkind: ManagedCertificate\nmetadata:\n  name: app-cert\nspec:\n  domains:\n    - app.example.com\n---\napiVersion: networking.k8s.io/v1\nkind: Ingress\nmetadata:\n  annotations:\n    networking.gke.io/managed-certificates: app-cert',
    objectives: ['Trace a healthy HTTPS request', 'Break certificate presentation', 'Separate WAF and backend failures'],
    prediction: 'DNS resolves correctly, but the managed certificate is PROVISIONING. Will Kubernetes create more Pods to fix the request?',
    source: { label: 'GKE: secure Ingress traffic', url: 'https://docs.cloud.google.com/kubernetes-engine/docs/how-to/secure-traffic-management' },
  },
  'gke-nat': {
    title: 'Private networking & Cloud NAT laboratory', eyebrow: 'GKE LAB 02 · EGRESS',
    explanation: ['Primary and secondary ranges answer different source-address questions. The packet log shows whether translation occurred before the external call.'],
    sre: 'Check NAT range coverage and port allocation before adding application retries. Retrying a deterministic routing failure only increases load.',
    yaml: '# Cloud NAT must cover the ranges used by your workloads\nnode subnet:        10.10.0.0/20   → primary range\nPod secondary:     10.20.0.0/16   → secondary range\nService secondary: 10.30.0.0/20   → cluster-internal VIPs\n\n# Private Google Access is for Google APIs;\n# Cloud NAT is for general outbound internet access.',
    objectives: ['Remove public node exposure', 'Test missing NAT ranges', 'Restore private outbound connectivity'],
    prediction: 'Nodes can reach the internet, but Pods using secondary IP addresses cannot. Which NAT setting would you inspect?',
    source: { label: 'GKE networking best practices', url: 'https://cloud.google.com/kubernetes-engine/docs/best-practices/networking' },
  },
  'gke-identity': {
    title: 'Workload Identity trust laboratory', eyebrow: 'GKE LAB 03 · KEYLESS ACCESS',
    explanation: ['401 means no usable identity; 403 means the identity was accepted but lacks permission.'],
    sre: 'Prefer short-lived federated credentials over static keys. Scope permissions to one workload and alert on repeated denied calls.',
    yaml: 'apiVersion: v1\nkind: ServiceAccount\nmetadata:\n  name: orders-api\n  namespace: production\n  annotations:\n    iam.gke.io/gcp-service-account: orders-api@project.iam.gserviceaccount.com',
    objectives: ['Call a Google API without a static key', 'Differentiate 401 and 403', 'Restore least-privilege access'],
    prediction: 'The Pod has a valid federated identity but receives 403 from Secret Manager. Is the trust relationship or IAM role the next thing to inspect?',
    source: { label: 'GKE: Workload Identity', url: 'https://cloud.google.com/kubernetes-engine/docs/how-to/workload-identity' },
  },
  'gke-cells': {
    title: 'Cell routing & progressive delivery laboratory', eyebrow: 'GKE LAB 04 · BLAST RADIUS',
    explanation: ['The account-to-cell assignment stays fixed as the release stage changes. Only the cell’s software version changes.'],
    sre: 'Progressive delivery limits exposure only when routing is stable and each cell has independent capacity and meaningful health gates.',
    yaml: 'releaseStage: 0   # Prod1 only\nreleaseStage: 1   # Prod1 + Prod2\nreleaseStage: 2   # Prod1 + Prod2 + Prod3\n\n# Example staged release cadence:\n# Prod1 → Prod2 after validation → Prod3 after soak time.',
    objectives: ['Route an account consistently', 'Advance a staged release', 'Measure affected cell count'],
    prediction: 'If v2.4.0 fails in Prod1 during stage 0, which customers should see it—and which should remain on v2.3.0?',
  },
  'gke-dr': {
    title: 'Regional disaster-recovery exercise', eyebrow: 'GKE LAB 05 · REGIONAL FAILOVER',
    explanation: ['The runbook scales standby compute before moving traffic. Data replication and dependency checks determine whether that traffic can actually be served.'],
    sre: 'Measure the complete user-visible recovery, not just Pod startup. Data freshness and dependency capacity determine whether the new region can actually serve.',
    yaml: 'primaryRegion: us-west1\nfailoverRegion: us-west2\nfailoverInitialPods: 0\n\n# Recovery runbook\n1. Detect and declare the regional incident\n2. Verify replicated data and dependencies\n3. Scale standby workloads\n4. Shift global load-balancer traffic\n5. Verify user journeys and record RTO/RPO',
    objectives: ['Declare a regional outage', 'Scale standby compute', 'Move traffic and evaluate RTO/RPO'],
    prediction: 'The standby region has healthy Pods but three-hour-old data. Is recovery complete? Which objective does that affect?',
  },
  'gke-ops': {
    title: 'GKE operations game day', eyebrow: 'GKE LAB 06 · CLUSTER OPERATIONS',
    explanation: ['Cordon and drain are planned operations. Verify remaining capacity and readiness rather than treating node completion as success.'],
    sre: 'Declare success only after application health returns. “Nodes upgraded” is an infrastructure output, not a user-reliability outcome.',
    yaml: 'upgradePlan:\n  nodePool: general-purpose\n  maxSurge: 1\n  maxUnavailable: 0\nchecks:\n  - spare capacity in every zone\n  - PodDisruptionBudgets installed\n  - alerts and rollback owner assigned',
    objectives: ['Prepare a node-pool change', 'Drain without losing availability', 'Verify workload SLOs after operations'],
    prediction: 'A PDB allows one unavailable Pod, but the remaining nodes lack capacity for evicted Pods. What happens during the drain?',
  },
};

export const getLesson = (id: string) => lessons.find((lesson) => lesson.id === id) ?? lessons[3];
export const getModuleLessons = (moduleId: string) => lessons.filter((lesson) => lesson.moduleId === moduleId);
