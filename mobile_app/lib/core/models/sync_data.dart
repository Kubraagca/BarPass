import 'company_secret.dart';
import 'private_secret.dart';
import 'private_vault.dart';

class SyncUser {
  const SyncUser({
    required this.id,
    required this.companyId,
    required this.departmentId,
    required this.role,
    required this.status,
  });

  final String id;
  final String? companyId;
  final String? departmentId;
  final String role;
  final String status;

  factory SyncUser.fromJson(Map<String, dynamic> json) {
    return SyncUser(
      id: json['id'] as String,
      companyId: json['companyId'] as String?,
      departmentId: json['departmentId'] as String?,
      role: json['role'] as String? ?? 'EMPLOYEE',
      status: json['status'] as String? ?? 'ACTIVE',
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'companyId': companyId,
        'departmentId': departmentId,
        'role': role,
        'status': status,
      };
}

class SyncData {
  const SyncData({
    required this.platform,
    required this.syncedAt,
    required this.user,
    required this.companySecrets,
    required this.privateSecrets,
    required this.privateVault,
  });

  final String platform;
  final DateTime syncedAt;
  final SyncUser user;
  final List<CompanySecret> companySecrets;
  final List<PrivateSecretRecord> privateSecrets;
  final PrivateVaultMetadata privateVault;

  factory SyncData.fromJson(Map<String, dynamic> json) {
    return SyncData(
      platform: json['platform'] as String,
      syncedAt: DateTime.parse(json['syncedAt'] as String),
      user: SyncUser.fromJson(Map<String, dynamic>.from(json['user'] as Map)),
      companySecrets: ((json['companySecrets'] as List<dynamic>? ?? <dynamic>[])
          .map((item) => CompanySecret.fromJson(Map<String, dynamic>.from(item as Map)))
          .toList()),
      privateSecrets: ((json['privateSecrets'] as List<dynamic>? ?? <dynamic>[])
          .map((item) => PrivateSecretRecord.fromJson(Map<String, dynamic>.from(item as Map)))
          .toList()),
      privateVault: PrivateVaultMetadata.fromJson(
        Map<String, dynamic>.from(json['privateVault'] as Map? ?? <String, dynamic>{}),
      ),
    );
  }

  Map<String, dynamic> toJson() => {
        'platform': platform,
        'syncedAt': syncedAt.toIso8601String(),
        'user': user.toJson(),
        'companySecrets': companySecrets.map((item) => item.toJson()).toList(),
        'privateSecrets': privateSecrets.map((item) => item.toJson()).toList(),
        'privateVault': privateVault.toJson(),
      };
}
