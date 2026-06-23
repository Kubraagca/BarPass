class PrivateSecretRecord {
  const PrivateSecretRecord({
    required this.id,
    required this.userId,
    required this.title,
    required this.domain,
    required this.url,
    required this.encryptedUsername,
    required this.encryptedPassword,
    required this.encryptedNotes,
    required this.useInExtension,
    required this.version,
  });

  final String id;
  final String userId;
  final String title;
  final String? domain;
  final String? url;
  final String encryptedUsername;
  final String encryptedPassword;
  final String? encryptedNotes;
  final bool useInExtension;
  final int version;

  factory PrivateSecretRecord.fromJson(Map<String, dynamic> json) {
    return PrivateSecretRecord(
      id: json['id'] as String,
      userId: json['userId'] as String,
      title: json['title'] as String,
      domain: json['domain'] as String?,
      url: json['url'] as String?,
      encryptedUsername: json['encryptedUsername'] as String,
      encryptedPassword: json['encryptedPassword'] as String,
      encryptedNotes: json['encryptedNotes'] as String?,
      useInExtension: json['useInExtension'] as bool? ?? false,
      version: json['version'] as int? ?? 1,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'userId': userId,
        'title': title,
        'domain': domain,
        'url': url,
        'encryptedUsername': encryptedUsername,
        'encryptedPassword': encryptedPassword,
        'encryptedNotes': encryptedNotes,
        'useInExtension': useInExtension,
        'version': version,
      };
}

class DecryptedPrivateSecret {
  const DecryptedPrivateSecret({
    required this.title,
    required this.username,
    required this.password,
    required this.url,
    required this.domain,
    required this.notes,
    required this.useInExtension,
  });

  final String title;
  final String username;
  final String password;
  final String? url;
  final String? domain;
  final String? notes;
  final bool useInExtension;
}
