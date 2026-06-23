import 'dart:convert';

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/crypto/app_encryption_service.dart';
import '../../../core/models/private_secret.dart';
import '../../../core/models/private_vault.dart';
import '../../auth/data/auth_repository.dart';

class PrivateVaultState {
  const PrivateVaultState({
    this.masterPassword,
    this.metadata,
    this.errorMessage,
    this.loading = false,
  });

  final String? masterPassword;
  final PrivateVaultMetadata? metadata;
  final String? errorMessage;
  final bool loading;

  PrivateVaultState copyWith({
    String? masterPassword,
    PrivateVaultMetadata? metadata,
    String? errorMessage,
    bool? loading,
    bool clearError = false,
  }) {
    return PrivateVaultState(
      masterPassword: masterPassword ?? this.masterPassword,
      metadata: metadata ?? this.metadata,
      errorMessage: clearError ? null : errorMessage ?? this.errorMessage,
      loading: loading ?? this.loading,
    );
  }
}

class PrivateVaultController extends StateNotifier<PrivateVaultState> {
  PrivateVaultController(this._repository, this._encryptionService)
      : super(const PrivateVaultState());

  final AuthRepository _repository;
  final AppEncryptionService _encryptionService;

  static const defaultKdfParams = {
    'iterations': 100000,
    'bits': 256,
  };

  Future<void> loadStatus() async {
    try {
      final metadata = await _repository.getPrivateVaultStatus();
      state = state.copyWith(metadata: metadata, clearError: true);
    } catch (error) {
      state = state.copyWith(errorMessage: error.toString());
    }
  }

  Future<void> initVault(String masterPassword) async {
    state = state.copyWith(loading: true, clearError: true);
    try {
      final saltPayload = await _encryptionService.encryptText(
        plainText: 'vault-init',
        password: masterPassword,
      );
      await _repository.initPrivateVault(
        salt: saltPayload['salt'] as String,
        kdfParams: defaultKdfParams,
      );
      state = state.copyWith(
        loading: false,
        masterPassword: masterPassword,
        metadata: PrivateVaultMetadata(
          hasVault: true,
          salt: saltPayload['salt'] as String,
          kdfAlgorithm: 'PBKDF2',
          kdfParams: defaultKdfParams,
        ),
      );
    } catch (error) {
      state = state.copyWith(loading: false, errorMessage: error.toString());
    }
  }

  void rememberMasterPassword(String password) {
    state = state.copyWith(masterPassword: password);
  }

  void clearMasterPassword() {
    state = state.copyWith(masterPassword: '');
  }

  Future<void> changeMasterPassword({
    required List<PrivateSecretRecord> records,
    required String currentPassword,
    required String newPassword,
  }) async {
    state = state.copyWith(loading: true, clearError: true);
    try {
      final secretUpdates = <Map<String, dynamic>>[];

      for (final record in records) {
        final username = await _encryptionService.decryptText(
          payload: record.encryptedUsername,
          password: currentPassword,
        );
        final password = await _encryptionService.decryptText(
          payload: record.encryptedPassword,
          password: currentPassword,
        );
        final notes = record.encryptedNotes == null
            ? null
            : await _encryptionService.decryptText(
                payload: record.encryptedNotes!,
                password: currentPassword,
              );

        secretUpdates.add({
          'id': record.id,
          'encryptedUsername': jsonEncode(
            await _encryptionService.encryptText(
              plainText: username,
              password: newPassword,
            ),
          ),
          'encryptedPassword': jsonEncode(
            await _encryptionService.encryptText(
              plainText: password,
              password: newPassword,
            ),
          ),
          'encryptedNotes': notes == null
              ? null
              : jsonEncode(
                  await _encryptionService.encryptText(
                    plainText: notes,
                    password: newPassword,
                  ),
                ),
        });
      }

      final saltPayload = await _encryptionService.encryptText(
        plainText: 'vault-init',
        password: newPassword,
      );

      await _repository.changePrivateVaultMasterPassword(
        salt: saltPayload['salt'] as String,
        kdfParams: defaultKdfParams,
        secretUpdates: secretUpdates,
      );

      state = state.copyWith(
        loading: false,
        masterPassword: newPassword,
        metadata: PrivateVaultMetadata(
          hasVault: true,
          salt: saltPayload['salt'] as String,
          kdfAlgorithm: 'PBKDF2',
          kdfParams: defaultKdfParams,
        ),
      );
    } catch (error) {
      state = state.copyWith(loading: false, errorMessage: error.toString());
      rethrow;
    }
  }

