import '../entities/booking.dart';

abstract class BookingRepository {
  Future<BookingEntity> createBooking({
    required String serviceId,
    required DateTime scheduledDate,
    String? bookingType,
  });

  Future<List<BookingEntity>> fetchBookingsByUserId(String userId);
}
