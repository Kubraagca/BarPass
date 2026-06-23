import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/router/app_router.dart';
import '../../../providers/app_providers.dart';

class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return ScreenScaffold(
      title: 'Ana Sayfa',
      actions: [
        IconButton(
          onPressed: () async {
            await ref.read(syncControllerProvider.notifier).sync();
            if (context.mounted) {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('Eþitleme tamamlandý.')),
              );
            }
          },
          icon: const Icon(Icons.sync),
        ),
      ],
      child: ListView(
        children: [
          Card(
            child: ListTile(
              leading: const Icon(Icons.lock_outline),
              title: const Text('Þirket Þifreleri'),
              subtitle: const Text('Yetkili þirket þifrelerini görüntüle'),
              onTap: () => openCompanySecrets(context),
            ),
          ),
          Card(
            child: ListTile(
              leading: const Icon(Icons.vpn_key_outlined),
              title: const Text('Özel Kasa'),
              subtitle: const Text('Kiþisel þifre kasaný yönet'),
              onTap: () => openPrivateSecrets(context),
            ),
          ),
          Card(
            child: ListTile(
              leading: const Icon(Icons.settings_outlined),
              title: const Text('Ayarlar'),
              subtitle: const Text('Çýkýþ, eþitleme ve sýfýrlama iþlemleri'),
              onTap: () => openSettings(context),
            ),
          ),
        ],
      ),
    );
  }
}
