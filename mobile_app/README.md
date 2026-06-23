# Mobile App

Flutter tabanlı personel mobil uygulaması MVP'si.

## Kurulum

```bash
flutter pub get
flutter run --dart-define=API_URL=http://10.0.2.2:3001
```

Windows için doğrudan SDK yolu ile:

```powershell
C:\flutter\bin\flutter.bat pub get
C:\flutter\bin\flutter.bat run --dart-define=API_URL=http://10.0.2.2:3001
```

## API URL

`API_URL` `dart-define` ile verilir:

```bash
flutter run --dart-define=API_URL=http://10.0.2.2:3001
```

Android Emulator içinde bilgisayardaki backend için `localhost` yerine `http://10.0.2.2:3001` kullanılmalıdır.

Eğer bu klasörde `android/` platform dosyaları henüz yoksa bir kez şu komutla yerelde oluşturabilirsin:

```bash
flutter create . --platforms=android
```

Bu komut mevcut `lib/` kodunu koruyarak Flutter platform dosyalarını üretir.

## Ekranlar

- Splash
- Login
- Register
- Pending Approval
- First Login Change Password
- Home
- Company Secrets List
- Company Secret Detail
- Private Vault Setup
- Private Secrets List
- Add Private Secret
- Settings

## Notlar

- Private vault master password backend'e gönderilmez.
- Private secret alanları client-side encrypt/decrypt edilir.
- Sync payload local encrypted cache içinde saklanır.
- Uygulama gerçek FCM token'ını `/me/notification-devices` endpointine gönderir.
- FCM bildirimi geldiğinde uygulama otomatik olarak `/sync/mobile` çağırır ve local cache'i günceller.
- Fiziksel Android telefonda backend için `http://10.0.2.2:3001` değil, bilgisayarın yerel ağ IP'si kullanılmalıdır. Örnek: `http://192.168.1.225:3001`

## Push Notification Kurulumu

Gerçek push için şunları ekle:

- `mobile_app/android/app/google-services.json`
- iOS kullanacaksan `ios/Runner/GoogleService-Info.plist`

Backend `.env` örneği:

```env
NOTIFICATION_PROVIDER="FCM"
FIREBASE_PROJECT_ID="your-project-id"
FIREBASE_CLIENT_EMAIL="firebase-adminsdk-xxx@your-project-id.iam.gserviceaccount.com"
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\\n...\\n-----END PRIVATE KEY-----\\n"
```

Android 13+ için bildirim izni uygulama içinde istenir.
