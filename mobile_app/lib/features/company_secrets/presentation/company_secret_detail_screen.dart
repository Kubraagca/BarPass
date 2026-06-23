import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/models/company_secret.dart';
import '../../../core/router/app_router.dart';

class CompanySecretDetailScreen extends ConsumerWidget {
  const CompanySecretDetailScreen({super.key, required this.secret});

  final CompanySecret secret;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return ScreenScaffold(
      title: secret.title,
      child: ListView(
        children: [
          _InfoRow(label: 'Kullanıcı adı', value: secret.username),
          _InfoRow(label: 'Şifre', value: secret.password),
          _InfoRow(label: 'URL', value: secret.url ?? '-'),
          _InfoRow(label: 'Domain', value: secret.domain ?? '-'),
          _InfoRow(label: 'Notlar', value: secret.notes ?? '-'),
          const SizedBox(height: 16),
          FilledButton(
            onPressed: () => copyAndLogCompanySecret(
              context: context,
              ref: ref,
              secret: secret,
            ),
            child: const Text('Şifreyi kopyala'),
          ),
        ],
      ),
    );
  }
}

class _InfoRow extends StatelessWidget {
  const _InfoRow({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label, style: Theme.of(context).textTheme.labelMedium),
          const SizedBox(height: 4),
          Text(value),
        ],
      ),
    );
  }
}
