import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/models/sync_data.dart';
import '../../../core/storage/cache_service.dart';
import '../../auth/data/auth_repository.dart';

class SyncController extends StateNotifier<AsyncValue<void>> {
  SyncController(this._repository, this._cacheService) : super(const AsyncData(null));

  final AuthRepository _repository;
  final CacheService _cacheService;

  SyncData? currentData;

  Future<SyncData?> sync() async {
    state = const AsyncLoading();
    try {
      final data = await _repository.syncMobile();
      await _cacheService.saveSyncData(data);
      currentData = data;
      state = const AsyncData(null);
      return data;
    } catch (_) {
      final cached = await _cacheService.readSyncData();
      currentData = cached;
      state = const AsyncData(null);
      return cached;
    }
  }
}
