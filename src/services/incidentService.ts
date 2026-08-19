import { adminAuthService } from './adminAuthService';

export type IncidentSeverity = 'P0' | 'P1' | 'P2' | 'P3' | 'P4';
export type IncidentStatus = 'DETECTED' | 'ASSIGNED' | 'INVESTIGATING' | 'MITIGATING' | 'RESOLVED';

export interface PlatformIncident {
  id: string;
  title: string;
  severity: IncidentSeverity;
  affectedArea: string;
  description: string;
  status: IncidentStatus;
  detectedAt: number;
  assignedTo?: string;
  resolvedAt?: number;
  resolution?: string;
}

const INCIDENTS_STORAGE_KEY = 'duoplay_platform_incidents';

const DEFAULT_INCIDENTS: PlatformIncident[] = [
  {
    id: 'INC-2026-001',
    title: 'High Network Latency Spike during Weekend Rush',
    severity: 'P3',
    affectedArea: 'Multiplayer Lobby',
    description: 'Minor latency increase detected during concurrent room burst; auto-recovery held 100%.',
    status: 'RESOLVED',
    detectedAt: Date.now() - 1000 * 60 * 60 * 24 * 2,
    assignedTo: 'admin_ops',
    resolvedAt: Date.now() - 1000 * 60 * 60 * 23,
    resolution: 'Automatic socket reconnect watchdog handled load smoothly.',
  },
];

let inMemoryIncidents: PlatformIncident[] = [...DEFAULT_INCIDENTS];

export const incidentService = {
  getIncidents(): PlatformIncident[] {
    if (typeof localStorage === 'undefined') return inMemoryIncidents;
    try {
      const raw = localStorage.getItem(INCIDENTS_STORAGE_KEY);
      if (!raw) {
        localStorage.setItem(INCIDENTS_STORAGE_KEY, JSON.stringify(DEFAULT_INCIDENTS));
        return DEFAULT_INCIDENTS;
      }
      return JSON.parse(raw);
    } catch {
      return inMemoryIncidents;
    }
  },

  createIncident(title: string, severity: IncidentSeverity, affectedArea: string, description: string): PlatformIncident {
    const session = adminAuthService.getSession();
    const incident: PlatformIncident = {
      id: `INC-${Date.now()}-${Math.random().toString(36).substring(2, 5).toUpperCase()}`,
      title,
      severity,
      affectedArea,
      description,
      status: 'DETECTED',
      detectedAt: Date.now(),
      assignedTo: session?.uid || 'oncall_engineer',
    };

    const current = this.getIncidents();
    const updated = [incident, ...current];
    this.saveIncidents(updated);

    adminAuthService.logAudit('SYSTEM_CONFIG', incident.id, `Created incident: ${title} (${severity})`);
    return incident;
  },

  updateStatus(id: string, status: IncidentStatus, resolution?: string): boolean {
    const incidents = this.getIncidents();
    const incident = incidents.find(i => i.id === id);
    if (!incident) return false;

    incident.status = status;
    if (status === 'RESOLVED') {
      incident.resolvedAt = Date.now();
      incident.resolution = resolution || 'Resolved by Administrator';
    }

    this.saveIncidents(incidents);
    adminAuthService.logAudit('SYSTEM_CONFIG', id, `Updated incident status to ${status}`);
    return true;
  },

  calculateHealthScore(): number {
    const incidents = this.getIncidents();
    const openIncidents = incidents.filter(i => i.status !== 'RESOLVED');
    
    let penalty = 0;
    for (const inc of openIncidents) {
      if (inc.severity === 'P0') penalty += 40;
      if (inc.severity === 'P1') penalty += 20;
      if (inc.severity === 'P2') penalty += 10;
      if (inc.severity === 'P3') penalty += 3;
    }

    return Math.max(0, 100 - penalty);
  },

  saveIncidents(incidents: PlatformIncident[]): void {
    inMemoryIncidents = incidents;
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(INCIDENTS_STORAGE_KEY, JSON.stringify(incidents));
      } catch {}
    }
  },
};
