import { Injectable } from '@nestjs/common';

type ApplyLeaveInput = {
  requestId: string;
  employeeId: string;
  locationId: string;
  leaveType: string;
  requestedUnits: number;
  idempotencyKey: string;
};

type HcmResult = {
  success: boolean;
  retriable: boolean;
  message?: string;
};

@Injectable()
export class HcmClient {
  applyLeave(input: ApplyLeaveInput): HcmResult {
    if (input.requestedUnits > 30) {
      return {
        success: false,
        retriable: false,
        message: 'Requested units exceed policy threshold in HCM',
      };
    }
    if (input.idempotencyKey.includes('retry')) {
      return {
        success: false,
        retriable: true,
        message: 'HCM temporary error',
      };
    }
    return { success: true, retriable: false };
  }
}
