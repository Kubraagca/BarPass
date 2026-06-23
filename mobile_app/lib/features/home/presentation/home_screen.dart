import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/router/app_router.dart';
import '../../../providers/app_providers.dart';

class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final pushStatus = ref.watch(pushRegistrationStatusProvider);

    return ScreenScaffold(
      title: 'Ana Sayfa',
      actions: [
        IconButton(
          onPressed: () async {
            await ref.read(syncControllerProvider.notifier).sync();
            if (context.mounted) {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('Eşitleme tamamlandı.')),
              );
            }
          },
          icon: const Icon(Icons.sync),
        ),
      ],
      child: ListView(
        children: [
          if (pushStatus != null)
            Card(
              color: pushStatus.success ? Colors.green.shade50 : Colors.orange.shade50,
              child: ListTile(
                leading: Icon(
                  pushStatus.success ? Icons.notifications_active : Icons.warning_amber_rounded,
                  color: pushStatus.success ? Colors.green : Colors.orange,
                ),
                title: Text(pushStatus.success ? 'Push bildirimi hazır' : 'Push bildirimi hazır değil'),
                subtitle: Text(
                  pushStatus.tokenPreview == null
                      ? pushStatus.message
                      : '${pushStatus.message}\nToken: ${pushStatus.tokenPreview}',
                ),
                isThreeLine: pushStatus.tokenPreview != null,
              ),
            ),
          Card(
            child: ListTile(
              leading: const Icon(Icons.lock_outline),
              title: const Text('Şirket Şifreleri'),
              subtitle: const Text('Yetkili şirket şifrelerini görüntüle'),
              onTap: () => openCompanySecrets(context),
            ),
          ),
          Card(
            child: ListTile(
              leading: const Icon(Icons.vpn_key_outlined),
              title: const Text('Özel Kasa'),
              subtitle: const Text('Kişisel şifre kasanı yönet'),
              onTap: () => openPrivateSecrets(context),
            ),
          ),
          Card(
            child: ListTile(
              leading: const Icon(Icons.settings_outlined),
              title: const Text('Ayarlar'),
              subtitle: const Text('Çıkış, eşitleme ve sıfırlama işlemleri'),
              onTap: () => openSettings(context),
            ),
          ),
        ],
      ),
    );
  }
}
