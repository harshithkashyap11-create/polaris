import type {
  CargoRepository,
  Clock,
  ConnectivityService,
  LookupScenario,
  SessionService,
} from './contracts';
import { ServiceError } from './contracts';
import { demoReceiptProgress } from './resources';
import type { DemoSession, LookupRecord, Role } from '../domain/models';

const records: LookupRecord[] = [
  {
    kind: 'cargo',
    id: 'CG-047',
    name: 'Ice-core sensor package',
    handling: 'Fragile / Sensitive',
    status: 'In Transit',
    location: 'Vessel hold · Bay 04',
    containerId: 'CT-03',
    mission: 'MSN-402 · Ice Core Retrieval',
    dependency: 'Sensor → sampling task → climate record objective → Team Alpha',
  },
  {
    kind: 'cargo', id: 'CG-052', name: 'Medical gloves · insulated', handling: 'Rugged / Normal',
    status: 'Arrived · awaiting receipt', location: 'Bharati Station · Receiving', containerId: 'CT-052',
    mission: 'EXP-2026-27 · Antarctic Expedition', dependency: 'Receipt → Medical Store stock credit',
  },
  {
    kind: 'cargo', id: 'CG-053', name: 'Satellite terminal', handling: 'Fragile / Sensitive',
    status: 'Arrived · awaiting receipt', location: 'Bharati Station · Receiving', containerId: 'CT-053',
    mission: 'EXP-2026-27 · Antarctic Expedition', dependency: 'Receipt → inspection → asset availability',
  },
  {
    kind: 'container',
    id: 'CT-03',
    name: 'Science instruments container',
    handling: 'Mixed handling',
    status: 'Loaded',
    location: 'Vessel hold · Bay 04',
    cargoCount: 12,
    destination: 'Bharati Station',
  },
  {
    kind: 'asset',
    id: 'AS-014',
    name: 'Portable ice-core drill',
    handling: 'Rugged / Normal',
    status: 'Assigned',
    location: 'Bharati Station · Equipment Bay',
    assignedTeam: 'Team Alpha',
    nextMaintenanceUtc: '2026-10-04T09:00:00Z',
  },
];

const delay = (milliseconds: number) =>
  new Promise<void>((resolve) => window.setTimeout(resolve, milliseconds));

export const mockClock: Clock = {
  now: () => new Date(),
};

export const mockConnectivity: ConnectivityService = {
  getStatus: () => (navigator.onLine ? 'online' : 'offline'),
};

export const mockSessionService: SessionService = {
  async signInAsDemo(role: Role): Promise<DemoSession> {
    return {
      id: `demo-${role}`,
      name: role === 'commander' ? 'Aarav Mehta' : 'Demo operator',
      role,
      expeditionId: 'EXP-2026-27',
    };
  },
  async signOut() {},
};

export const mockCargoRepository: CargoRepository = {
  async lookup(identifier: string, scenario: LookupScenario = 'normal') {
    await delay(scenario === 'slow' ? 1500 : 220);
    if (scenario === 'error') {
      throw new ServiceError('unavailable', 'The demo lookup service is unavailable. Try again.', true);
    }
    if (scenario === 'empty') return null;
    const record = records.find((item) => item.id === identifier.trim().toUpperCase()) ?? null;
    const receipt = record?.kind === 'cargo' ? demoReceiptProgress(record.id) : null;
    if (record?.kind === 'cargo' && receipt?.remaining === 0) return { ...record, status: 'Received into resources' };
    if (record?.kind === 'cargo' && receipt && receipt.remaining < receipt.expected) return { ...record, status: `Partially received · ${receipt.remaining} outstanding` };
    return record;
  },
};

export const demoLookupIds = records.map((record) => record.id);
