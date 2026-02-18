/**
 * Booking module DTOs and types.
 */

export type BookingTypeDto = 'EVENT' | 'HOTEL_STAY' | 'CONSULTATION';

export interface CreateBookingDto {
  serviceId: string;
  roomId?: string;
  packageId?: string;
  couponCode?: string;
  bookingType?: BookingTypeDto;
  scheduledDate: string;
  checkIn?: string;
  checkOut?: string;
  slotStart?: string;
  slotEnd?: string;
  guests?: number;
  metadata?: Record<string, unknown>;
}

export interface AvailabilityQueryDto {
  serviceId: string;
  bookingType: BookingTypeDto;
  scheduledDate?: string;
  checkIn?: string;
  checkOut?: string;
  roomId?: string;
  slotStart?: string;
  slotEnd?: string;
}

export interface AvailabilityResultDto {
  available: boolean;
  message?: string;
  details?: { slotId?: string; roomId?: string };
}

export interface RescheduleBookingDto {
  scheduledDate?: string;
  checkIn?: string;
  checkOut?: string;
  slotStart?: string;
  slotEnd?: string;
}
