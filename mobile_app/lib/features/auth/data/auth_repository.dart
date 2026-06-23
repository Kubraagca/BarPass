import 'package:dio/dio.dart';

import '../../../core/models/auth_models.dart';
import '../../../core/models/registration_option.dart';
import '../../../core/models/private_vault.dart';
import '../../../core/models/sync_data.dart';
import '../../../core/storage/secure_storage_service.dart';

class AuthRepository {
  AuthRepository(this._dio, this._secureStorageService);

  final Dio _dio;
  final SecureStorageService _secureStorageService;

  Future<AuthSession?> restoreSession() {
    return _secureStorageService.readSession();
  }

  Future<void> logoutLocal() async {
    await _secureStorageService.clearSession();
  }

  Future<AuthSession> login({
    required String email,
    required String password,
  }) async {
    final response = await _dio.post<Map<String, dynamic>>(
      '/auth/login',
      data: {'email': email, 'password': password},
      options: Options(headers: {}),
    );
    final session = AuthSession.fromJson(response.data!);
    await _secureStorageService.saveSession(session);
    await _secureStorageService.saveLastLoginEmail(email.trim());
    return session;
  }

  Future<String?> getLastLoginEmail() {
    return _secureStorageService.readLastLoginEmail();
  }

  Future<void> setRememberLoginPassword(bool value) {
    return _secureStorageService.saveRememberLoginPassword(value);
  }

  Future<bool> getRememberLoginPassword() {
    return _secureStorageService.readRememberLoginPassword();
  }

  Future<void> setLastLoginPassword(String password) {
    return _secureStorageService.saveLastLoginPassword(password);
  }

  Future<String?> getLastLoginPassword() {
    return _secureStorageService.readLastLoginPassword();
  }

  Future<void> clearLastLoginPassword() {
    return _secureStorageService.clearLastLoginPassword();
  }

  Future<void> register({
    required String fullName,
    required String email,
    required String password,
    required String companyId,
    String? departmentId,
  }) async {
    await _dio.post<void>(
      '/auth/register',
      data: {
        'fullName': fullName,
        'email': email,
        'password': password,
        'companyId': companyId,
        'departmentId': departmentId,
      },
      options: Options(headers: {}),
    );
  }

  Future<void> submitCompanyApplication({
    required String companyName,
    String? companyDomain,
    required String applicantFullName,
    required String applicantEmail,
    String? applicantPhone,
    required String password,
    String? notes,
  }) async {
    await _dio.post<void>(
      '/auth/company-applications',
      data: {
        'companyName': companyName,
        'companyDomain': companyDomain,
        'applicantFullName': applicantFullName,
        'applicantEmail': applicantEmail,
        'applicantPhone': applicantPhone,
        'password': password,
        'notes': notes,
      },
      options: Options(headers: {}),
    );
  }

  Future<List<RegistrationCompanyOption>> getRegistrationOptions() async {
    final response = await _dio.get<Map<String, dynamic>>(
      '/auth/registration-options',
      options: Options(headers: {}),
    );

    final companies = response.data?['companies'] as List<dynamic>? ?? [];
    return companies
        .map((item) => RegistrationCompanyOption.fromJson(item as Map<String, dynamic>))
        .toList();
  }

  Future<void> firstLoginChangePassword(String newPassword) async {
    final response = await _dio.post<Map<String, dynamic>>(
      '/auth/first-login-change-password',
      data: {'newPassword': newPassword},
    );
    if (response.statusCode != 200) {
      throw DioException(
        requestOptions: response.requestOptions,
        response: response,
      );
    }
  }

  Future<AuthSession?> tryRefreshSession() async {
    final session = await _secureStorageService.readSession();
    if (session == null) return null;

    try {
      final refreshResponse = await _dio.post<Map<String, dynamic>>(
        '/auth/refresh',
        data: {'refreshToken': session.refreshToken},
        options: Options(headers: {}),
      );

      final updated = AuthSession(
        accessToken: refreshResponse.data!['accessToken'] as String,
        refreshToken: session.refreshToken,
        user: session.user,
      );
      await _secureStorageService.saveSession(updated);
      return updated;
    } catch (_) {
      await _secureStorageService.clearSession();
      return null;
    }
  }

  Future<SyncData> syncMobile() async {
    final response = await _dio.get<Map<String, dynamic>>('/sync/mobile');
    return SyncData.fromJson(response.data!);
  }

  Future<void> logSecretCopy(String secretId) async {
    await _dio.post<void>(
      '/logs/secret-action',
      data: {
        'secretType': 'COMPANY',
        'secretId': secretId,
        'action': 'COPY',
        'platform': 'MOBILE',
      },
    );
  }

  Future<PrivateVaultMetadata> getPrivateVaultStatus() async {
    final response = await _dio.get<Map<String, dynamic>>('/me/private-vault/status');
    return PrivateVaultMetadata.fromJson(response.data!);
  }

  Future<void> initPrivateVault({
    required String salt,
    required Map<String, dynamic> kdfParams,
  }) async {
    await _dio.post<void>(
      '/me/private-vault/init',
      data: {
        'salt': salt,
        'kdfAlgorithm': 'PBKDF2',
        'kdfParams': kdfParams,
      },
    );
  }

  Future<void> createPrivateSecret({
    required String title,
    required String? domain,
    required String? url,
    required String encryptedUsername,
    required String encryptedPassword,
    required String? encryptedNotes,
    required bool useInExtension,
  }) async {
    await _dio.post<void>(
      '/me/private-secrets',
      data: {
        'title': title,
        'domain': domain,
        'url': url,
        'encryptedUsername': encryptedUsername,
        'encryptedPassword': encryptedPassword,
        'encryptedNotes': encryptedNotes,
        'useInExtension': useInExtension,
      },
    );
  }

  Future<void> updatePrivateSecret({
    required String id,
    String? title,
    String? domain,
    String? url,
    String? encryptedUsername,
    String? encryptedPassword,
    String? encryptedNotes,
    bool? useInExtension,
  }) async {
    await _dio.patch<void>(
      '/me/private-secrets/$id',
      data: {
        if (title != null) 'title': title,
        'domain': domain,
        'url': url,
        if (encryptedUsername != null) 'encryptedUsername': encryptedUsername,
        if (encryptedPassword != null) 'encryptedPassword': encryptedPassword,
        'encryptedNotes': encryptedNotes,
        if (useInExtension != null) 'useInExtension': useInExtension,
      },
    );
  }

  Future<void> changePrivateVaultMasterPassword({
    required String salt,
    required Map<String, dynamic> kdfParams,
    required List<Map<String, dynamic>> secretUpdates,
  }) async {
    await _dio.post<void>(
      '/me/private-vault/change-master-password',
      data: {
        'salt': salt,
        'kdfAlgorithm': 'PBKDF2',
        'kdfParams': kdfParams,
        'secretUpdates': secretUpdates,
      },
    );
  }

  Future<void> resetPrivateVault() async {
    await _dio.post<void>('/me/private-vault/reset');
  }

  Future<void> registerNotificationDevice({
    required String token,
    required String platform,
    String? deviceName,
    String? appVersion,
  }) async {
    await _dio.post<void>(
      '/me/notification-devices',
      data: {
        'token': token,
        'platform': platform,
        'deviceName': deviceName,
        'appVersion': appVersion
      },
    );
  }
}
