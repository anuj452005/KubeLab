import { useState } from 'react';
import {
  Activity, ArrowLeft, ArrowRight, BadgeCheck, BookOpen, Cloud, CloudLightning, Database,
  FileKey, Globe2, HardDrive, Info, KeyRound, LockKeyhole, Network, PackageCheck,
  Route, Server, ShieldCheck, Waypoints, type LucideIcon,
} from 'lucide-react';
import { lessons } from '../data/curriculum';

interface ArchitectureLayer {
  id: string;
  name: string;
  detail: string;
  tone: string;
  icon: LucideIcon;
  lesson: string;
  responsibility: string;
  failure: string;
}

const architectureLayers: ArchitectureLayer[] = [
  { id: 'dns', name: 'Cloud DNS', detail: 'app.example.com', tone: 'blue', icon: Globe2, lesson: 'gke-architecture', responsibility: 'Resolves the application hostname to the global anycast load-balancer IP.', failure: 'NXDOMAIN, stale records, or routing to an outdated IP prevents the request from reaching Cloud Load Balancing.' },
  { id: 'lb', name: 'HTTPS LB', detail: 'TLS · anycast IP', tone: 'green', icon: ShieldCheck, lesson: 'gke-certificates', responsibility: 'Terminates TLS, presents the managed certificate, and selects healthy backends.', failure: 'A provisioning certificate breaks HTTPS; zero healthy backends produces load-balancer errors.' },
  { id: 'armor', name: 'Cloud Armor', detail: 'WAF · DDoS policy', tone: 'purple', icon: LockKeyhole, lesson: 'gke-architecture', responsibility: 'Applies edge DDoS protection and Web Application Firewall rules.', failure: 'A deny rule returns 403 before traffic reaches Kubernetes, even when every Pod is healthy.' },
  { id: 'cdn', name: 'Cloud CDN', detail: 'static cache', tone: 'teal', icon: Cloud, lesson: 'gke-architecture', responsibility: 'Caches static assets and delegate archives while dynamic API traffic continues to the cluster.', failure: 'Stale cached assets or incorrect cache keys can serve outdated content independently of application Pods.' },
  { id: 'nginx', name: 'NGINX', detail: 'host + path', tone: 'teal', icon: Waypoints, lesson: 'gke-architecture', responsibility: 'Matches host and path rules, then forwards requests to the appropriate Kubernetes Service.', failure: 'A missing host rule, incorrect path, or backend annotation can return 404 or 502.' },
  { id: 'gateway', name: 'Gateway', detail: 'account route', tone: 'amber', icon: Route, lesson: 'gke-cells', responsibility: 'Uses stable account identity to select the correct logical production cell.', failure: 'Unstable hashing or missing account context can route users to the wrong cell or software version.' },
  { id: 'pods', name: 'GKE Pods', detail: 'ready endpoints', tone: 'green', icon: Server, lesson: 'troubleshooting', responsibility: 'Runs application containers and exposes only ready matching backends to Service routing.', failure: 'Failed readiness removes endpoints; a ready application can still return its own 500 or 502 response.' },
];

