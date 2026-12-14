import { Bell, Boxes, ChartNoAxesCombined, ClipboardList, Compass, FolderKanban, LayoutDashboard, MapPin, Package, RefreshCw, Settings, ShieldCheck, type LucideIcon } from 'lucide-react';
import { canViewCommand, type Role } from '../domain/models';

export type ModuleDefinition = { id: string; label: string; icon: LucideIcon; sections: string[]; group: 'primary' | 'utility'; roles?: Role[] };
export const modules: ModuleDefinition[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, sections: [], group: 'primary' },
  { id: 'expeditions', label: 'Expeditions', icon: Compass, sections: ['Overview', 'Plan & Milestones', 'Team', 'Logistics', 'Resources', 'Operations', 'Safety', 'Activity'], group: 'primary' },
  { id: 'locations', label: 'Locations', icon: MapPin, sections: ['Overview', 'People', 'Logistics', 'Resources', 'Operations', 'Safety', 'Activity'], group: 'primary' },
  { id: 'logistics', label: 'Logistics', icon: Package, sections: ['Overview', 'Cargo', 'Shipments', 'Manifests & Containers', 'Transfers & Exceptions', 'Identifier Lookup'], group: 'primary' },
  { id: 'resources', label: 'Resources', icon: Boxes, sections: ['Overview', 'Inventory', 'Assets', 'Receiving', 'Movements', 'Survival Runway'], group: 'primary' },
  { id: 'people', label: 'People & Safety', icon: ShieldCheck, sections: ['Overview', 'Personnel & Teams', 'Check-ins', 'Incidents'], group: 'primary' },
  { id: 'operations', label: 'Mission Operations', icon: FolderKanban, sections: ['Workboard', 'Dependencies', 'Timeline'], group: 'primary' },
  { id: 'sync', label: 'PolarSync', icon: RefreshCw, sections: ['Overview', 'Pending operations', 'Failed operations', 'Conflicts', 'Stale data', 'Sync history', 'Connectivity'], group: 'utility' },
  { id: 'alerts', label: 'Alerts', icon: Bell, sections: [], group: 'utility' },
  { id: 'reports', label: 'Reports', icon: ChartNoAxesCombined, sections: [], group: 'utility' },
  { id: 'administration', label: 'Administration', icon: Settings, sections: ['Users & Access', 'Organizations & Locations', 'Operational Policies', 'Sync Conflicts', 'Audit', 'Integrations'], group: 'utility', roles: ['admin'] },
];
export function navigationFor(role: Role) { return modules.filter(module => !module.roles || module.roles.includes(role)); }
export function modulePath(id: string, role: Role) { return id === 'overview' ? canViewCommand(role) ? '/app/command' : '/app' : id === 'expeditions' ? '/app/expeditions' : id === 'people' ? '/app/people' : id === 'resources' ? '/app/resources' : id === 'operations' ? '/app/operations' : id === 'sync' ? '/app/sync' : id === 'alerts' ? '/app/alerts' : `/app/module/${id}`; }
export const lookupNavigation = { label: 'Identifier lookup', icon: ClipboardList, to: '/app/lookup' };
