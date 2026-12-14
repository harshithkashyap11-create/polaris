export const roles = [
  'admin',
  'commander',
  'logistics',
  'medical',
  'scientist',
  'field',
] as const;

export type Role = (typeof roles)[number];

export const roleLabels: Record<Role, string> = {
  admin: 'NCPOR Admin',
  commander: 'Expedition Commander',
  logistics: 'Logistics Officer',
  medical: 'Safety / Medical Officer',
  scientist: 'Scientist / Researcher',
  field: 'Field Personnel',
};

export type DemoSession = {
  id: string;
  name: string;
  role: Role;
  expeditionId: string;
};

export type CargoRecord = {
  kind: 'cargo';
  id: string;
  name: string;
  handling: 'Fragile / Sensitive' | 'Rugged / Normal';
  status: string;
  location: string;
  containerId: string;
  mission: string;
  dependency: string;
};

export type ContainerRecord = {
  kind: 'container';
  id: string;
  name: string;
  handling: 'Mixed handling' | 'Fragile / Sensitive' | 'Rugged / Normal';
  status: string;
  location: string;
  cargoCount: number;
  destination: string;
};

export type AssetRecord = {
  kind: 'asset';
  id: string;
  name: string;
  handling: 'Fragile / Sensitive' | 'Rugged / Normal';
  status: string;
  location: string;
  assignedTeam: string;
  nextMaintenanceUtc: string;
};

export type LookupRecord = CargoRecord | ContainerRecord | AssetRecord;

export function canViewCommand(role: Role): boolean {
  return role === 'admin' || role === 'commander';
}

export function canViewLogisticsActions(role: Role): boolean {
  return role === 'admin' || role === 'logistics';
}
