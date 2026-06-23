import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_error_message.dart';
import '../../../core/router/app_router.dart';
import '../../../providers/app_providers.dart';

class CompanyApplicationScreen extends ConsumerStatefulWidget {
  const CompanyApplicationScreen({super.key});

  @override
  ConsumerState<CompanyApplicationScreen> createState() => _CompanyApplicationScreenState();
}

class _CompanyApplicationScreenState extends ConsumerState<CompanyApplicationScreen> {
  final _companyNameController = TextEditingController();
  final _companyDomainController = TextEditingController();
  final _fullNameController = TextEditingController();
  final _emailController = TextEditingController();
  final _phoneController = TextEditingController();
  final _passwordController = TextEditingController();
  final _notesController = TextEditingController();
  String? _error;
  bool _submitting = false;

  @override
  void dispose() {
    _companyNameController.dispose();
    _companyDomainController.dispose();
    _fullNameController.dispose();
    _emailController.dispose();
    _phoneController.dispose();
    _passwordController.dispose();
    _notesController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    setState(() {
      _submitting = true;
      _error = null;
    });

    try {
      await ref.read(authRepositoryProvider).submitCompanyApplication(
            companyName: _companyNameController.text.trim(),
            companyDomain: _companyDomainController.text.trim().isEmpty ? null : _companyDomainController.text.trim(),
            applicantFullName: _fullNameController.text.trim(),
            applicantEmail: _emailController.text.trim(),
            applicantPhone: _phoneController.text.trim().isEmpty ? null : _phoneController.text.trim(),
            password: _passwordController.text,
            notes: _notesController.text.trim().isEmpty ? null : _notesController.text.trim(),
          );
      if (!mounted) return;
      openCompanyApplicationSubmitted(context, _emailController.text.trim());
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _error = formatApiErrorMessage(error);
      });
    } finally {
      if (mounted) {
        setState(() {
          _submitting = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return ScreenScaffold(
      title: 'Şirket Başvurusu',
      child: ListView(
        children: [
          const Text('Şirket sahibi olarak başvurun. Onay sonrası şirket yöneticisi hesabınız aktif edilir.'),
          const SizedBox(height: 16),
          TextField(
            controller: _companyNameController,
            decoration: const InputDecoration(labelText: 'Şirket adı'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _companyDomainController,
            decoration: const InputDecoration(labelText: 'Şirket domaini'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _fullNameController,
            decoration: const InputDecoration(labelText: 'Ad Soyad'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _emailController,
            decoration: const InputDecoration(labelText: 'İş e-postası'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _phoneController,
            decoration: const InputDecoration(labelText: 'Telefon'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _passwordController,
            obscureText: true,
            decoration: const InputDecoration(
              labelText: 'Şifre',
              helperText: 'Onaydan sonra bu şifreyle giriş yapacaksınız.',
            ),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _notesController,
            minLines: 3,
            maxLines: 4,
            decoration: const InputDecoration(labelText: 'Notlar'),
          ),
          const SizedBox(height: 16),
          if (_error != null)
            Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Text(_error!, style: const TextStyle(color: Colors.red)),
            ),
          FilledButton(
            onPressed: _submitting ? null : _submit,
            child: Text(_submitting ? 'Gönderiliyor...' : 'Başvuruyu Gönder'),
          ),
        ],
      ),
    );
  }
}
