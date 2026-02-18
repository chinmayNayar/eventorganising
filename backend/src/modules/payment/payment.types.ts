/**
 * Payment module DTOs and types.
 */

export interface InitiatePaymentDto {
  bookingId: string;
}

export interface InitiatePaymentResponseDto {
  paymentId: string;
  bookingId: string;
  amount: number;
  currency: string;
  redirectUrl: string;
}

export interface CreatePaymentDto {
  bookingId: string;
  amount: number;
  currency?: string;
}
