// Stub for non-web platforms (analyzer and non-web builds).
// On web, secure_storage_web.dart is used instead.

class WebStorage {
  static String? read(String key) => null;
  static void write(String key, String value) {}
  static void delete(String key) {}
  static void clear() {}
  static bool containsKey(String key) => false;
}
