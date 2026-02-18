import '../../core/network/api_client.dart';
import '../models/booking_model.dart';
import '../models/service_listing_model.dart';

class VendorRemoteSource {
  final _client = ApiClient.instance;

  /// POST /vendor/services
  Future<ServiceListingModel> addService({
    required String title,
    required String description,
    required String location,
    required double price,
    String? listingType,
    String? address,
    String? pincode,
    String? eventTypes,
    String? propertyType,
    int? capacity,
    String? amenities,
    List<String>? photos,
  }) async {
    final data = <String, dynamic>{
      'title': title,
      'description': description,
      'location': location,
      'price': price,
    };
    if (listingType != null) data['listingType'] = listingType;
    if (address != null) data['address'] = address;
    if (pincode != null) data['pincode'] = pincode;
    if (eventTypes != null) data['eventTypes'] = eventTypes;
    if (propertyType != null) data['propertyType'] = propertyType;
    if (capacity != null) data['capacity'] = capacity;
    if (amenities != null) data['amenities'] = amenities;
    if (photos != null && photos.isNotEmpty) data['photos'] = photos;

    final response = await _client.post<Map<String, dynamic>>(
      '/vendor/services',
      data: data,
    );
    return ServiceListingModel.fromJson(response.data ?? const {});
  }

  /// GET /vendor/bookings
  Future<List<BookingModel>> fetchVendorBookings() async {
    final response = await _client.get<List<dynamic>>('/vendor/bookings');
    final result = response.data ?? [];
    return result
        .map((item) => BookingModel.fromJson(item as Map<String, dynamic>))
        .toList();
  }

  /// PATCH /vendor/booking/:id
  Future<BookingModel> updateVendorBooking(
    String bookingId, {
    required String status,
  }) async {
    final response = await _client.patch<Map<String, dynamic>>(
      '/vendor/booking/$bookingId',
      data: {'status': status},
    );
    return BookingModel.fromJson(response.data ?? const {});
  }
}
