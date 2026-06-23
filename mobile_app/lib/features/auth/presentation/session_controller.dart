import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter/foundation.dart';

import '../../../core/models/auth_models.dart';
import '../../../core/notifications/push_notification_service.dart';
import '../data/auth_repository.dart';

class SessionState {
  const SessionState({
    required this.loading,
    this.session,
    this.errorMessage,
  });

  final bool loading;
  final AuthSession? session;
  final String? errorMessage;

  bool get isAuthenticated => session != null;

  SessionState copyWith({
    bool? loading,
    AuthSession? session,
    String? errorMessage,
    bool clearError = false,
  }) {
    return SessionState(
      loading: loading ?? this.loading,
      session: session ?? this.session,
      errorMessage: clearError ? null : errorMessage ?? this.errorMessage,
    );
  }
}

class SessionController extends StateNotifier<SessionState> {
  SessionController(this._repository, this._pushNotificationService)
      : super(const SessionState(loading: true));

  final AuthRepository _repository;
  final PushNotificationService _pushNotificationService;

  Future<void> restore() async {
    final session = await _repository.restoreSession();
    if (session != null) {
      try {
        await _pushNotificationService.registerCurrentDevice();
      } catch (error) {
        debugPrint('Push device restore kaydı atlandı: $error');
      }
    }
    state = SessionState(loading: false, session: session);
  }

  Future<AuthSession?> login({
    required String email,
    required String password,
  }) async {
    state = state.copyWith(loading: true, clearError: true);
    try {
      final session = await _repository.login(email: email, password: password);
      try {
        await _pushNotificationService.registerCurrentDevice();
      } catch (error) {
        debugPrint('Push device login kaydı atlandı: $error');
      }
      state = SessionState(loading: false, session: session);
      return session;
    } catch (error) {
      state = SessionState(loading: false, errorMessage: error.toString());
      return null;
    }
  }

  Future<void> clearSession() async {
    await _repository.logoutLocal();
    state = const SessionState(loading: false, session: null);
  }
}