export function GkeOverview({ onOpenLesson, onBack }: { onOpenLesson: (id: string) => void; onBack: () => void }) {
  const gkeLessons = lessons.filter((lesson) => lesson.moduleId === 'gke');
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const selectedLayer = architectureLayers.find((layer) => layer.id === selectedLayerId);
  return (
    <div className="gke-page page-width">
      <button className="back-button" onClick={onBack}><ArrowLeft size={16} /> Full learning map</button>
      <section className="gke-overview-hero">
        <div>
          <span className="hero-kicker"><span><Cloud size={15} /> GKE PRODUCTION ENGINEERING</span></span>
          <h1>Your YAML left the cluster.<br /><em>Now meet production.</em></h1>
          <p>Explore the cloud layers that turn a Kubernetes Deployment into a secure, observable, multi-region service. Built around public production patterns from Harness.</p>
        </div>
        <div className="gke-hero-stats"><div><strong>7</strong><span>production labs</span></div><div><strong>2</strong><span>GCP regions</span></div><div><strong>3</strong><span>release cells</span></div></div>
      </section>

      <section className="production-map">
        <div className="map-heading"><div><span className="eyebrow">LIVE ARCHITECTURE MAP</span><h2>One request. Seven chances to fail.</h2></div><button className="button primary small" onClick={() => onOpenLesson('gke-architecture')}>Trace a request <ArrowRight size={16} /></button></div>
        <div className="request-map">
          {architectureLayers.map(({ icon: Icon, id, name, detail, tone }, index) => (
            <div className="request-map-step" key={id}>
              <button className={`request-map-node ${tone} ${selectedLayerId === id ? 'selected' : ''}`} onClick={() => setSelectedLayerId(id)} aria-label={`${name} ${detail}`} aria-pressed={selectedLayerId === id}><Icon size={22} /><strong>{name}</strong><span>{detail}</span></button>
              {index < architectureLayers.length - 1 && <div className="request-map-arrow"><i /><ArrowRight size={17} /></div>}
            </div>
          ))}
        </div>
        <div className={`layer-inspector ${selectedLayer ? 'visible' : ''}`}>
          {selectedLayer ? <>
            <div className="layer-inspector-title"><selectedLayer.icon size={20} /><div><span className="eyebrow">SELECTED LAYER</span><h3>{selectedLayer.name}</h3></div></div>
            <div><span>RESPONSIBILITY</span><p>{selectedLayer.responsibility}</p></div>
            <div><span>FAILURE SIGNATURE</span><p>{selectedLayer.failure}</p></div>
            <button className="button secondary small" onClick={() => onOpenLesson(selectedLayer.lesson)}><BookOpen size={14} /> Open {selectedLayer.name} lab <ArrowRight size={14} /></button>
          </> : <div className="layer-inspector-empty"><Info size={17} /><span>Select any layer to inspect its responsibility, failure signature, and hands-on lab.</span></div>}
        </div>
        <div className="map-layers"><span><i className="green-dot" /> Google Cloud edge</span><span><i className="blue-dot" /> Kubernetes routing</span><span><i className="amber-dot" /> Application cell</span><button onClick={() => onOpenLesson('gke-certificates')}>Break this path <ArrowRight size={14} /></button></div>
      </section>

      <section className="gke-lesson-section">
        <div className="section-heading"><div><span className="eyebrow">PRODUCTION FIELD GUIDE</span><h2>Pick a layer. Make it fail.</h2></div><p>Every scenario links cloud configuration<br />to a debugging habit you can reuse.</p></div>
        <div className="gke-lesson-grid">
          {gkeLessons.map((lesson, index) => {
            const icons = [Network, BadgeCheck, CloudLightning, KeyRound, Route, CloudLightning, Activity];
            const Icon = icons[index] ?? Cloud;
            return (
              <button key={lesson.id} className="gke-lesson-card" onClick={() => onOpenLesson(lesson.id)}>
                <div className="gke-card-number">0{index + 1}</div><Icon size={24} /><span>{lesson.level}</span><h3>{lesson.shortTitle}</h3><p>{lesson.summary}</p><div>Open scenario <ArrowRight size={15} /></div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="cloud-services">
        <div><span className="eyebrow">THE REST OF THE SYSTEM</span><h2>Production is more than Pods.</h2><p>Inspect the supporting services in the architecture map and learn where each belongs in your mental model.</p></div>
        <div className="service-inventory">
          {[
            { icon: Network, name: 'VPC + subnets', text: 'Private nodes, secondary ranges, peering' },
            { icon: CloudLightning, name: 'Cloud Router + NAT', text: 'Controlled outbound internet access' },
            { icon: FileKey, name: 'Secret Manager', text: 'Application secrets without static cloud keys' },
            { icon: PackageCheck, name: 'Artifact Registry', text: 'Trusted, versioned container images' },
            { icon: Database, name: 'Managed data', text: 'Cloud SQL, Redis, MongoDB Atlas' },
            { icon: HardDrive, name: 'Persistent storage', text: 'Durability outside container filesystems' },
            { icon: Activity, name: 'Logs + Monitoring', text: 'Cloud evidence beside workload SLOs' },
            { icon: ShieldCheck, name: 'Cloud Armor', text: 'DDoS protection and WAF rules' },
          ].map(({ icon: Icon, name, text }) => <div key={name}><Icon size={19} /><strong>{name}</strong><span>{text}</span></div>)}
        </div>
      </section>
      <div className="case-study-note"><Cloud size={19} /><p><strong>About the Harness examples.</strong> Cell routing, staged releases, and regional failover are based on Harness's public SaaS documentation. Other diagrams are simplified, original teaching models of common GKE patterns—not a claim about Harness's private implementation.</p></div>
    </div>
  );
}
