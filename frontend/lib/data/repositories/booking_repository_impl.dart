import '../../domain/entities/booking.dart';
import '../../domain/repositories/booking_repository.dart';
import '../sources/booking_remote_source.dart';

class BookingRepositoryImpl implements BookingRepository {
  BookingRepositoryImpl(this._remoteSource);

  final BookingRemoteSource _remoteSource;

  @override
  Future<BookingEntity> createBooking({
    required String serviceId,
    required DateTime scheduledDate,
    String? bookingType,
  }) async {
    return _remoteSource.createBooking(
      serviceId: serviceId,
      scheduledDate: scheduledDate,
      bookingType: bookingType,
    );
  }

  @override
  Future<List<BookingEntity>> fetchBookingsByUserId(String userId) async {
    return _remoteSource.fetchBookingsByUserId(userId);
  }
}
