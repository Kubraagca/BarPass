import 'package:cryptography/cryptography.dart';
import 'package:cryptography_flutter/cryptography_flutter.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:hive_flutter/hive_flutter.dart';

import 'app.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Hive.initFlutter();
  Cryptography.instance = FlutterCryptography.defaultInstance;
  try {
    await Firebase.initializeApp();
  } catch (_) {
    // Firebase native config may be absent during local setup.
  }
  runApp(
    ProviderScope(
      child: Builder(
        builder: (context) => const VaultoraApp(),
      ),
    ),
  );
}
