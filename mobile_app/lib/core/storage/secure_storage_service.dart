import 'dart:convert';
import 'dart:math';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import '../models/auth_models.dart';

class SecureStorageService {
  SecureStorageService()
      : _storage = const FlutterSecureStorage();

  final FlutterSecureStorage _storage;

  static const _sessionKey = 'auth_session';
  static const _cacheKey = 'cache_encryption_key';
  static const _lastEmailKey = 'last_login_email';
  static const _rememberPasswordKey = 'remember_login_password';
  static const _lastPasswordKey = 'last_login_password';

  Future<void> saveSession(AuthSession session) async {
    await _storage.write(key: _sessionKey, value: jsonEncode(session.toJson()));
  }

  Future<AuthSession?> readSession() async {
    final raw = await _storage.read(key: _sessionKey);
    if (raw == null) return null;
    return AuthSession.fromJson(Map<String, dynamic>.from(jsonDecode(raw) as Map));
  }

  Future<void> clearSession() async {
    await _storage.delete(key: _sessionKey);
  }

  Future<void> saveLastLoginEmail(String email) async {
    await _storage.write(key: _lastEmailKey, value: email);
  }

  Future<String?> readLastLoginEmail() async {
    return _storage.read(key: _lastEmailKey);
  }

  Future<void> saveRememberLoginPassword(bool value) async {
    await _storage.write(key: _rememberPasswordKey, value: value ? 'true' : 'false');
  }

  Future<bool> readRememberLoginPassword() async {
    return (await _storage.read(key: _rememberPasswordKey)) == 'true';
  }

  Future<void> saveLastLoginPassword(String password) async {
    await _storage.write(key: _lastPasswordKey, value: password);
  }

  Future<String?> readLastLoginPassword() async {
    return _storage.read(key: _lastPasswordKey);
  }

  Future<void> clearLastLoginPassword() async {
    await _storage.delete(key: _lastPasswordKey);
  }

  Future<String> getOrCreateCacheKey() async {
    final existing = await _storage.read(key: _cacheKey);
    if (existing != null && existing.isNotEmpty) {
      return existing;
    }

    const alphabet = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    final random = Random.secure();
    final key = List.generate(32, (_) => alphabet[random.nextInt(alphabet.length)]).join();
    await _storage.write(key: _cacheKey, value: base64Encode(utf8.encode(key)));
    return base64Encode(utf8.encode(key));
  }
}
