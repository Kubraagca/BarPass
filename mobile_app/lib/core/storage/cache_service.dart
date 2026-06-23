import 'dart:convert';

import 'package:hive/hive.dart';

import '../crypto/app_encryption_service.dart';
import '../models/sync_data.dart';
import 'secure_storage_service.dart';

class CacheService {
  CacheService(this._secureStorageService, this._encryptionService);

  final SecureStorageService _secureStorageService;
  final AppEncryptionService _encryptionService;

  static const _boxName = 'Vaultora_cache';
  static const _syncKey = 'sync_payload';

  Future<void> saveSyncData(SyncData syncData) async {
    final box = await Hive.openBox<String>(_boxName);
    final cacheKey = await _secureStorageService.getOrCreateCacheKey();
    final encrypted = await _encryptionService.encryptCache(
      plainText: jsonEncode(syncData.toJson()),
      cacheKeyBase64: cacheKey,
    );
    await box.put(_syncKey, encrypted);
  }

  Future<SyncData?> readSyncData() async {
    final box = await Hive.openBox<String>(_boxName);
    final encrypted = box.get(_syncKey);
    if (encrypted == null) {
      return null;
    }

    final cacheKey = await _secureStorageService.getOrCreateCacheKey();
    final decrypted = await _encryptionService.decryptCache(
      payload: encrypted,
      cacheKeyBase64: cacheKey,
    );

    return SyncData.fromJson(Map<String, dynamic>.from(jsonDecode(decrypted) as Map));
  }

  Future<void> clear() async {
    final box = await Hive.openBox<String>(_boxName);
    await box.clear();
  }
}
