export type UserRole = 'CLIENT' | 'ADMIN';

export type RequirementStatus = 'OPEN' | 'CONFIRMED' | 'COMPLETED';
export type ProposalStatus = 'ACTIVE' | 'BOOKED' | 'CANCELLED' | 'REPLACED';
export type AuditAction = 'INITIAL_BOOKING' | 'CANCELLED' | 'REASSIGNED';

export interface Proposal {
  _id: string;
  requirementId: string;
  professionalName: string;
  professionalEmail: string;
  rating: number;
  quoteAmount: number;
  status: ProposalStatus;
  cancellationReason: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface BookingAuditLog {
  _id: string;
  requirementId: string;
  action: AuditAction;
  proposalId: string;
  previousProposalId: string | null;
  professionalName: string;
  quoteAmount: number;
  reason: string | null;
  performedByRole: UserRole;
  timestamp: string;
}

export interface GuardrailMeta {
  maxClientReassignments: number;
  cutoffHours: number;
  hoursUntilEvent: number;
  withinCutoffWindow: boolean;
  clientCapReached: boolean;
}

export interface EventRequirement {
  _id: string;
  title: string;
  category: string;
  city: string;
  eventStartTime: string;
  status: RequirementStatus;
  reassignmentCount: number;
  proposals: Proposal[];
  auditLogs: BookingAuditLog[];
  guardrails: GuardrailMeta;
}

export interface ApiErrorPayload {
  error?: string;
  guardrail?: string;
  message?: string;
}
