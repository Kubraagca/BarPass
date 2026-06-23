import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/router/app_router.dart';
import '../../../providers/app_providers.dart';

class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key});

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  String? _error;
  bool _submitting = false;
  bool _rememberPassword = false;

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(_loadRememberedLogin);
  }

  Future<void> _loadRememberedLogin() async {
    final repository = ref.read(authRepositoryProvider);
    final lastEmail = await repository.getLastLoginEmail();
    final rememberPassword = await repository.getRememberLoginPassword();
    final lastPassword = rememberPassword ? await repository.getLastLoginPassword() : null;

    if (!mounted) {
      return;
    }

    setState(() {
      _rememberPassword = rememberPassword;
      if (lastEmail != null && lastEmail.isNotEmpty) {
        _emailController.text = lastEmail;
      }
      if (lastPassword != null && lastPassword.isNotEmpty) {
        _passwordController.text = lastPassword;
      }
    });
  }

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    setState(() {
      _submitting = true;
      _error = null;
    });

    final repository = ref.read(authRepositoryProvider);
    final password = _passwordController.text;
    final session = await ref.read(sessionControllerProvider.notifier).login(
          email: _emailController.text.trim(),
          password: password,
        );

    if (!mounted) return;

    setState(() {
      _submitting = false;
    });

    if (session == null) {
      setState(() {
        _error = ref.read(sessionControllerProvider).errorMessage ?? 'Giriş başarısız oldu.';
      });
      return;
    }

    await repository.setRememberLoginPassword(_rememberPassword);
    if (_rememberPassword) {
      await repository.setLastLoginPassword(password);
    } else {
      await repository.clearLastLoginPassword();
      _passwordController.clear();
    }

    if (session.user.mustChangePassword) {
      openFirstLoginChangePassword(context);
      return;
    }

    await ref.read(privateVaultControllerProvider.notifier).loadStatus();
    await ref.read(syncControllerProvider.notifier).sync();
    if (!_rememberPassword) {
      _passwordController.clear();
    }
    if (!mounted) return;
    openHome(context);
  }

  @override
  Widget build(BuildContext context) {
    final pushStatus = ref.watch(pushRegistrationStatusProvider);

    return ScreenScaffold(
      title: 'Giriş Yap',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          TextField(
            controller: _emailController,
            decoration: const InputDecoration(labelText: 'E-posta'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _passwordController,
            obscureText: true,
            decoration: const InputDecoration(labelText: 'Şifre'),
          ),
          const SizedBox(height: 12),
          CheckboxListTile(
            contentPadding: EdgeInsets.zero,
            value: _rememberPassword,
            onChanged: (value) {
              setState(() {
                _rememberPassword = value ?? false;
              });
            },
            title: const Text('Şifreyi bu cihazda hatırla'),
            controlAffinity: ListTileControlAffinity.leading,
          ),
          const SizedBox(height: 8),
          if (_error != null)
            Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Text(_error!, style: const TextStyle(color: Colors.red)),
            ),
          if (pushStatus != null && !pushStatus.success)
            Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Text(
                pushStatus.message,
                style: const TextStyle(color: Colors.orange),
              ),
            ),
          FilledButton(
            onPressed: _submitting ? null : _submit,
            child: Text(_submitting ? 'Giriş yapılıyor...' : 'Giriş Yap'),
          ),
          TextButton(
            onPressed: () => openRegister(context),
            child: const Text('Hesap oluştur'),
          ),
          TextButton(
            onPressed: () => openCompanyApplication(context),
            child: const Text('Şirket sahibi olarak başvur'),
          ),
        ],
      ),
    );
  }
}
