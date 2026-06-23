import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/router/app_router.dart';
import '../../../providers/app_providers.dart';
import '../../auth/presentation/login_screen.dart';

class SettingsScreen extends ConsumerWidget {
  const SettingsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return ScreenScaffold(
      title: 'Ayarlar',
      child: ListView(
        children: [
          ListTile(
            leading: const Icon(Icons.sync),
            title: const Text('Şimdi eşitle'),
            onTap: () async {
              await ref.read(syncControllerProvider.notifier).sync();
              if (context.mounted) {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Eşitleme tamamlandı.')),
                );
              }
            },
          ),
          ListTile(
            leading: const Icon(Icons.password),
            title: const Text('Ana şifreyi değiştir'),
            onTap: () => openChangeMasterPassword(context),
          ),
          ListTile(
            leading: const Icon(Icons.lock_reset),
            title: const Text('Özel kasayı sıfırla'),
            onTap: () async {
              await ref.read(privateVaultControllerProvider.notifier).resetVault();
              await ref.read(syncControllerProvider.notifier).sync();
              if (context.mounted) {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Özel kasa sıfırlama tamamlandı.')),
                );
              }
            },
          ),
          const ListTile(
            leading: Icon(Icons.fingerprint),
            title: Text('PIN / Biyometrik'),
            subtitle: Text('Bir sonraki adım için yer tutucu'),
          ),
          ListTile(
            leading: const Icon(Icons.logout),
            title: const Text('Çıkış Yap'),
            onTap: () async {
              await ref.read(sessionControllerProvider.notifier).clearSession();
              if (context.mounted) {
                Navigator.of(context).pushAndRemoveUntil(
                  MaterialPageRoute(builder: (_) => const LoginScreen()),
                  (_) => false,
                );
              }
            },
          ),
        ],
      ),
    );
  }
}
