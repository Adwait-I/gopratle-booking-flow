import { ApiErrorPayload, EventRequirement, UserRole } from '@/types/booking';

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '') || 'http://localhost:5001';

export class ApiRequestError extends Error {
  status: number;
  code?: string;
  guardrail?: string;

  constructor(status: number, message: string, code?: string, guardrail?: string) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.code = code;
    this.guardrail = guardrail;
  }
}

async function requestJson<T>(
  path: string,
  role: UserRole,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': role,
      ...(options.headers || {}),
    },
    cache: 'no-store',
  });

  const payload = (await res.json().catch(() => ({}))) as ApiErrorPayload & T;

  if (!res.ok) {
    throw new ApiRequestError(
      res.status,
      payload.message || `Request failed with HTTP ${res.status}`,
      payload.error,
      payload.guardrail
    );
  }

  return payload;
}

export async function fetchRequirements(role: UserRole): Promise<EventRequirement[]> {
  const data = await requestJson<{ requirements: EventRequirement[] }>(
    '/api/requirements',
    role
  );
  return data.requirements;
}

export async function cancelBooking(
  requirementId: string,
  proposalId: string,
  reason: string,
  role: UserRole
): Promise<{ message: string; requirement: EventRequirement }> {
  return requestJson(`/api/requirements/${requirementId}/cancel`, role, {
    method: 'POST',
    body: JSON.stringify({ proposalId, reason }),
  });
}

export async function reassignBooking(
  requirementId: string,
  newProposalId: string,
  role: UserRole
): Promise<{ message: string; requirement: EventRequirement }> {
  return requestJson(`/api/requirements/${requirementId}/reassign`, role, {
    method: 'POST',
    body: JSON.stringify({ newProposalId }),
  });
}

export async function resetDemoData(
  role: UserRole
): Promise<{ message: string; requirements: EventRequirement[] }> {
  return requestJson('/api/seed', role, {
    method: 'POST',
  });
}
