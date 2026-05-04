export enum RefundStatus {
  IDLE = 'idle',
  PREPARING = 'preparing',
  PROCESSING = 'processing',
  REFUNDED = 'refunded',
  FAILED = 'failed',
}

export interface Participant {
  id: string;
  name: string;
  email: string;
  amount: number;
  currency: string;
  bibNumber?: string;
  status: RefundStatus;
  error?: string;
}

export interface RefundSummary {
  totalParticipants: number;
  totalAmount: number;
  refundedCount: number;
  failedCount: number;
  recoveredAmount: number;
}
