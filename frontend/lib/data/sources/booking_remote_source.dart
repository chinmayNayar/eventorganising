import '../../core/network/api_client.dart';
import '../models/booking_model.dart';

class BookingRemoteSource {
  final _client = ApiClient.instance;

  /// POST /bookings (user API)
  Future<BookingModel> createBooking({
    required String serviceId,
    required DateTime scheduledDate,
    String? roomId,
    String? bookingType,
  }) async {
    final data = <String, dynamic>{
      'serviceId': serviceId,
      'scheduledDate': scheduledDate.toUtc().toIso8601String(),
    };
    if (roomId != null) data['roomId'] = roomId;
    if (bookingType != null) data['bookingType'] = bookingType;
    final response = await _client.post<Map<String, dynamic>>(
      '/bookings',
      data: data,
    );
    return BookingModel.fromJson(response.data ?? const {});
  }

  /// GET /bookings/:userId
  Future<List<BookingModel>> fetchBookingsByUserId(String userId) async {
    final response = await _client.get<List<dynamic>>('/bookings/$userId');
    final result = response.data ?? [];
    return result
        .map((item) => BookingModel.fromJson(item as Map<String, dynamic>))
        .toList();
  }
}
