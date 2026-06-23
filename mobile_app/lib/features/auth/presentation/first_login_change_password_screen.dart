import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/router/app_router.dart';
import '../../../providers/app_providers.dart';

class FirstLoginChangePasswordScreen extends ConsumerStatefulWidget {
  const FirstLoginChangePasswordScreen({super.key});

  @override
  ConsumerState<FirstLoginChangePasswordScreen> createState() => _FirstLoginChangePasswordScreenState();
}

class _FirstLoginChangePasswordScreenState extends ConsumerState<FirstLoginChangePasswordScreen> {
  final _passwordController = TextEditingController();
  String? _error;
  bool _saving = false;

  @override
  void dispose() {
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      await ref.read(authRepositoryProvider).firstLoginChangePassword(_passwordController.text);
      await ref.read(privateVaultControllerProvider.notifier).loadStatus();
      await ref.read(syncControllerProvider.notifier).sync();
      if (!mounted) return;
      openHome(context);
    } catch (error) {
      setState(() {
        _error = error.toString();
      });
    } finally {
      if (mounted) {
        setState(() {
          _saving = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return ScreenScaffold(
      title: 'Şifre Değiştir',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const Text('İlk girişte şifrenizi değiştirmeniz gerekiyor.'),
          const SizedBox(height: 12),
          TextField(
            controller: _passwordController,
            obscureText: true,
            decoration: const InputDecoration(labelText: 'Yeni şifre'),
          ),
          const SizedBox(height: 16),
          if (_error != null) Text(_error!, style: const TextStyle(color: Colors.red)),
          FilledButton(
            onPressed: _saving ? null : _submit,
            child: Text(_saving ? 'Kaydediliyor...' : 'Devam Et'),
          ),
        ],
      ),
    );
  }
}
