import 'dart:convert';
import 'dart:math';
import 'dart:typed_data';

import 'package:cryptography/cryptography.dart';

class AppEncryptionService {
  AppEncryptionService()
      : _aesGcm = AesGcm.with256bits(),
        _pbkdf2 = Pbkdf2(
          macAlgorithm: Hmac.sha256(),
          iterations: 100000,
          bits: 256,
        );

  final AesGcm _aesGcm;
  final Pbkdf2 _pbkdf2;

  Uint8List randomBytes(int length) {
    final random = Random.secure();
    return Uint8List.fromList(List<int>.generate(length, (_) => random.nextInt(256)));
  }

  Future<SecretKey> _secretKeyFromRaw(Uint8List bytes) async {
    return SecretKey(bytes);
  }

  Future<SecretKey> derivePrivateVaultKey({
    required String password,
    required Uint8List salt,
  }) async {
    return _pbkdf2.deriveKeyFromPassword(
      password: password,
      nonce: salt,
    );
  }

  Future<Map<String, dynamic>> encryptText({
    required String plainText,
    required String password,
  }) async {
    final salt = randomBytes(16);
    final nonce = randomBytes(12);
    final secretKey = await derivePrivateVaultKey(password: password, salt: salt);
    final secretBox = await _aesGcm.encrypt(
      utf8.encode(plainText),
      secretKey: secretKey,
      nonce: nonce,
    );

    return {
      'iv': base64Encode(secretBox.nonce),
      'salt': base64Encode(salt),
      'cipherText': base64Encode(secretBox.cipherText),
      'mac': base64Encode(secretBox.mac.bytes),
    };
  }

  Future<String> decryptText({
    required String payload,
    required String password,
  }) async {
    final json = Map<String, dynamic>.from(jsonDecode(payload) as Map);
    final salt = base64Decode(json['salt'] as String);
    final nonce = base64Decode(json['iv'] as String);
    final cipherText = base64Decode(json['cipherText'] as String);
    final mac = Mac(base64Decode(json['mac'] as String));
    final secretKey = await derivePrivateVaultKey(password: password, salt: Uint8List.fromList(salt));
    final plainBytes = await _aesGcm.decrypt(
      SecretBox(cipherText, nonce: nonce, mac: mac),
      secretKey: secretKey,
    );

    return utf8.decode(plainBytes);
  }

  Future<String> encryptCache({
    required String plainText,
    required String cacheKeyBase64,
  }) async {
    final nonce = randomBytes(12);
    final keyBytes = base64Decode(cacheKeyBase64);
    final secretKey = await _secretKeyFromRaw(Uint8List.fromList(keyBytes));
    final secretBox = await _aesGcm.encrypt(
      utf8.encode(plainText),
      secretKey: secretKey,
      nonce: nonce,
    );

    return jsonEncode({
      'iv': base64Encode(secretBox.nonce),
      'cipherText': base64Encode(secretBox.cipherText),
      'mac': base64Encode(secretBox.mac.bytes),
    });
  }

  Future<String> decryptCache({
    required String payload,
    required String cacheKeyBase64,
  }) async {
    final json = Map<String, dynamic>.from(jsonDecode(payload) as Map);
    final keyBytes = base64Decode(cacheKeyBase64);
    final secretKey = await _secretKeyFromRaw(Uint8List.fromList(keyBytes));
    final plainBytes = await _aesGcm.decrypt(
      SecretBox(
        base64Decode(json['cipherText'] as String),
        nonce: base64Decode(json['iv'] as String),
        mac: Mac(base64Decode(json['mac'] as String)),
      ),
      secretKey: secretKey,
    );
    return utf8.decode(plainBytes);
  }
}
