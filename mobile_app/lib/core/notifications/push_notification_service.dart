import 'dart:io';

import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';

import '../../features/auth/data/auth_repository.dart';

typedef RemoteUpdateCallback = Future<void> Function();
typedef PushRegistrationStatusCallback = void Function(PushRegistrationStatus status);

class PushRegistrationStatus {
  const PushRegistrationStatus({
    required this.success,
    required this.message,
    this.tokenPreview,
  });

  final bool success;
  final String message;
  final String? tokenPreview;
}

@pragma('vm:entry-point')
Future<void> firebaseMessagingBackgroundHandler(RemoteMessage message) async {
  try {
    await Firebase.initializeApp();
  } catch (_) {
    // Firebase native config may be missing in local development.
  }
}

class PushNotificationService {
  PushNotificationService(
    this._repository, {
    this.onRemoteUpdate,
    this.onRegistrationStatusChanged,
  });

  final AuthRepository _repository;
  final RemoteUpdateCallback? onRemoteUpdate;
  final PushRegistrationStatusCallback? onRegistrationStatusChanged;
  final FlutterLocalNotificationsPlugin _localNotifications = FlutterLocalNotificationsPlugin();
  bool _initialized = false;
  bool _firebaseAvailable = false;

  Future<void> initialize() async {
    if (_initialized) {
      return;
    }
    _initialized = true;

    try {
      await Firebase.initializeApp();
      _firebaseAvailable = true;
    } catch (error) {
      debugPrint('Firebase initialize skipped: $error');
      onRegistrationStatusChanged?.call(
        const PushRegistrationStatus(
          success: false,
          message: 'Firebase başlatılamadı. Push bildirimi devreye girmedi.',
        ),
      );
      return;
    }

    FirebaseMessaging.onBackgroundMessage(firebaseMessagingBackgroundHandler);

    const androidSettings = AndroidInitializationSettings('@mipmap/ic_launcher');
    const initSettings = InitializationSettings(android: androidSettings);
    await _localNotifications.initialize(initSettings);

    const channel = AndroidNotificationChannel(
      'barpass_default',
      'BarPass Notifications',
      description: 'BarPass uygulama bildirimleri',
      importance: Importance.high,
    );

    await _localNotifications
        .resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>()
        ?.createNotificationChannel(channel);

    await FirebaseMessaging.instance.requestPermission(
      alert: true,
      badge: true,
      sound: true,
      provisional: false,
    );

    FirebaseMessaging.onMessage.listen((message) async {
      await _handleForegroundMessage(message);
      await _handleRemoteUpdate(message);
    });

    FirebaseMessaging.onMessageOpenedApp.listen((message) async {
      debugPrint('Notification opened: ${message.messageId}');
      await _handleRemoteUpdate(message);
    });

    final initialMessage = await FirebaseMessaging.instance.getInitialMessage();
    if (initialMessage != null) {
      await _handleRemoteUpdate(initialMessage);
    }
  }

  Future<void> registerCurrentDevice() async {
    if (!_initialized) {
      await initialize();
    }

    if (!_firebaseAvailable) {
      onRegistrationStatusChanged?.call(
        const PushRegistrationStatus(
          success: false,
          message: 'Firebase aktif değil. Cihaz push için kaydedilemedi.',
        ),
      );
      return;
    }

    String? token;
    try {
      token = await FirebaseMessaging.instance.getToken();
    } catch (error) {
      debugPrint('FCM token alınamadı: $error');
      onRegistrationStatusChanged?.call(
        PushRegistrationStatus(
          success: false,
          message: 'FCM token alınamadı: $error',
        ),
      );
      return;
    }

    if (token == null || token.isEmpty) {
      onRegistrationStatusChanged?.call(
        const PushRegistrationStatus(
          success: false,
          message: 'FCM token boş döndü. Push bildirimi hazır değil.',
        ),
      );
      return;
    }

    try {
      await _repository.registerNotificationDevice(
        token: token,
        platform: Platform.isAndroid ? 'ANDROID' : 'IOS',
        deviceName: Platform.isAndroid ? 'Android Device' : 'iPhone',
        appVersion: '1.0.0',
      );
      onRegistrationStatusChanged?.call(
        PushRegistrationStatus(
          success: true,
          message: 'Push cihaz kaydı tamamlandı.',
          tokenPreview: '${token.substring(0, token.length > 12 ? 12 : token.length)}...',
        ),
      );
    } catch (error) {
      debugPrint('FCM token backend kaydı başarısız: $error');
      onRegistrationStatusChanged?.call(
        PushRegistrationStatus(
          success: false,
          message: 'FCM token backend kaydı başarısız: $error',
          tokenPreview: '${token.substring(0, token.length > 12 ? 12 : token.length)}...',
        ),
      );
      return;
    }

    FirebaseMessaging.instance.onTokenRefresh.listen((nextToken) async {
      try {
        await _repository.registerNotificationDevice(
          token: nextToken,
          platform: Platform.isAndroid ? 'ANDROID' : 'IOS',
          deviceName: Platform.isAndroid ? 'Android Device' : 'iPhone',
          appVersion: '1.0.0',
        );
        onRegistrationStatusChanged?.call(
          PushRegistrationStatus(
            success: true,
            message: 'Push token yenilendi ve backend kaydı güncellendi.',
            tokenPreview: '${nextToken.substring(0, nextToken.length > 12 ? 12 : nextToken.length)}...',
          ),
        );
      } catch (error) {
        debugPrint('Notification token refresh failed: $error');
        onRegistrationStatusChanged?.call(
          PushRegistrationStatus(
            success: false,
            message: 'Push token yenileme kaydı başarısız: $error',
            tokenPreview: '${nextToken.substring(0, nextToken.length > 12 ? 12 : nextToken.length)}...',
          ),
        );
      }
    });
  }

  Future<void> _handleForegroundMessage(RemoteMessage message) async {
    final notification = message.notification;
    if (notification == null) {
      return;
    }

    await _localNotifications.show(
      notification.hashCode,
      notification.title,
      notification.body,
      const NotificationDetails(
        android: AndroidNotificationDetails(
          'barpass_default',
          'BarPass Notifications',
          channelDescription: 'BarPass uygulama bildirimleri',
          importance: Importance.high,
          priority: Priority.high,
        ),
      ),
    );
  }

  Future<void> _handleRemoteUpdate(RemoteMessage message) async {
    if (onRemoteUpdate == null) {
      return;
    }

    try {
      await onRemoteUpdate!.call();
      debugPrint('Push sonrası sync tamamlandı: ${message.messageId}');
    } catch (error) {
      debugPrint('Push sonrası sync başarısız: $error');
    }
  }
}
