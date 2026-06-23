import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/router/app_router.dart';
import '../../../providers/app_providers.dart';

class PrivateVaultSetupScreen extends ConsumerStatefulWidget {
  const PrivateVaultSetupScreen({super.key});

  @override
  ConsumerState<PrivateVaultSetupScreen> createState() => _PrivateVaultSetupScreenState();
}

class _PrivateVaultSetupScreenState extends ConsumerState<PrivateVaultSetupScreen> {
  final _masterPasswordController = TextEditingController();

  @override
  void dispose() {
    _masterPasswordController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    await ref.read(privateVaultControllerProvider.notifier).initVault(
          _masterPasswordController.text,
        );
    if (!mounted) return;
    Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(privateVaultControllerProvider);

    return ScreenScaffold(
      title: 'Özel Kasa Kurulumu',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const Text('Ana şifre sadece cihazda kullanılır ve backend’e gönderilmez.'),
          const SizedBox(height: 12),
          TextField(
            controller: _masterPasswordController,
            obscureText: true,
            decoration: const InputDecoration(labelText: 'Ana şifre'),
          ),
          const SizedBox(height: 16),
          if (state.errorMessage != null)
            Text(state.errorMessage!, style: const TextStyle(color: Colors.red)),
          FilledButton(
            onPressed: state.loading ? null : _submit,
            child: Text(state.loading ? 'Kaydediliyor...' : 'Kasayı kur'),
          ),
        ],
      ),
    );
  }
}
