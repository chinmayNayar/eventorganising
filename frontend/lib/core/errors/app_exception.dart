import 'package:dio/dio.dart';

/// Application-level exception with user-facing message and optional status code.
class AppException implements Exception {
  const AppException(this.message, {this.code});

  final String message;
  final int? code;

  @override
  String toString() => 'AppException(code: $code, message: $message)';

  /// User-facing message (same as [message]; use for UI).
  String get userMessage => message;

  static AppException fromDio(DioException error) {
    final response = error.response;
    final data = response?.data;
    final String message = switch (error.type) {
      DioExceptionType.connectionTimeout =>
        'Connection timed out. Please try again.',
      DioExceptionType.receiveTimeout =>
        'Server took too long to respond. Please try again.',
      DioExceptionType.badResponse => _extractApiMessage(data, response?.statusCode),
      DioExceptionType.cancel => 'Request cancelled',
      DioExceptionType.connectionError =>
        'Network error. Check your connection and try again.',
      DioExceptionType.badCertificate => 'Secure connection failed.',
      DioExceptionType.sendTimeout => 'Request timed out. Please try again.',
      DioExceptionType.unknown => 'Something went wrong. Please try again.',
    };
    return AppException(message, code: response?.statusCode);
  }

  static String _extractApiMessage(dynamic data, int? statusCode) {
    if (data is Map<String, dynamic>) {
      final msg = data['message'] ?? data['error'] ?? data['msg'];
      if (msg != null && msg.toString().trim().isNotEmpty) {
        return msg.toString().trim();
      }
    }
    if (data is String && data.trim().isNotEmpty) return data.trim();
    if (statusCode != null) {
      switch (statusCode) {
        case 400: return 'Invalid request. Please check your input.';
        case 401: return 'Please sign in again.';
        case 403: return 'You don\'t have permission to do this.';
        case 404: return 'Not found.';
        case 409: return 'This action conflicts with existing data.';
        case 422: return 'Invalid data. Please check your input.';
        case 429: return 'Too many requests. Please wait a moment.';
        case >= 500: return 'Server error. Please try again later.';
      }
    }
    return 'Something went wrong. Please try again.';
  }
}
