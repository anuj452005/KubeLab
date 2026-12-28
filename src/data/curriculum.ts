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
    explanation: 'Containers share the host kernel. Namespaces control what a process can see—PIDs, mounts, network interfaces, and more—while cgroups control how much CPU and memory it can use. Kubernetes schedules containers onto Linux nodes; it does not replace these primitives.',
    sre: 'When a container is OOMKilled, throttled, or cannot reach a DNS resolver, the useful debugging evidence often lives below Kubernetes in Linux resource and network behavior.',
    objectives: ['Distinguish isolation from resource limits', 'Relate a container to a Linux process', 'Explain why host kernel version matters'],
  },
  {
    id: 'networking', title: 'Networking: IP, DNS, ports & packets', shortTitle: 'Networking essentials', moduleId: 'foundations', level: 'Foundation', minutes: 24, lab: 'services',
    summary: 'Follow a request from hostname lookup to a ready application endpoint.',
    explanation: 'A client resolves a name, opens a TCP connection to an IP and port, then exchanges application data. Kubernetes adds virtual Service IPs, endpoint lists, and DNS records, but the fundamentals do not change. A working DNS lookup does not prove the backend is healthy.',
    sre: 'Separating name resolution, routing, connection establishment, TLS, and application responses turns “the site is down” into a testable sequence of hypotheses.',
    objectives: ['Trace DNS separately from TCP and HTTP', 'Explain virtual IPs and endpoints', 'Identify where a timeout differs from a 502'],
  },
  {
    id: 'containers', title: 'Containers: images, filesystems & immutability', shortTitle: 'Containers in detail', moduleId: 'foundations', level: 'Foundation', minutes: 20, lab: 'pods',
    summary: 'Understand image layers, running containers, writable state, and why restarts lose local files.',
    explanation: 'An image is an immutable package of filesystem layers and process configuration. A container runs that image with an ephemeral writable layer. Replacing a Pod creates a fresh filesystem, so durable data belongs in a volume or an external data service.',
    sre: 'Immutable containers make rollbacks predictable, but only when logs, uploads, sessions, and database files are not trapped inside the container filesystem.',
    objectives: ['Differentiate an image from a container', 'Predict what a restart discards', 'Choose external state for durable data'],
  },
  {
    id: 'pods', title: 'Pods: lifecycle, probes & restart policy', shortTitle: 'Pods & probes', moduleId: 'core', level: 'Core', minutes: 25, lab: 'pods',
    summary: 'Watch a Pod move through scheduling, readiness, failure, and restart.',
    explanation: 'A Pod is the smallest deployable unit: one or more containers sharing a network namespace and usually volumes. Pending means it is not running yet; Running does not necessarily mean Ready. Readiness controls traffic, liveness controls restart, and startup probes protect slow boot processes.',
    sre: 'Most “Kubernetes restarted my healthy app” reports are probe design problems. SREs tune probes from real startup and dependency behavior, then use restart counts and events as evidence.',
    objectives: ['Read Pod phase and conditions independently', 'Use readiness to stop premature traffic', 'Explain restart versus replacement'],
  },
  {
    id: 'deployments', title: 'Deployments & self-healing reconciliation', shortTitle: 'Deployments', moduleId: 'core', level: 'Core', minutes: 22, lab: 'deployments',
    summary: 'Change desired replicas, delete a Pod, and watch the controller close the gap.',
    explanation: 'A Deployment manages ReplicaSets, which keep a requested number of matching Pods alive. The controller continuously compares desired state with observed state. Deleting a Pod does not change the desired count, so a replacement is created automatically.',
    sre: 'Self-healing restores count, not correctness. SREs still need meaningful readiness, capacity, and telemetry to ensure replacement Pods can actually serve users.',
    objectives: ['Describe the reconciliation loop', 'Differentiate Deployment and ReplicaSet roles', 'Test self-healing without changing desired state'],
  },
  {
    id: 'services', title: 'Services, selectors & endpoint routing', shortTitle: 'Services & endpoints', moduleId: 'core', level: 'Core', minutes: 26, lab: 'services',
    summary: 'Change selectors and readiness to see exactly when a Service loses endpoints.',
    explanation: 'A Service provides a stable virtual IP and DNS name. Its selector finds Pods; ready matching Pods become endpoints. kube-proxy or the dataplane programs packet routing. If labels drift or readiness fails, the Service can exist with zero usable backends.',
    sre: 'During a 502, SREs compare Service selectors, Pod labels, EndpointSlices, and readiness before blaming the application. This quickly separates routing from code failures.',
    objectives: ['Explain selector-to-EndpointSlice flow', 'Remove an endpoint without deleting a Pod', 'Diagnose a zero-endpoint Service'],
  },
  {
    id: 'scaling', title: 'Scaling, requests & node capacity', shortTitle: 'Scaling & capacity', moduleId: 'core', level: 'Core', minutes: 24, lab: 'scaling',
    summary: 'Scale beyond available CPU and learn why replicas can remain Pending.',
    explanation: 'The scheduler places Pods according to resource requests and node allocatable capacity. Limits constrain use after placement; requests influence whether placement is possible. More replicas improve capacity only when nodes can run them and downstream dependencies can absorb the load.',
    sre: 'Capacity work starts with measurement. SREs watch saturation, scheduling failures, throttling, and database limits before treating replica count as a reliability fix.',
    objectives: ['Use requests to predict placement', 'Read Pending scheduling events', 'Explain why autoscaling needs multiple signals'],
  },
  {
    id: 'rollouts', title: 'Rolling updates, surge & rollback', shortTitle: 'Rolling updates', moduleId: 'core', level: 'Core', minutes: 30, lab: 'rollout',
    summary: 'Step through two ReplicaSets and control availability with maxSurge and maxUnavailable.',
    explanation: 'A rolling update creates a new ReplicaSet and gradually scales it up while scaling the old one down. maxSurge allows extra Pods above the desired count; maxUnavailable limits how many desired Pods can be unavailable. Readiness gates further progress.',
    sre: 'Fast rollback restores a previous Pod template, but it cannot undo an incompatible database migration. SREs evaluate application and data compatibility together.',
    objectives: ['Calculate rollout capacity', 'Read old and new ReplicaSet counts', 'Explain rollback limits with stateful changes'],
  },
  {
    id: 'nodes', title: 'Node failure, cordon, drain & eviction', shortTitle: 'Node failure', moduleId: 'core', level: 'Core', minutes: 28, lab: 'nodes',
    summary: 'Compare an unplanned node outage with a controlled maintenance drain.',
    explanation: 'Cordon marks a node unschedulable without touching existing Pods. Drain evicts workloads for maintenance. An unexpected failure instead stops kubelet heartbeats; Pods become Unknown and are evicted after toleration and controller timeouts. PodDisruptionBudgets limit voluntary disruption, not node failures.',
    sre: 'SREs distinguish voluntary from involuntary disruption when writing SLOs and upgrade runbooks. Spare capacity determines whether rescheduled Pods can become ready.',
    objectives: ['Contrast cordon and drain', 'Explain the node grace period', 'Understand PDB scope and spare capacity'],
  },
  {
    id: 'observability', title: 'Metrics, logs, events & traces', shortTitle: 'Observability', moduleId: 'production', level: 'Advanced', minutes: 30, lab: 'troubleshooting',
    summary: 'Use different evidence types to locate an incident instead of staring at one dashboard.',
    explanation: 'Metrics reveal trends and saturation, logs describe discrete application events, Kubernetes events explain control-plane actions, and traces connect work across services. None is sufficient alone. Start with user impact and narrow the failing layer with correlated evidence.',
    sre: 'Good observability shortens diagnosis while controlling cardinality and cost. SREs instrument golden signals and keep deployment markers beside service-level evidence.',
    objectives: ['Choose the right evidence type', 'Correlate a deploy with user impact', 'Avoid treating a green uptime check as full health'],
  },
  {
    id: 'troubleshooting', title: 'A repeatable Kubernetes debugging loop', shortTitle: 'Troubleshooting', moduleId: 'production', level: 'Advanced', minutes: 32, lab: 'troubleshooting',
    summary: 'Work from symptom to scope, object state, events, logs, and a verified fix.',
    explanation: 'Start with the user-visible symptom and blast radius. Check desired state, then Pod conditions, endpoints, events, and logs. Change one hypothesis at a time and verify user recovery. A plausible explanation is not enough; the fix must account for the evidence.',
    sre: 'A consistent loop prevents random restarting from becoming the incident response strategy. SREs document timelines and unresolved contributing factors for the postmortem.',
    objectives: ['Localize before changing configuration', 'Use events and logs for different facts', 'Verify recovery at the user journey'],
  },
  {
    id: 'reliability', title: 'Reliability: SLOs, probes & disruption budgets', shortTitle: 'Reliability engineering', moduleId: 'production', level: 'Advanced', minutes: 28, lab: 'nodes',
    summary: 'Connect object configuration to user-level reliability and error-budget decisions.',
    explanation: 'Redundancy reduces single points of failure; readiness and liveness probes control traffic and restart behavior; PodDisruptionBudgets protect availability during voluntary maintenance. SLOs measure whether these mechanisms preserve the user experience over time.',
    sre: 'An SRE optimizes user outcomes, not object counts. Five unhealthy replicas are less reliable than two healthy ones, and an error budget determines when reliability work takes priority.',
    objectives: ['Link readiness to user availability', 'Use PDBs for maintenance', 'Avoid using replica count as an SLO'],
  },
  {
    id: 'security', title: 'Security: RBAC, IAM & workload identity', shortTitle: 'Security & identity', moduleId: 'production', level: 'Advanced', minutes: 30, lab: 'gke-identity',
    summary: 'Separate Kubernetes API authorization from a Pod calling a cloud API.',
    explanation: 'Kubernetes RBAC controls actions on Kubernetes resources. Cloud IAM controls access to cloud resources. On GKE, Workload Identity lets a Kubernetes ServiceAccount federate to a GCP service account, avoiding long-lived service-account JSON keys.',
    sre: 'SREs minimize standing credentials, scope roles to the workload, and test denied access. Authentication proves identity; authorization decides what that identity may do.',
    objectives: ['Distinguish RBAC from cloud IAM', 'Trace ServiceAccount federation', 'Diagnose 401 separately from 403'],
  },
  {
    id: 'gke-architecture', title: 'GKE production request path', shortTitle: 'GKE architecture', moduleId: 'gke', level: 'Production', minutes: 32, lab: 'gke-traffic',
    summary: 'Follow DNS, HTTPS load balancing, WAF/CDN, ingress, account routing, Services, and Pods.',
    explanation: 'A production request crosses cloud and Kubernetes layers with different owners. Cloud DNS points to a global anycast IP, the HTTPS load balancer terminates TLS, security and caching run at the edge, and ingress selects cluster backends. The application request is only the final step.',
    sre: 'Knowing which layer emitted a response prevents unnecessary Pod restarts. SREs map status codes and latency to DNS, load balancer, edge policy, routing, endpoints, or application behavior.',
    objectives: ['Draw the complete request path', 'Assign ownership to each layer', 'Localize failures by response evidence'],
  },
  {
    id: 'gke-certificates', title: 'HTTPS load balancers & managed certificates', shortTitle: 'LB & certificates', moduleId: 'gke', level: 'Production', minutes: 24, lab: 'gke-traffic',
    summary: 'Provision certificates, terminate TLS, and diagnose unhealthy backends.',
    explanation: 'GKE Ingress or Gateway reconciles Kubernetes configuration into Cloud Load Balancing resources. A Google-managed certificate proves domain ownership after DNS is correctly configured. The target proxy terminates TLS; backend health then determines whether requests reach application endpoints.',
    sre: 'SREs track certificate state and backend health separately. TLS errors, 502s, and timeouts have different causes even when users report them all as “site down.”',
    objectives: ['Explain managed-certificate prerequisites', 'Locate TLS termination', 'Distinguish TLS failure from backend health'],
  },
  {
    id: 'gke-nat', title: 'Private nodes, Cloud NAT & outbound access', shortTitle: 'Cloud NAT & egress', moduleId: 'gke', level: 'Production', minutes: 28, lab: 'gke-nat',
    summary: 'Give private workloads outbound access without exposing inbound node addresses.',
    explanation: 'Private GKE nodes have no external IP. Cloud Router and Cloud NAT provide outbound translation, but the configuration must cover both the primary node subnet and secondary Pod ranges when Pod IPs leave the cluster. Private Google Access serves a different purpose: reaching Google APIs privately.',
    sre: 'Egress outages often appear only in one workload path. SREs inspect source IP ranges, NAT coverage, port allocation, and dropped-allocation logs before changing application retries.',
    objectives: ['Explain why private nodes need NAT', 'Include secondary Pod ranges', 'Differentiate NAT from Private Google Access'],
  },
  {
    id: 'gke-identity', title: 'GKE Workload Identity & Secret Manager', shortTitle: 'Workload Identity', moduleId: 'gke', level: 'Production', minutes: 24, lab: 'gke-identity',
    summary: 'Call Google APIs using federated, short-lived identity instead of mounted static keys.',
    explanation: 'A Kubernetes ServiceAccount maps to a GCP service account through Workload Identity. Google issues short-lived credentials to the workload, and IAM authorizes each operation. Secret Manager can hold application secrets, but identity should be solved without storing a service-account key in that secret store.',
    sre: 'SREs reduce credential leakage and rotation work by using keyless identity. They also keep namespace and ServiceAccount naming changes under change control because they affect trust.',
    objectives: ['Trace KSA-to-GSA federation', 'Test missing IAM permissions', 'Avoid static service-account keys'],
  },
  {
    id: 'gke-cells', title: 'Harness-style cells & staged releases', shortTitle: 'Cells & delivery', moduleId: 'gke', level: 'Production', minutes: 30, lab: 'gke-cells',
    summary: 'Route accounts into Prod1–3 and limit release blast radius with staged rollout.',
    explanation: 'Harness publicly describes three logical production clusters. Accounts are distributed across them, and a Gateway Service routes requests using account identity. Releases reach Prod1 first, Prod2 later, and Prod3 last, reducing the number of customers exposed to a bad release.',
    sre: 'Cell architecture contains failures and makes progressive delivery measurable. SREs still need consistent routing, capacity per cell, and a rollback plan that includes shared data dependencies.',
    objectives: ['Explain account-aware cell routing', 'Compare staged and global rollout', 'Measure release blast radius'],
  },
  {
    id: 'gke-dr', title: 'Regional failover: compute, traffic & data', shortTitle: 'Regional DR', moduleId: 'gke', level: 'Production', minutes: 34, lab: 'gke-dr',
    summary: 'Scale a standby region and learn why traffic failover is only one part of recovery.',
    explanation: 'Harness documents a primary cluster in us-west1 and a failover cluster in us-west2 that initially runs zero Pods. During recovery, standby capacity scales and traffic moves. The documented traffic transition takes roughly 20–25 minutes; persistent services also require appropriate replication and recovery.',
    sre: 'SREs measure RTO and RPO through exercises. A standby cluster without data readiness, DNS changes, dependency capacity, and tested runbooks is not a complete disaster-recovery plan.',
    objectives: ['Sequence detection, capacity, and traffic changes', 'Differentiate RTO from RPO', 'Identify dependencies beyond compute'],
  },
  {
    id: 'gke-ops', title: 'GKE operations: upgrades, nodes & observability', shortTitle: 'Cluster operations', moduleId: 'gke', level: 'Production', minutes: 30, lab: 'gke-ops',
    summary: 'Coordinate node pools, upgrades, disruption budgets, logs, metrics, and release windows.',
    explanation: 'Production operations combine node-pool lifecycle, zonal capacity, workload requests, PodDisruptionBudgets, and observability. Control-plane and node upgrades have different rollout behavior. Cloud Logging and Monitoring should expose both infrastructure symptoms and user-facing service levels.',
    sre: 'SREs treat upgrades as planned production changes with capacity checks, canaries, rollback criteria, and verified workload health—not as a background maintenance checkbox.',
    objectives: ['Plan node-pool upgrades around PDBs', 'Keep spare zonal capacity', 'Correlate cloud and workload telemetry'],
  },
];

