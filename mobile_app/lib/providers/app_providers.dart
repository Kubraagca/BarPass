import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/crypto/app_encryption_service.dart';
import '../core/network/api_client.dart';
import '../core/notifications/push_notification_service.dart';
import '../core/storage/cache_service.dart';
import '../core/storage/secure_storage_service.dart';
import '../features/auth/data/auth_repository.dart';
import '../features/auth/presentation/session_controller.dart';
import '../features/private_vault/presentation/private_vault_controller.dart';
import '../features/sync/presentation/sync_controller.dart';

final secureStorageProvider = Provider<SecureStorageService>((ref) {
  return SecureStorageService();
});

final encryptionServiceProvider = Provider<AppEncryptionService>((ref) {
  return AppEncryptionService();
});

final cacheServiceProvider = Provider<CacheService>((ref) {
  return CacheService(
    ref.read(secureStorageProvider),
    ref.read(encryptionServiceProvider),
  );
});

final apiClientProvider = Provider<ApiClient>((ref) {
  return ApiClient(ref, ref.read(secureStorageProvider));
});

final authRepositoryProvider = Provider<AuthRepository>((ref) {
  return AuthRepository(
    ref.read(apiClientProvider).dio,
    ref.read(secureStorageProvider),
  );
});

final pushRegistrationStatusProvider = StateProvider<PushRegistrationStatus?>((ref) => null);

final pushNotificationServiceProvider = Provider<PushNotificationService>((ref) {
  return PushNotificationService(
    ref.read(authRepositoryProvider),
    onRemoteUpdate: () async {
      await ref.read(syncControllerProvider.notifier).sync();
    },
    onRegistrationStatusChanged: (status) {
      ref.read(pushRegistrationStatusProvider.notifier).state = status;
    },
  );
});

final sessionControllerProvider = StateNotifierProvider<SessionController, SessionState>((ref) {
  return SessionController(
    ref.read(authRepositoryProvider),
    ref.read(pushNotificationServiceProvider),
  );
});

final syncControllerProvider = StateNotifierProvider<SyncController, AsyncValue<void>>((ref) {
  return SyncController(
    ref.read(authRepositoryProvider),
    ref.read(cacheServiceProvider),
  );
});

final privateVaultControllerProvider =
    StateNotifierProvider<PrivateVaultController, PrivateVaultState>((ref) {
  return PrivateVaultController(
    ref.read(authRepositoryProvider),
    ref.read(encryptionServiceProvider),
  );
});
