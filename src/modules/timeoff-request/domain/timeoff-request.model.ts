export enum TimeoffRequestStatus {
  PendingApproval = 'PENDING_APPROVAL',
  ApprovedPendingHcm = 'APPROVED_PENDING_HCM',
  Confirmed = 'CONFIRMED',
  FailedHcm = 'FAILED_HCM',
  Rejected = 'REJECTED',
}

export type TimeoffRequest = {
  id: string;
  employeeId: string;
  locationId: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  requestedUnits: number;
  reason: string | null;
  status: TimeoffRequestStatus;
  managerId: string | null;
  createdAt: string;
  updatedAt: string;
  version: number;
};

export const isFinalStatus = (status: TimeoffRequestStatus): boolean =>
  [TimeoffRequestStatus.Confirmed, TimeoffRequestStatus.Rejected].includes(
    status,
  );
