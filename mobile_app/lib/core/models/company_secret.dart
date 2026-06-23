class CompanySecret {
  const CompanySecret({
    required this.id,
    required this.companyId,
    required this.title,
    required this.username,
    required this.password,
    required this.url,
    required this.domain,
    required this.notes,
    required this.useInExtension,
    required this.version,
    required this.keyVersion,
  });

  final String id;
  final String companyId;
  final String title;
  final String username;
  final String password;
  final String? url;
  final String? domain;
  final String? notes;
  final bool useInExtension;
  final int version;
  final int keyVersion;

  factory CompanySecret.fromJson(Map<String, dynamic> json) {
    return CompanySecret(
      id: json['id'] as String,
      companyId: json['companyId'] as String,
      title: json['title'] as String,
      username: json['username'] as String,
      password: json['password'] as String,
      url: json['url'] as String?,
      domain: json['domain'] as String?,
      notes: json['notes'] as String?,
      useInExtension: json['useInExtension'] as bool? ?? false,
      version: json['version'] as int? ?? 1,
      keyVersion: json['keyVersion'] as int? ?? 1,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'companyId': companyId,
        'title': title,
        'username': username,
        'password': password,
        'url': url,
        'domain': domain,
        'notes': notes,
        'useInExtension': useInExtension,
        'version': version,
        'keyVersion': keyVersion,
      };
}
