import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:mobile_app/app.dart';

void main() {
  testWidgets('Vaultora app renders splash screen', (tester) async {
    await tester.pumpWidget(const ProviderScope(child: VaultoraApp()));

    expect(find.byType(VaultoraApp), findsOneWidget);
  });
}
