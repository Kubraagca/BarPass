import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_error_message.dart';
import '../../../core/router/app_router.dart';
import '../../../providers/app_providers.dart';

class ChangeMasterPasswordScreen extends ConsumerStatefulWidget {
  const ChangeMasterPasswordScreen({super.key});

  @override
  ConsumerState<ChangeMasterPasswordScreen> createState() => _ChangeMasterPasswordScreenState();
}

class _ChangeMasterPasswordScreenState extends ConsumerState<ChangeMasterPasswordScreen> {
  final _currentPasswordController = TextEditingController();
  final _newPasswordController = TextEditingController();
  final _confirmPasswordController = TextEditingController();
  String? _error;

  @override
  void dispose() {
    _currentPasswordController.dispose();
    _newPasswordController.dispose();
    _confirmPasswordController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final currentPassword = _currentPasswordController.text;
    final newPassword = _newPasswordController.text;
    final confirmPassword = _confirmPasswordController.text;
    final records = ref.read(syncControllerProvider.notifier).currentData?.privateSecrets ?? const [];

    if (currentPassword.isEmpty || newPassword.isEmpty || confirmPassword.isEmpty) {
      setState(() {
        _error = 'Tüm alanları doldurun.';
      });
      return;
    }

    if (newPassword != confirmPassword) {
      setState(() {
        _error = 'Yeni şifreler eşleşmiyor.';
      });
      return;
    }

    if (newPassword.length < 8) {
      setState(() {
        _error = 'Yeni ana şifre en az 8 karakter olmalı.';
      });
      return;
    }

    setState(() {
      _error = null;
    });

    try {
      await ref.read(privateVaultControllerProvider.notifier).changeMasterPassword(
            records: records,
            currentPassword: currentPassword,
            newPassword: newPassword,
          );
      await ref.read(syncControllerProvider.notifier).sync();
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Ana şifre güncellendi.')),
      );
      Navigator.of(context).pop();
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _error = 'Ana şifre değiştirilemedi. ${formatApiErrorMessage(error)}';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(privateVaultControllerProvider);

    return ScreenScaffold(
      title: 'Ana Şifreyi Değiştir',
      child: ListView(
        children: [
          const Text('Mevcut özel kayıtlar yeni ana şifre ile yeniden şifrelenir.'),
          const SizedBox(height: 12),
          TextField(
            controller: _currentPasswordController,
            obscureText: true,
            decoration: const InputDecoration(labelText: 'Mevcut ana şifre'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _newPasswordController,
            obscureText: true,
            decoration: const InputDecoration(labelText: 'Yeni ana şifre'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _confirmPasswordController,
            obscureText: true,
            decoration: const InputDecoration(labelText: 'Yeni ana şifre tekrar'),
          ),
          const SizedBox(height: 16),
          if (_error != null)
            Padding(
              padding: EdgeInsets.only(bottom: 12),
              child: Text(_error!, style: const TextStyle(color: Colors.red)),
            ),
          FilledButton(
            onPressed: state.loading ? null : _submit,
            child: Text(state.loading ? 'Güncelleniyor...' : 'Şifreyi değiştir'),
          ),
        ],
      ),
    );
  }
}
