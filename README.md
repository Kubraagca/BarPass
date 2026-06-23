# BarPass

BarPass; çok firmalı şirket içi şifre yönetimi için geliştirilen bir monorepo projedir.

Bu repo şu bileşenleri içerir:

- `backend`: Node.js + TypeScript + Express + Prisma + MySQL REST API
- `admin-panel`: React + Vite + TypeScript admin paneli
- `mobile_app`: Flutter mobil uygulama
- `chrome-extension`: Chrome Extension Manifest V3
- `docs`: teknik rapor ve ek dokümanlar

## Klasör Yapısı

```text
BarPass/
├─ backend/
├─ admin-panel/
├─ mobile_app/
├─ chrome-extension/
└─ docs/
```

## Gereksinimler

- Node.js 20+
- npm
- Docker Desktop
- Flutter SDK
- Chrome
- Android Emulator veya fiziksel Android cihaz

## Projeyi Çalıştırma

### 1) Backend

```powershell
cd backend
docker compose up -d
npm install
Copy-Item .env.example .env
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
npm run dev
```

Backend varsayılan olarak:

- `http://localhost:3001`

Sağlık kontrolü:

```text
GET http://localhost:3001/health
```

### 2) Admin Panel

Yeni terminal aç:

```powershell
cd admin-panel
npm install
npm run dev
```

Varsayılan geliştirme adresi:

- `http://localhost:5173`

Gerekirse `admin-panel/.env` içine:

```env
VITE_API_URL=http://localhost:3001
```

### 3) Mobile App

Yeni terminal aç:

```powershell
cd mobile_app
C:\flutter\bin\flutter.bat pub get
```

Android Emulator ile çalıştırma:

```powershell
C:\flutter\bin\flutter.bat run --dart-define=API_URL=http://10.0.2.2:3001
```

Fiziksel Android cihaz ile çalıştırma:

```powershell
C:\flutter\bin\flutter.bat run --dart-define=API_URL=http://BILGISAYAR_IP:3001
```

Örnek:

```powershell
C:\flutter\bin\flutter.bat run --dart-define=API_URL=http://192.168.1.225:3001
```

Önemli:

- Android Emulator içinde `localhost` yerine `http://10.0.2.2:3001` kullanılmalıdır.
- Fiziksel telefonda backend için bilgisayarın yerel ağ IP adresi kullanılmalıdır.

### 4) Chrome Extension

1. Chrome'da `chrome://extensions` aç
2. `Developer mode` aç
3. `Load unpacked` tıkla
4. `chrome-extension` klasörünü seç
5. Popup içinden API URL olarak backend adresini gir

Local örnek:

```text
http://localhost:3001
```

## Build Komutları

### Backend build

```powershell
cd backend
npm run build
```

### Admin panel build

```powershell
cd admin-panel
npm run build
```

### Mobile APK build

Emulator/local backend için:

```powershell
cd mobile_app
C:\flutter\bin\flutter.bat build apk --debug --dart-define=API_URL=http://10.0.2.2:3001
```

Fiziksel cihaz/local ağ için:

```powershell
cd mobile_app
C:\flutter\bin\flutter.bat build apk --debug --dart-define=API_URL=http://192.168.1.225:3001
```

### Telefona APK kurma

Önce cihazı kontrol et:

```powershell
C:\Users\Kubra\AppData\Local\Android\Sdk\platform-tools\adb.exe devices
```

Sonra kur:

```powershell
C:\Users\Kubra\AppData\Local\Android\Sdk\platform-tools\adb.exe -s "CIHAZ_ID" install -r "C:\Users\Kubra\Desktop\Vaultora\mobile_app\build\app\outputs\flutter-apk\app-debug.apk"
```

## Demo Seed Hesapları

- `superadmin@Vaultora.local`
- `admin@acme.local`
- `employee@acme.local`
- `pending@acme.local`
- `disabled@acme.local`
- `rejected@acme.local`
- `admin@beta.local`
- `employee@beta.local`

Demo login şifresi:

- `Test12345!`

Private vault demo master password:

- `VaultMaster123!`

## Günlük Geliştirme Akışı

Kod değişikliğinden sonra:

- backend için `npm run dev`
- admin panel için `npm run dev`
- mobile için `flutter run` veya yeniden APK build
- extension için `chrome://extensions` üzerinden `Reload`

## GitHub

Projeyi GitHub'a göndermek için temel akış:

```powershell
git add .
git commit -m "Mesaj"
git push
```

## Ek Dokümanlar

- `backend/README.md`
- `admin-panel/README.md`
- `mobile_app/README.md`
- `chrome-extension/README.md`
- `docs/README.md`
- `docs/barpass-backend-report.html`
