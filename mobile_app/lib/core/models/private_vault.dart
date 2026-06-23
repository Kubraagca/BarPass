class PrivateVaultMetadata {
  const PrivateVaultMetadata({
    required this.hasVault,
    this.salt,
    this.kdfAlgorithm,
    this.kdfParams,
  });

  final bool hasVault;
  final String? salt;
  final String? kdfAlgorithm;
  final Map<String, dynamic>? kdfParams;

  factory PrivateVaultMetadata.fromJson(Map<String, dynamic> json) {
    final vault = json['vault'] as Map<String, dynamic>?;
    return PrivateVaultMetadata(
      hasVault: json['hasVault'] as bool? ?? false,
      salt: vault?['salt'] as String?,
      kdfAlgorithm: vault?['kdfAlgorithm'] as String?,
      kdfParams: vault?['kdfParams'] == null
          ? null
          : Map<String, dynamic>.from(vault!['kdfParams'] as Map),
    );
  }

  Map<String, dynamic> toJson() => {
        'hasVault': hasVault,
        'vault': hasVault
            ? {
                'salt': salt,
                'kdfAlgorithm': kdfAlgorithm,
                'kdfParams': kdfParams,
              }
            : null,
      };
}
