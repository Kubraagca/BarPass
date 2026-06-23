import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/models/private_secret.dart';
import '../../../core/router/app_router.dart';
import '../../../providers/app_providers.dart';

class EditPrivateSecretScreen extends ConsumerStatefulWidget {
  const EditPrivateSecretScreen({
    super.key,
    required this.record,
    required this.secret,
  });

  final PrivateSecretRecord record;
  final DecryptedPrivateSecret secret;

  @override
  ConsumerState<EditPrivateSecretScreen> createState() => _EditPrivateSecretScreenState();
}

class _EditPrivateSecretScreenState extends ConsumerState<EditPrivateSecretScreen> {
  late final TextEditingController _titleController;
  late final TextEditingController _usernameController;
  late final TextEditingController _passwordController;
  late final TextEditingController _urlController;
  late final TextEditingController _domainController;
  late final TextEditingController _notesController;
  late bool _useInExtension;
  String? _error;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    _titleController = TextEditingController(text: widget.secret.title);
    _usernameController = TextEditingController(text: widget.secret.username);
    _passwordController = TextEditingController(text: widget.secret.password);
    _urlController = TextEditingController(text: widget.secret.url ?? '');
    _domainController = TextEditingController(text: widget.secret.domain ?? '');
    _notesController = TextEditingController(text: widget.secret.notes ?? '');
    _useInExtension = widget.secret.useInExtension;
  }

  @override
  void dispose() {
    _titleController.dispose();
    _usernameController.dispose();
    _passwordController.dispose();
    _urlController.dispose();
    _domainController.dispose();
    _notesController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    setState(() {
      _saving = true;
      _error = null;
    });

    try {
      await ref.read(privateVaultControllerProvider.notifier).updatePrivateSecret(
            id: widget.record.id,
            title: _titleController.text.trim(),
            username: _usernameController.text.trim(),
            password: _passwordController.text,
            url: _urlController.text.trim().isEmpty ? null : _urlController.text.trim(),
            domain: _domainController.text.trim().isEmpty ? null : _domainController.text.trim(),
            notes: _notesController.text.trim().isEmpty ? null : _notesController.text.trim(),
            useInExtension: _useInExtension,
          );
      await ref.read(syncControllerProvider.notifier).sync();
      if (!mounted) return;
      Navigator.of(context).pop();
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
      title: 'Özel Kaydı Düzenle',
      child: ListView(
        children: [
          TextField(
            controller: _titleController,
            decoration: const InputDecoration(labelText: 'Başlık'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _usernameController,
            decoration: const InputDecoration(labelText: 'Kullanıcı adı'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _passwordController,
            decoration: const InputDecoration(labelText: 'Şifre'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _urlController,
            decoration: const InputDecoration(labelText: 'URL'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _domainController,
            decoration: const InputDecoration(labelText: 'Domain'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _notesController,
            maxLines: 4,
            decoration: const InputDecoration(labelText: 'Notlar'),
          ),
          const SizedBox(height: 12),
          SwitchListTile(
            value: _useInExtension,
            onChanged: (value) => setState(() => _useInExtension = value),
            title: const Text('Eklentide kullan'),
          ),
          if (_error != null) Text(_error!, style: const TextStyle(color: Colors.red)),
          FilledButton(
            onPressed: _saving ? null : _submit,
            child: Text(_saving ? 'Kaydediliyor...' : 'Değişiklikleri kaydet'),
          ),
        ],
      ),
    );
  }
}
