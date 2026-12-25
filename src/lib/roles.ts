import type { DemoAccount } from '@/types';

type Assignment = Pick<DemoAccount, 'role' | 'assigned_lga_id' | 'assigned_lga_ids'>;

export function assignedLgas(account: Assignment): Array<string | undefined> {
  return account.assigned_lga_ids?.length ? account.assigned_lga_ids : [account.assigned_lga_id];
}

/** The State Field Supervisor: a supervisor responsible for all 33 LGAs. */
export function isStateSupervisor(account: Assignment | null | undefined): boolean {
  return account?.role === 'SUPERVISOR' && assignedLgas(account).includes('all');
}
