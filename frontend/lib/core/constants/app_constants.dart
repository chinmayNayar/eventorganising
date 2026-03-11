/// App-wide constants. API base URL is configured via env (see README).
class AppConstants {
  AppConstants._();

  /// API base URL. Set via --dart-define=API_BASE_URL=https://api.example.com in production.
  static String get baseUrl {
    const envUrl = String.fromEnvironment('API_BASE_URL', defaultValue: '');
    if (envUrl.isNotEmpty) return envUrl;
    const buildMode = String.fromEnvironment('BUILD_MODE', defaultValue: 'development');
    switch (buildMode) {
      case 'production':
      case 'staging':
        // Production/staging must set API_BASE_URL via --dart-define=API_BASE_URL=https://...
        return 'http://localhost:3000';
      default:
        return 'http://localhost:3000';
    }
  }

  static const String tokenKey = 'auth_token';
  static const String refreshTokenKey = 'refresh_token';
  static const int defaultPageSize = 20;
}
