import '../../core/network/api_client.dart';
import '../models/booking_model.dart';

class HotelRoomModel {
  const HotelRoomModel({
    required this.id,
    required this.serviceListingId,
    required this.name,
    required this.pricePerNight,
    this.roomType,
    this.capacity,
  });

  final String id;
  final String serviceListingId;
  final String name;
  final double pricePerNight;
  final String? roomType;
  final int? capacity;

  factory HotelRoomModel.fromJson(Map<String, dynamic> json) {
    return HotelRoomModel(
      id: json['id']?.toString() ?? '',
      serviceListingId: json['serviceListingId']?.toString() ?? '',
      name: json['name']?.toString() ?? '',
      pricePerNight: double.tryParse(json['pricePerNight'].toString()) ?? 0,
      roomType: json['roomType']?.toString(),
      capacity: json['capacity'] != null ? int.tryParse(json['capacity'].toString()) : null,
    );
  }
}

class HotelRemoteSource {
  final _client = ApiClient.instance;

  /// POST /hotel/rooms
  Future<HotelRoomModel> addRoom({
    required String serviceListingId,
    required String name,
    required double pricePerNight,
    String? roomType,
    int? capacity,
  }) async {
    final data = <String, dynamic>{
      'serviceListingId': serviceListingId,
      'name': name,
      'pricePerNight': pricePerNight,
    };
    if (roomType != null) data['roomType'] = roomType;
    if (capacity != null) data['capacity'] = capacity;

    final response = await _client.post<Map<String, dynamic>>(
      '/hotel/rooms',
      data: data,
    );
    return HotelRoomModel.fromJson(response.data ?? const {});
  }

  /// GET /hotel/bookings
  Future<List<BookingModel>> fetchHotelBookings() async {
    final response = await _client.get<List<dynamic>>('/hotel/bookings');
    final result = response.data ?? [];
    return result
        .map((item) => BookingModel.fromJson(item as Map<String, dynamic>))
        .toList();
  }
}
