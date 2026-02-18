import '../../core/network/api_client.dart';
import '../models/review_model.dart';

class ReviewRemoteSource {
  final _client = ApiClient.instance;

  /// POST /reviews — requires bookingId (completed booking); serviceId optional (derived from booking).
  Future<ReviewModel> createReview({
    required String bookingId,
    required int rating,
    String? comment,
    String? serviceId,
  }) async {
    final response = await _client.post<Map<String, dynamic>>(
      '/reviews',
      data: {
        'bookingId': bookingId,
        'rating': rating,
        if (comment != null && comment.isNotEmpty) 'comment': comment,
        if (serviceId != null && serviceId.isNotEmpty) 'serviceId': serviceId,
      },
    );
    return ReviewModel.fromJson(response.data ?? const {});
  }
}
