import '../../core/network/api_client.dart';

class SupportTicketModel {
  const SupportTicketModel({
    required this.id,
    required this.requesterId,
    required this.subject,
    required this.description,
    this.bookingId,
    this.adminReply,
    required this.status,
    this.createdAt,
  });

  final String id;
  final String requesterId;
  final String subject;
  final String description;
  final String? bookingId;
  final String? adminReply;
  final String status;
  final String? createdAt;

  factory SupportTicketModel.fromJson(Map<String, dynamic> json) {
    return SupportTicketModel(
      id: json['id']?.toString() ?? '',
      requesterId: json['requesterId']?.toString() ?? '',
      subject: json['subject']?.toString() ?? '',
      description: json['description']?.toString() ?? '',
      bookingId: json['bookingId']?.toString(),
      adminReply: json['adminReply']?.toString(),
      status: json['status']?.toString() ?? 'OPEN',
      createdAt: json['createdAt']?.toString(),
    );
  }
}

class SupportRemoteSource {
  final _client = ApiClient.instance;

  /// GET /support/tickets
  Future<List<SupportTicketModel>> listTickets() async {
    final response = await _client.get<List<dynamic>>('/support/tickets');
    final result = response.data ?? [];
    return result
        .map((e) => SupportTicketModel.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  /// GET /support/tickets/:id
  Future<Map<String, dynamic>> getTicket(String id) async {
    final response = await _client.get<Map<String, dynamic>>('/support/tickets/$id');
    return response.data ?? {};
  }

  /// POST /support/tickets
  Future<SupportTicketModel> createTicket({
    required String subject,
    required String message,
    String? bookingId,
  }) async {
    final response = await _client.post<Map<String, dynamic>>(
      '/support/tickets',
      data: {
        'subject': subject,
        'description': message,
        if (bookingId != null && bookingId.isNotEmpty) 'bookingId': bookingId,
      },
    );
    return SupportTicketModel.fromJson(response.data ?? const {});
  }
}
