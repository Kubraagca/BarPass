import 'package:flutter/material.dart';

import '../../../core/router/app_router.dart';

class CompanyApplicationSubmittedScreen extends StatelessWidget {
  const CompanyApplicationSubmittedScreen({super.key, required this.email});

  final String email;

  @override
  Widget build(BuildContext context) {
    return ScreenScaffold(
      title: 'Başvuru Alındı',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('$email adresi için şirket başvurunuz alındı.'),
          const SizedBox(height: 12),
          const Text('Platform yöneticisi başvurunuzu onayladığında şirket yöneticisi hesabınız aktif olacaktır.'),
          const SizedBox(height: 16),
          FilledButton(
            onPressed: () => Navigator.of(context).popUntil((route) => route.isFirst),
            child: const Text('Giriş ekranına dön'),
          ),
        ],
      ),
    );
  }
}
