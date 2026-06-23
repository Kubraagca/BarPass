import 'package:dio/dio.dart';

String formatApiErrorMessage(Object error) {
  if (error is DioException) {
    final data = error.response?.data;
    if (data is Map<String, dynamic>) {
      final errorPayload = data['error'];
      if (errorPayload is Map<String, dynamic>) {
        final details = errorPayload['details'];
        if (details is Map<String, dynamic>) {
          final fieldErrors = details['fieldErrors'];
          if (fieldErrors is Map<String, dynamic>) {
            final messages = <String>[];
            for (final value in fieldErrors.values) {
              if (value is List && value.isNotEmpty) {
                messages.add(value.first.toString());
              }
            }
            if (messages.isNotEmpty) {
              return messages.join('\n');
            }
          }
        }

        final message = errorPayload['message'];
        if (message is String && message.isNotEmpty) {
          return message;
        }
      }
    }

    return error.message ?? 'Request failed.';
  }

  return error.toString();
}