  Future<void> addPrivateSecret({
    required String title,
    required String username,
    required String password,
    String? url,
    String? domain,
    String? notes,
    required bool useInExtension,
  }) async {
    final masterPassword = state.masterPassword;
    if (masterPassword == null || masterPassword.isEmpty) {
      throw Exception('Master password is required.');
    }

    final encryptedUsername = jsonEncode(
      await _encryptionService.encryptText(
        plainText: username,
        password: masterPassword,
      ),
    );
    final encryptedPassword = jsonEncode(
      await _encryptionService.encryptText(
        plainText: password,
        password: masterPassword,
      ),
    );
    final encryptedNotes = notes == null || notes.isEmpty
        ? null
        : jsonEncode(
            await _encryptionService.encryptText(
              plainText: notes,
              password: masterPassword,
            ),
          );

    await _repository.createPrivateSecret(
      title: title,
      domain: domain,
      url: url,
      encryptedUsername: encryptedUsername,
      encryptedPassword: encryptedPassword,
      encryptedNotes: encryptedNotes,
      useInExtension: useInExtension,
    );
  }

  Future<void> updatePrivateSecret({
    required String id,
    required String title,
    required String username,
    required String password,
    String? url,
    String? domain,
    String? notes,
    required bool useInExtension,
  }) async {
    final masterPassword = state.masterPassword;
    if (masterPassword == null || masterPassword.isEmpty) {
      throw Exception('Master password is required.');
    }

    final encryptedUsername = jsonEncode(
      await _encryptionService.encryptText(
        plainText: username,
        password: masterPassword,
      ),
    );
    final encryptedPassword = jsonEncode(
      await _encryptionService.encryptText(
        plainText: password,
        password: masterPassword,
      ),
    );
    final encryptedNotes = notes == null || notes.isEmpty
        ? null
        : jsonEncode(
            await _encryptionService.encryptText(
              plainText: notes,
              password: masterPassword,
            ),
          );

    await _repository.updatePrivateSecret(
      id: id,
      title: title,
      domain: domain,
      url: url,
      encryptedUsername: encryptedUsername,
      encryptedPassword: encryptedPassword,
      encryptedNotes: encryptedNotes,
      useInExtension: useInExtension,
    );
  }

  Future<DecryptedPrivateSecret> decryptRecord(PrivateSecretRecord record) async {
    final masterPassword = state.masterPassword;
    if (masterPassword == null || masterPassword.isEmpty) {
      throw Exception('Master password not available.');
    }

    final username = await _encryptionService.decryptText(
      payload: record.encryptedUsername,
      password: masterPassword,
    );
    final password = await _encryptionService.decryptText(
      payload: record.encryptedPassword,
      password: masterPassword,
    );
    final notes = record.encryptedNotes == null
        ? null
        : await _encryptionService.decryptText(
            payload: record.encryptedNotes!,
            password: masterPassword,
          );

    return DecryptedPrivateSecret(
      title: record.title,
      username: username,
      password: password,
      url: record.url,
      domain: record.domain,
      notes: notes,
      useInExtension: record.useInExtension,
    );
  }

  Future<void> resetVault() async {
    await _repository.resetPrivateVault();
    state = const PrivateVaultState();
  }
}
