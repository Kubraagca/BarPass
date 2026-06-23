import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/router/app_router.dart';
import '../../../providers/app_providers.dart';

class CompanySecretsListScreen extends ConsumerWidget {
  const CompanySecretsListScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    ref.watch(syncControllerProvider);
    final data = ref.read(syncControllerProvider.notifier).currentData;
    final secrets = data?.companySecrets ?? [];

    return ScreenScaffold(
      title: 'Şirket Şifreleri',
      child: secrets.isEmpty
          ? const Center(child: Text('Şirket şifresi bulunamadı.'))
          : ListView.separated(
              itemCount: secrets.length,
              separatorBuilder: (context, index) => const SizedBox(height: 8),
              itemBuilder: (context, index) {
                final secret = secrets[index];
                return Card(
                  child: ListTile(
                    title: Text(secret.title),
                    subtitle: Text(secret.domain ?? secret.url ?? '-'),
                    trailing: const Icon(Icons.chevron_right),
                    onTap: () => openCompanySecretDetail(context, secret),
                  ),
                );
              },
            ),
    );
  }
}
