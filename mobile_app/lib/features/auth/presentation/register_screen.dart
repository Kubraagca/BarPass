import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/models/registration_option.dart';
import '../../../core/network/api_error_message.dart';
import '../../../core/router/app_router.dart';
import '../../../providers/app_providers.dart';

class RegisterScreen extends ConsumerStatefulWidget {
  const RegisterScreen({super.key});

  @override
  ConsumerState<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends ConsumerState<RegisterScreen> {
  final _fullNameController = TextEditingController();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  String? _error;
  bool _submitting = false;
  bool _loadingOptions = true;
  List<RegistrationCompanyOption> _companies = const [];
  RegistrationCompanyOption? _selectedCompany;
  RegistrationDepartmentOption? _selectedDepartment;

  @override
  void initState() {
    super.initState();
    _loadOptions();
  }

  @override
  void dispose() {
    _fullNameController.dispose();
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _loadOptions() async {
    setState(() {
      _loadingOptions = true;
      _error = null;
    });

    try {
      final companies = await ref.read(authRepositoryProvider).getRegistrationOptions();
      if (!mounted) return;
      setState(() {
        _companies = companies;
        _selectedCompany = companies.isNotEmpty ? companies.first : null;
        _selectedDepartment = companies.isNotEmpty && companies.first.departments.isNotEmpty
            ? companies.first.departments.first
            : null;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _error = 'Şirket bilgileri yüklenemedi. Backend bağlantısını kontrol edin.';
      });
    } finally {
      if (mounted) {
        setState(() {
          _loadingOptions = false;
        });
      }
    }
  }

  Future<void> _submit() async {
    if (_selectedCompany == null || _selectedDepartment == null) {
      setState(() {
        _error = 'Lütfen şirket ve departman seçin.';
      });
      return;
    }

    setState(() {
      _submitting = true;
      _error = null;
    });

    final password = _passwordController.text;
    if (password.length < 8 ||
        !RegExp(r'[A-Z]').hasMatch(password) ||
        !RegExp(r'[a-z]').hasMatch(password) ||
        !RegExp(r'[0-9]').hasMatch(password)) {
      setState(() {
        _submitting = false;
        _error = 'Şifre en az 8 karakter olmalı; büyük harf, küçük harf ve rakam içermeli.';
      });
      return;
    }

    try {
      await ref.read(authRepositoryProvider).register(
            fullName: _fullNameController.text.trim(),
            email: _emailController.text.trim(),
            password: password,
            companyId: _selectedCompany!.id,
            departmentId: _selectedDepartment!.id,
          );
      if (!mounted) return;
      openPendingApproval(context, _emailController.text.trim());
    } catch (error) {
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
    final departments = _selectedCompany?.departments ?? const <RegistrationDepartmentOption>[];

    return ScreenScaffold(
      title: 'Kayıt Ol',
      child: ListView(
        children: [
          TextField(
            controller: _fullNameController,
            decoration: const InputDecoration(labelText: 'Ad Soyad'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _emailController,
            decoration: const InputDecoration(labelText: 'E-posta'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _passwordController,
            obscureText: true,
            decoration: const InputDecoration(
              labelText: 'Şifre',
              helperText: 'En az 8 karakter olmalı; büyük/küçük harf ve rakam içermeli.',
            ),
          ),
          const SizedBox(height: 12),
          if (_loadingOptions)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 12),
              child: Center(child: CircularProgressIndicator()),
            )
          else ...[
            DropdownButtonFormField<RegistrationCompanyOption>(
              value: _selectedCompany,
              decoration: const InputDecoration(labelText: 'Şirket'),
              items: _companies
                  .map(
                    (company) => DropdownMenuItem<RegistrationCompanyOption>(
                      value: company,
                      child: Text(company.name),
                    ),
                  )
                  .toList(),
              onChanged: (company) {
                setState(() {
                  _selectedCompany = company;
                  _selectedDepartment = company != null && company.departments.isNotEmpty
                      ? company.departments.first
                      : null;
                });
              },
            ),
            const SizedBox(height: 12),
            DropdownButtonFormField<RegistrationDepartmentOption>(
              value: departments.contains(_selectedDepartment) ? _selectedDepartment : null,
              decoration: const InputDecoration(labelText: 'Departman'),
              items: departments
                  .map(
                    (department) => DropdownMenuItem<RegistrationDepartmentOption>(
                      value: department,
                      child: Text(department.name),
                    ),
                  )
                  .toList(),
              onChanged: departments.isEmpty
                  ? null
                  : (department) {
                      setState(() {
                        _selectedDepartment = department;
                      });
                    },
            ),
          ],
          const SizedBox(height: 16),
          if (_error != null) Text(_error!, style: const TextStyle(color: Colors.red)),
          FilledButton(
            onPressed: _submitting || _loadingOptions ? null : _submit,
            child: Text(_submitting ? 'Gönderiliyor...' : 'Kayıt Ol'),
          ),
          if (!_loadingOptions)
            TextButton(
              onPressed: _loadOptions,
              child: const Text('Şirket listesini yenile'),
            ),
        ],
      ),
    );
  }
}
