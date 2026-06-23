import 'package:flutter/material.dart';

import '../../../core/router/app_router.dart';

class PendingApprovalInfoScreen extends StatelessWidget {
  const PendingApprovalInfoScreen({super.key, required this.email});

  final String email;

  @override
  Widget build(BuildContext context) {
    return ScreenScaffold(
      title: 'Onay Bekleniyor',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('$email için kayıt alındı.'),
          const SizedBox(height: 12),
          const Text('Yönetici onayı tamamlanınca giriş yapabilirsiniz.'),
          const SizedBox(height: 16),
          FilledButton(
            onPressed: () {
              Navigator.of(context).popUntil((route) => route.isFirst);
            },
            child: const Text('Giriş ekranına dön'),
          ),
        ],
      ),
    );
  }
}
