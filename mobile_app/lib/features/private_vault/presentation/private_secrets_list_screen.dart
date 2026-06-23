import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/models/private_secret.dart';
import '../../../core/router/app_router.dart';
import '../../../providers/app_providers.dart';

class PrivateSecretsListScreen extends ConsumerStatefulWidget {
  const PrivateSecretsListScreen({super.key});

  @override
  ConsumerState<PrivateSecretsListScreen> createState() => _PrivateSecretsListScreenState();
}

class _PrivateSecretsListScreenState extends ConsumerState<PrivateSecretsListScreen> {
  String _masterPasswordInput = '';
  String? _unlockError;
  bool _unlocking = false;

  Future<void> _unlockVault(List<PrivateSecretRecord> privateSecrets) async {
    setState(() {
      _unlocking = true;
      _unlockError = null;
    });

    ref.read(privateVaultControllerProvider.notifier).rememberMasterPassword(_masterPasswordInput);

    try {
      if (privateSecrets.isNotEmpty) {
        await ref.read(privateVaultControllerProvider.notifier).decryptRecord(privateSecrets.first);
      }
    } catch (_) {
      ref.read(privateVaultControllerProvider.notifier).clearMasterPassword();
      if (!mounted) return;
      setState(() {
        _unlockError = 'Ana şifre yanlış veya bu kayıtlarla eşleşmiyor.';
      });
    } finally {
      if (mounted) {
        setState(() {
          _unlocking = false;
        });
      }
    }
  }

  Future<void> _showSecretDetails(
    PrivateSecretRecord record,
    DecryptedPrivateSecret secret,
  ) async {
    var revealPassword = false;

    await showDialog<void>(
      context: context,
      builder: (context) {
        return StatefulBuilder(
          builder: (context, setDialogState) {
            return AlertDialog(
              title: Text(secret.title),
              content: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    SelectableText('Kullanıcı adı: ${secret.username}'),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        Expanded(
                          child: SelectableText(
                            'Şifre: ${revealPassword ? secret.password : '••••••••'}',
                          ),
                        ),
                        IconButton(
                          onPressed: () {
                            setDialogState(() {
                              revealPassword = !revealPassword;
                            });
                          },
                          icon: Icon(revealPassword ? Icons.visibility_off : Icons.visibility),
                        ),
                        IconButton(
                          onPressed: () async {
                            await Clipboard.setData(ClipboardData(text: secret.password));
                            if (!context.mounted) return;
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(content: Text('Şifre kopyalandı.')),
                            );
                          },
                          icon: const Icon(Icons.copy),
                        ),
                      ],
                    ),
                    if (secret.domain != null) ...[
                      const SizedBox(height: 12),
                      SelectableText('Domain: ${secret.domain}'),
                    ],
                    if (secret.url != null) ...[
                      const SizedBox(height: 12),
                      SelectableText('URL: ${secret.url}'),
                    ],
                    if (secret.notes != null && secret.notes!.isNotEmpty) ...[
                      const SizedBox(height: 12),
                      SelectableText('Notlar: ${secret.notes}'),
                    ],
                  ],
                ),
              ),
              actions: [
                TextButton(
                  onPressed: () {
                    Navigator.of(context).pop();
                    openEditPrivateSecret(this.context, record: record, secret: secret);
                  },
                  child: const Text('Düzenle'),
                ),
                TextButton(
                  onPressed: () => Navigator.of(context).pop(),
                  child: const Text('Kapat'),
                ),
              ],
            );
          },
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    ref.watch(syncControllerProvider);
    final syncData = ref.read(syncControllerProvider.notifier).currentData;
    final vaultState = ref.watch(privateVaultControllerProvider);
    final privateSecrets = syncData?.privateSecrets ?? [];
    final hasVault = vaultState.metadata?.hasVault ?? syncData?.privateVault.hasVault ?? false;

    return ScreenScaffold(
      title: 'Özel Kasa',
      actions: [
        IconButton(
          onPressed: hasVault ? () => openAddPrivateSecret(context) : null,
          icon: const Icon(Icons.add),
        ),
      ],
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (!hasVault)
            FilledButton(
              onPressed: () => openPrivateVaultSetup(context),
              child: const Text('Özel kasayı kur'),
            )
          else ...[
            TextField(
              decoration: const InputDecoration(labelText: 'Ana şifre'),
              obscureText: true,
              onChanged: (value) {
                _masterPasswordInput = value;
              },
            ),
            const SizedBox(height: 8),
            OutlinedButton(
              onPressed: _unlocking ? null : () => _unlockVault(privateSecrets),
              child: Text(_unlocking ? 'Açılıyor...' : 'Kasayı aç'),
            ),
            if (_unlockError != null) ...[
              const SizedBox(height: 8),
              Text(_unlockError!, style: const TextStyle(color: Colors.red)),
            ],
          ],
          const SizedBox(height: 12),
          Expanded(
            child: privateSecrets.isEmpty
                ? const Center(child: Text('Özel kayıt bulunamadı.'))
                : ListView.separated(
                    itemCount: privateSecrets.length,
                    separatorBuilder: (context, index) => const SizedBox(height: 8),
                    itemBuilder: (context, index) {
                      final record = privateSecrets[index];
                      return FutureBuilder<DecryptedPrivateSecret>(
                        future: vaultState.masterPassword == null
                            ? null
                            : ref.read(privateVaultControllerProvider.notifier).decryptRecord(record),
                        builder: (context, snapshot) {
                          final decrypted = snapshot.data;
                          final hasDecryptionError = snapshot.hasError;
                          return Card(
                            child: ListTile(
                              title: Text(record.title),
                              subtitle: Text(
                                hasDecryptionError || decrypted == null
                                    ? 'Kilitli'
                                    : '${decrypted.username} - ${decrypted.domain ?? decrypted.url ?? '-'}',
                              ),
                              trailing: decrypted == null ? null : const Icon(Icons.chevron_right),
                              onTap: decrypted == null ? null : () => _showSecretDetails(record, decrypted),
                            ),
                          );
                        },
                      );
                    },
                  ),
          ),
        ],
      ),
    );
  }
}
