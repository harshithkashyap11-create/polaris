import type { DemoSession, LookupRecord, Role } from '../domain/models';

export type LookupScenario = 'normal' | 'empty' | 'slow' | 'error';

export type ServiceErrorCode =
  | 'validation'
  | 'unauthenticated'
  | 'forbidden'
  | 'not_found'
  | 'conflict'
  | 'unavailable'
  | 'storage'
  | 'unexpected';

export class ServiceError extends Error {
  constructor(
    public readonly code: ServiceErrorCode,
    message: string,
    public readonly retriable = false,
  ) {
    super(message);
    this.name = 'ServiceError';
  }
}

export interface Clock {
  now(): Date;
}

export interface ConnectivityService {
  getStatus(): 'online' | 'offline';
}

export interface SessionService {
  signInAsDemo(role: Role): Promise<DemoSession>;
  signOut(): Promise<void>;
}

export interface CargoRepository {
  lookup(identifier: string, scenario?: LookupScenario): Promise<LookupRecord | null>;
}