export const labGuides: Record<LabKind, LabGuide> = {
  pods: {
    title: 'Pod lifecycle laboratory', eyebrow: 'LAB 01 · WORKLOAD BASICS',
    explanation: ['A Pod wraps one or more containers that share networking and storage. Its phase gives a coarse lifecycle view; conditions and container statuses tell the more useful story.', 'In this lab, scheduling happens before the readiness probe passes. A crash triggers kubelet restart behavior. Deleting the whole Pod is a different operation and requires a controller to replace it.'],
    sre: 'Use Pod events to distinguish scheduling, image, probe, and runtime failures. Restart count is evidence, not a diagnosis.',
    yaml: 'apiVersion: v1\nkind: Pod\nmetadata:\n  name: api\nspec:\n  containers:\n    - name: api\n      image: api:1.0.0\n      readinessProbe:\n        httpGet:\n          path: /ready\n          port: 8080\n      livenessProbe:\n        httpGet:\n          path: /healthz\n          port: 8080',
    objectives: ['Schedule and make a Pod ready', 'Crash and restart a container', 'Compare running with ready'],
    prediction: 'If a container crashes but its Pod remains on the node, which component restarts it—and does the Pod IP have to change?',
  },
  deployments: {
    title: 'Self-healing deployment laboratory', eyebrow: 'LAB 02 · RECONCILIATION',
    explanation: ['The Deployment controller works through ReplicaSets. Your desired replica count is stored in the API; the controller repeatedly compares it with the Pods it can observe.', 'Delete any running Pod. The desired count does not change, so reconciliation creates a replacement, schedules it, and waits for readiness before reporting full availability.'],
    sre: 'During incidents, check both desired and ready counts. Self-healing replaces missing Pods, but cannot fix a bad image or an overloaded dependency.',
    yaml: 'apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: api\nspec:\n  replicas: 3\n  selector:\n    matchLabels:\n      app: api\n  template:\n    metadata:\n      labels:\n        app: api\n    spec:\n      containers:\n        - name: api\n          image: api:1.0.0',
    objectives: ['Change desired replica count', 'Delete a running Pod', 'Observe desired state return'],
    prediction: 'Before deleting a Pod: will Kubernetes reduce the Deployment replica count, or create a replacement? Why?',
  },
  services: {
    title: 'Service routing laboratory', eyebrow: 'LAB 03 · CONNECTIVITY',
    explanation: ['A Service is a stable discovery and routing abstraction, not a proxy process sitting in front of your application. Its selector determines candidate Pods; readiness determines useful endpoints.', 'Change the selector to payments and watch the endpoint set collapse. Restore api, then mark a Pod unready to see traffic redistribute without deleting that Pod.'],
    sre: 'When debugging a 502, compare Service selector, Pod labels, EndpointSlices, readiness, and application health in that order.',
    yaml: 'apiVersion: v1\nkind: Service\nmetadata:\n  name: api\nspec:\n  selector:\n    app: api\n  ports:\n    - port: 80\n      targetPort: 8080',
    objectives: ['Inspect ready endpoints', 'Break and restore selector matching', 'Remove one backend using readiness'],
    prediction: 'The Service and all three Pods still exist, but users receive 502s. Which two object relationships would you inspect first?',
  },
  scaling: {
    title: 'Scaling & capacity laboratory', eyebrow: 'LAB 04 · SCHEDULING',
    explanation: ['Replica count is desired workload. Node allocatable resources determine where that workload can run. Scheduler decisions use resource requests, not the CPU a container happens to consume at that moment.', 'Scale slowly and watch new Pods schedule across zones. Push beyond capacity and Pods remain Pending with an explanation instead of magically slowing every existing workload.'],
    sre: 'Use Pending events and utilization to choose between lowering requests, reducing replicas, or adding node capacity. Autoscaling the application alone cannot create physical capacity.',
    yaml: 'resources:\n  requests:\n    cpu: 250m\n    memory: 256Mi\n  limits:\n    cpu: 500m\n    memory: 512Mi',
    objectives: ['Scale within available capacity', 'Create a Pending scheduling failure', 'Identify the limiting resource'],
    prediction: 'If desired replicas exceed node capacity, do existing Pods share CPU evenly with all desired Pods, or do unscheduled Pods remain Pending?',
  },
  rollout: {
    title: 'Rolling update control room', eyebrow: 'LAB 05 · SAFE DELIVERY',
    explanation: ['Two ReplicaSets coordinate a rolling update. The new one adds target-version Pods; readiness allows the old one to scale down. Surge and unavailability settings control the shape of that transition.', 'Start the rollout and single-step through it. Watch total Pod count and ready count independently. Trigger rollback during the transition to reverse the target template.'],
    sre: 'A safe rollout needs enough capacity and meaningful readiness. Rollback changes the Pod template, not external state or database migrations.',
    yaml: 'strategy:\n  type: RollingUpdate\n  rollingUpdate:\n    maxSurge: 1\n    maxUnavailable: 1',
    objectives: ['Start a staged rollout', 'Observe surge and unavailability', 'Roll back before completion'],
    prediction: 'With replicas=3, maxSurge=1, and maxUnavailable=1, what is the largest total Pod count—and the minimum desired available count?',
  },
  nodes: {
    title: 'Node failure & maintenance laboratory', eyebrow: 'LAB 06 · RESILIENCE',
    explanation: ['Cordon prevents new scheduling. Drain adds controlled eviction for maintenance. A dead node is different: heartbeats stop, Pods become Unknown, and eviction waits for a grace period.', 'Take a node offline and step through detection and rescheduling. Compare that with cordoning and draining a node while watching zone capacity.'],
    sre: 'Test whether remaining zones can run the full workload. PDBs help during drains, but spare capacity is what helps during an unexpected node or zone loss.',
    yaml: 'apiVersion: policy/v1\nkind: PodDisruptionBudget\nmetadata:\n  name: api\nspec:\n  minAvailable: 2\n  selector:\n    matchLabels:\n      app: api',
    objectives: ['Detect lost node heartbeats', 'Watch eviction after a grace period', 'Verify recovery on healthy nodes'],
    prediction: 'A node disappears without warning. Why do its Pods not instantly reappear on another node?',
  },
  troubleshooting: {
    title: 'Production incident: checkout degraded', eyebrow: 'LAB 07 · INCIDENT RESPONSE',
    explanation: ['Users report intermittent 502s immediately after a deployment. The dashboard shows pods running, but one backend is not ready and the Service is still receiving traffic.', 'Work through the evidence: scope user impact, inspect rollout state, compare readiness and endpoints, then read the container event. Restore readiness and verify the request path.'],
    sre: 'Resist restarting everything. A small, verified hypothesis loop preserves evidence and makes the postmortem useful.',
    yaml: 'kubectl get pods -o wide\nkubectl get endpointslice -l kubernetes.io/service-name=api\nkubectl describe pod api-7f9c6d5b4-x2v9q\nkubectl logs api-7f9c6d5b4-x2v9q --previous',
    objectives: ['Scope the user impact', 'Correlate rollout and readiness', 'Verify recovery after one targeted change'],
    prediction: 'Pods are Running and the Service exists. What evidence can still prove a backend should not receive traffic?',
  },
  'gke-traffic': {
    title: 'GKE request-path laboratory', eyebrow: 'GKE LAB 01 · INGRESS & EDGE',
    explanation: ['A request crosses Cloud DNS, the global HTTPS load balancer, Cloud Armor and CDN, NGINX Ingress, account-aware routing, and application endpoints. Each hop can fail independently.', 'Toggle the managed certificate, edge protection, or backend health. Send normal and malicious requests and inspect where the path stops.'],
    sre: 'Use the failing layer to choose the next command or cloud dashboard. Do not restart Pods for a certificate or WAF problem.',
    yaml: 'apiVersion: networking.gke.io/v1\nkind: ManagedCertificate\nmetadata:\n  name: app-cert\nspec:\n  domains:\n    - app.example.com\n---\napiVersion: networking.k8s.io/v1\nkind: Ingress\nmetadata:\n  annotations:\n    networking.gke.io/managed-certificates: app-cert',
    objectives: ['Trace a healthy HTTPS request', 'Break certificate presentation', 'Separate WAF and backend failures'],
    prediction: 'DNS resolves correctly, but the managed certificate is PROVISIONING. Will Kubernetes create more Pods to fix the request?',
    source: { label: 'GKE: secure Ingress traffic', url: 'https://docs.cloud.google.com/kubernetes-engine/docs/how-to/secure-traffic-management' },
  },
  'gke-nat': {
    title: 'Private networking & Cloud NAT laboratory', eyebrow: 'GKE LAB 02 · EGRESS',
    explanation: ['Private nodes improve inbound security by removing external node IPs. Outbound internet traffic now needs a translation path, commonly Cloud NAT through Cloud Router.', 'Toggle primary and secondary range coverage independently. The secondary Pod range is easy to miss and produces workload-specific egress failures.'],
    sre: 'Check NAT range coverage and port allocation before adding application retries. Retrying a deterministic routing failure only increases load.',
    yaml: '# Cloud NAT must cover the ranges used by your workloads\nnode subnet:        10.10.0.0/20   → primary range\nPod secondary:     10.20.0.0/16   → secondary range\nService secondary: 10.30.0.0/20   → cluster-internal VIPs\n\n# Private Google Access is for Google APIs;\n# Cloud NAT is for general outbound internet access.',
    objectives: ['Remove public node exposure', 'Test missing NAT ranges', 'Restore private outbound connectivity'],
    prediction: 'Nodes can reach the internet, but Pods using secondary IP addresses cannot. Which NAT setting would you inspect?',
    source: { label: 'GKE networking best practices', url: 'https://cloud.google.com/kubernetes-engine/docs/best-practices/networking' },
  },
  'gke-identity': {
    title: 'Workload Identity trust laboratory', eyebrow: 'GKE LAB 03 · KEYLESS ACCESS',
    explanation: ['The Kubernetes ServiceAccount establishes workload identity inside the cluster. Workload Identity federates it to a GCP service account, and IAM decides whether the requested Google API operation is allowed.', 'Disable federation to produce a 401, then restore it and remove the IAM role to produce a 403. The different failures show authentication versus authorization.'],
    sre: 'Prefer short-lived federated credentials over static keys. Scope permissions to one workload and alert on repeated denied calls.',
    yaml: 'apiVersion: v1\nkind: ServiceAccount\nmetadata:\n  name: orders-api\n  namespace: production\n  annotations:\n    iam.gke.io/gcp-service-account: orders-api@project.iam.gserviceaccount.com',
    objectives: ['Call a Google API without a static key', 'Differentiate 401 and 403', 'Restore least-privilege access'],
    prediction: 'The Pod has a valid federated identity but receives 403 from Secret Manager. Is the trust relationship or IAM role the next thing to inspect?',
    source: { label: 'Harness: GKE Workload Identity', url: 'https://developer.harness.io/continuous-delivery/use-gitops/gitops-entities/clusters/create-cluster-with-gke-wif' },
  },
  'gke-cells': {
    title: 'Cell routing & progressive delivery laboratory', eyebrow: 'GKE LAB 04 · BLAST RADIUS',
    explanation: ['Harness publicly describes Prod1, Prod2, and Prod3 logical clusters, with account-aware routing through a Gateway Service. A release moves through cells instead of reaching every customer at once.', 'Enter different account IDs to see stable cell assignment. Advance the release stage and compare which accounts change versions and how many cells carry the risk.'],
    sre: 'Progressive delivery limits exposure only when routing is stable and each cell has independent capacity and meaningful health gates.',
    yaml: 'releaseStage: 0   # Prod1 only\nreleaseStage: 1   # Prod1 + Prod2\nreleaseStage: 2   # Prod1 + Prod2 + Prod3\n\n# Harness publicly describes staged releases:\n# Prod1 → Prod2 after about a day → Prod3 after about a week.',
    objectives: ['Route an account consistently', 'Advance a staged release', 'Measure affected cell count'],
    prediction: 'If v2.4.0 fails in Prod1 during stage 0, which customers should see it—and which should remain on v2.3.0?',
    source: { label: 'Harness public SaaS architecture', url: 'https://developer.harness.io/harness-cloud-operations/harness_saas_architecture' },
  },
  'gke-dr': {
    title: 'Regional disaster-recovery exercise', eyebrow: 'GKE LAB 05 · REGIONAL FAILOVER',
    explanation: ['The primary production cluster is in us-west1; a standby cluster in us-west2 starts with zero Pods. Recovery requires detection, compute scaling, dependency readiness, and then traffic movement.', 'Take the primary region offline and advance the recovery timeline. Watch the standby scale before the traffic switch. The simplified 25-minute result is based on Harness’s public 20–25 minute traffic-transition description.'],
    sre: 'Measure the complete user-visible recovery, not just Pod startup. Data freshness and dependency capacity determine whether the new region can actually serve.',
    yaml: 'primaryRegion: us-west1\nfailoverRegion: us-west2\nfailoverInitialPods: 0\n\n# Recovery runbook\n1. Detect and declare the regional incident\n2. Verify replicated data and dependencies\n3. Scale standby workloads\n4. Shift global load-balancer traffic\n5. Verify user journeys and record RTO/RPO',
    objectives: ['Declare a regional outage', 'Scale standby compute', 'Move traffic and evaluate RTO/RPO'],
    prediction: 'The standby region has healthy Pods but three-hour-old data. Is recovery complete? Which objective does that affect?',
    source: { label: 'Harness regional architecture', url: 'https://developer.harness.io/harness-cloud-operations/harness_saas_architecture' },
  },
  'gke-ops': {
    title: 'GKE operations game day', eyebrow: 'GKE LAB 06 · CLUSTER OPERATIONS',
    explanation: ['A node-pool upgrade is a controlled production change. Capacity, disruption budgets, zone distribution, and workload readiness determine whether the rollout stays invisible to users.', 'Run a game day: cordon and drain one node, inspect the remaining capacity, simulate a zonal event, and correlate cloud notifications with application SLO evidence.'],
    sre: 'Declare success only after application health returns. “Nodes upgraded” is an infrastructure output, not a user-reliability outcome.',
    yaml: 'upgradePlan:\n  nodePool: general-purpose\n  maxSurge: 1\n  maxUnavailable: 0\nchecks:\n  - spare capacity in every zone\n  - PodDisruptionBudgets installed\n  - alerts and rollback owner assigned',
    objectives: ['Prepare a node-pool change', 'Drain without losing availability', 'Verify workload SLOs after operations'],
    prediction: 'A PDB allows one unavailable Pod, but the remaining nodes lack capacity for evicted Pods. What happens during the drain?',
  },
};

export const getLesson = (id: string) => lessons.find((lesson) => lesson.id === id) ?? lessons[3];
export const getModuleLessons = (moduleId: string) => lessons.filter((lesson) => lesson.moduleId === moduleId);
