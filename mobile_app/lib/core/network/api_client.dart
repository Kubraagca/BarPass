import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../config/app_config.dart';
import '../storage/secure_storage_service.dart';
import '../../providers/app_providers.dart';

class ApiClient {
  ApiClient(this._ref, this._secureStorageService)
      : dio = Dio(
          BaseOptions(
            baseUrl: AppConfig.apiUrl,
            connectTimeout: const Duration(seconds: 15),
            receiveTimeout: const Duration(seconds: 15),
            headers: {'Content-Type': 'application/json'},
          ),
        ) {
    dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) async {
          final session = await _secureStorageService.readSession();
          if (session != null) {
            options.headers['Authorization'] = 'Bearer ${session.accessToken}';
          }
          handler.next(options);
        },
        onError: (error, handler) async {
          if (error.response?.statusCode == 401 &&
              error.requestOptions.path != '/auth/refresh' &&
              error.requestOptions.extra['retried'] != true) {
            final refreshed = await _ref.read(authRepositoryProvider).tryRefreshSession();
            if (refreshed != null) {
              error.requestOptions.headers['Authorization'] = 'Bearer ${refreshed.accessToken}';
              error.requestOptions.extra['retried'] = true;
              final clone = await dio.fetch(error.requestOptions);
              return handler.resolve(clone);
            }

            await _ref.read(sessionControllerProvider.notifier).clearSession();
          }

          handler.next(error);
        },
      ),
    );
  }

  final Ref _ref;
  final SecureStorageService _secureStorageService;
  final Dio dio;
}
