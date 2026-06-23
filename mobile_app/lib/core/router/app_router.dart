import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../providers/app_providers.dart';
import '../models/company_secret.dart';
import '../../features/auth/presentation/first_login_change_password_screen.dart';
import '../../features/auth/presentation/login_screen.dart';
import '../../features/auth/presentation/pending_approval_info_screen.dart';
import '../../features/auth/presentation/register_screen.dart';
import '../../features/auth/presentation/company_application_screen.dart';
import '../../features/auth/presentation/company_application_submitted_screen.dart';
import '../../features/company_secrets/presentation/company_secret_detail_screen.dart';
import '../../features/company_secrets/presentation/company_secrets_list_screen.dart';
import '../../features/home/presentation/home_screen.dart';
import '../../features/private_vault/presentation/add_private_secret_screen.dart';
import '../../features/private_vault/presentation/change_master_password_screen.dart';
import '../../features/private_vault/presentation/edit_private_secret_screen.dart';
import '../../features/private_vault/presentation/private_secrets_list_screen.dart';
import '../../features/private_vault/presentation/private_vault_setup_screen.dart';
import '../models/private_secret.dart';
import '../../features/settings/presentation/settings_screen.dart';

class SplashScreen extends ConsumerStatefulWidget {
  const SplashScreen({super.key});

  @override
  ConsumerState<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends ConsumerState<SplashScreen> {
  String? _errorMessage;

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(_bootstrap);
  }

  Future<void> _bootstrap() async {
    try {
      await ref.read(sessionControllerProvider.notifier).restore();
      await ref.read(pushNotificationServiceProvider).initialize();
      final sessionState = ref.read(sessionControllerProvider);
      if (!mounted) return;

      if (sessionState.session == null) {
        _goTo(const LoginScreen());
        return;
      }

      await ref.read(privateVaultControllerProvider.notifier).loadStatus();
      await ref.read(syncControllerProvider.notifier).sync();
      if (!mounted) return;
      _goTo(const HomeScreen());
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _errorMessage = 'Uygulama başlatılamadı. Backend bağlantısını kontrol edin.';
      });
    }
  }

  void _goTo(Widget screen) {
    Navigator.of(context).pushReplacement(
      MaterialPageRoute(builder: (_) => screen),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: _errorMessage == null
            ? const CircularProgressIndicator()
            : Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(_errorMessage!, textAlign: TextAlign.center),
                    const SizedBox(height: 16),
                    FilledButton(
                      onPressed: () {
                        setState(() {
                          _errorMessage = null;
                        });
                        Future<void>.microtask(_bootstrap);
                      },
                      child: const Text('Tekrar Dene'),
                    ),
                  ],
                ),
              ),
      ),
    );
  }
}

class ScreenScaffold extends StatelessWidget {
  const ScreenScaffold({
    super.key,
    required this.title,
    required this.child,
    this.actions = const [],
  });

  final String title;
  final Widget child;
  final List<Widget> actions;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(title), actions: actions),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: child,
        ),
      ),
    );
  }
}

Future<void> copyAndLogCompanySecret({
  required BuildContext context,
  required WidgetRef ref,
  required CompanySecret secret,
}) async {
  await Clipboard.setData(ClipboardData(text: secret.password));
  await ref.read(authRepositoryProvider).logSecretCopy(secret.id);
  if (context.mounted) {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Şifre kopyalandı.')),
    );
  }
}

void openRegister(BuildContext context) {
  Navigator.of(context).push(
    MaterialPageRoute(builder: (_) => const RegisterScreen()),
  );
}

void openCompanyApplication(BuildContext context) {
  Navigator.of(context).push(
    MaterialPageRoute(builder: (_) => const CompanyApplicationScreen()),
  );
}

void openCompanyApplicationSubmitted(BuildContext context, String email) {
  Navigator.of(context).pushReplacement(
    MaterialPageRoute(builder: (_) => CompanyApplicationSubmittedScreen(email: email)),
  );
}

void openPendingApproval(BuildContext context, String email) {
  Navigator.of(context).pushReplacement(
    MaterialPageRoute(builder: (_) => PendingApprovalInfoScreen(email: email)),
  );
}

void openFirstLoginChangePassword(BuildContext context) {
  Navigator.of(context).pushReplacement(
    MaterialPageRoute(builder: (_) => const FirstLoginChangePasswordScreen()),
  );
}

void openHome(BuildContext context) {
  Navigator.of(context).pushAndRemoveUntil(
    MaterialPageRoute(builder: (_) => const HomeScreen()),
    (_) => false,
  );
}

void openCompanySecrets(BuildContext context) {
  Navigator.of(context).push(
    MaterialPageRoute(builder: (_) => const CompanySecretsListScreen()),
  );
}

void openCompanySecretDetail(BuildContext context, CompanySecret secret) {
  Navigator.of(context).push(
    MaterialPageRoute(builder: (_) => CompanySecretDetailScreen(secret: secret)),
  );
}

void openPrivateVaultSetup(BuildContext context) {
  Navigator.of(context).push(
    MaterialPageRoute(builder: (_) => const PrivateVaultSetupScreen()),
  );
}

void openPrivateSecrets(BuildContext context) {
  Navigator.of(context).push(
    MaterialPageRoute(builder: (_) => const PrivateSecretsListScreen()),
  );
}

void openAddPrivateSecret(BuildContext context) {
  Navigator.of(context).push(
    MaterialPageRoute(builder: (_) => const AddPrivateSecretScreen()),
  );
}

void openEditPrivateSecret(
  BuildContext context, {
  required PrivateSecretRecord record,
  required DecryptedPrivateSecret secret,
}) {
  Navigator.of(context).push(
    MaterialPageRoute(
      builder: (_) => EditPrivateSecretScreen(record: record, secret: secret),
    ),
  );
}

void openChangeMasterPassword(BuildContext context) {
  Navigator.of(context).push(
    MaterialPageRoute(builder: (_) => const ChangeMasterPasswordScreen()),
  );
}

void openSettings(BuildContext context) {
  Navigator.of(context).push(
    MaterialPageRoute(builder: (_) => const SettingsScreen()),
  );
}
