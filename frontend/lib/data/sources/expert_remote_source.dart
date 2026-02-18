import '../../core/network/api_client.dart';
import '../models/booking_model.dart';

class ExpertSlotModel {
  const ExpertSlotModel({
    required this.id,
    required this.serviceListingId,
    required this.startTime,
    required this.endTime,
    required this.status,
  });

  final String id;
  final String serviceListingId;
  final DateTime startTime;
  final DateTime endTime;
  final String status;

  factory ExpertSlotModel.fromJson(Map<String, dynamic> json) {
    return ExpertSlotModel(
      id: json['id']?.toString() ?? '',
      serviceListingId: json['serviceListingId']?.toString() ?? '',
      startTime: json['startTime'] != null
          ? DateTime.parse(json['startTime'].toString())
          : DateTime.now(),
      endTime: json['endTime'] != null
          ? DateTime.parse(json['endTime'].toString())
          : DateTime.now(),
      status: json['status']?.toString() ?? 'AVAILABLE',
    );
  }
}

class ExpertRemoteSource {
  final _client = ApiClient.instance;

  /// POST /expert/slots
  Future<ExpertSlotModel> addSlot({
    required String serviceListingId,
    required DateTime startTime,
    required DateTime endTime,
  }) async {
    final response = await _client.post<Map<String, dynamic>>(
      '/expert/slots',
      data: {
        'serviceListingId': serviceListingId,
        'startTime': startTime.toUtc().toIso8601String(),
        'endTime': endTime.toUtc().toIso8601String(),
      },
    );
    return ExpertSlotModel.fromJson(response.data ?? const {});
  }

  /// GET /expert/bookings
  Future<List<BookingModel>> fetchExpertBookings() async {
    final response = await _client.get<List<dynamic>>('/expert/bookings');
    final result = response.data ?? [];
    return result
        .map((item) => BookingModel.fromJson(item as Map<String, dynamic>))
        .toList();
  }
}
