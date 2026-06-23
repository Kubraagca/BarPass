# BarPass

Çok firmalı şirket içi password vault sistemi için monorepo.

Bu repo şu bileşenleri içerir:

- `backend`: Node.js + TypeScript + Express + Prisma + MySQL REST API
- `admin-panel`: React + Vite + TypeScript admin paneli
- `mobile_app`: Flutter mobil uygulama MVP'si
- `chrome-extension`: Chrome Extension Manifest V3 MVP'si
- `docs`: kurulum ve test notları

## Monorepo Yapısı

```text
BarPass/
├─ backend/
├─ admin-panel/
├─ mobile_app/
├─ chrome-extension/
└─ docs/
```

## Hızlı Başlangıç

### Backend

```bash
cd backend
npm install
cp .env.example .env
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
npm run dev
```

### Admin Panel

```bash
cd admin-panel
npm install
npm run dev
```

### Mobile App

```bash
cd mobile_app
flutter pub get
flutter run --dart-define=API_URL=http://10.0.2.2:3001
```

### Chrome Extension

1. `chrome://extensions` aç
2. `Developer mode` aç
3. `Load unpacked` seç
4. `chrome-extension` klasörünü yükle

## Demo Seed Hesapları

- `superadmin@Vaultora.local`
- `admin@acme.local`
- `employee@acme.local`
- `pending@acme.local`
- `disabled@acme.local`
- `rejected@acme.local`
- `admin@beta.local`
- `employee@beta.local`
- login şifresi: `Test12345!`
- private vault master password: `VaultMaster123!`

## Demo Test Senaryoları

- tenant isolation için `acme-inc` ve `beta-labs` firmaları seed edilir
- extension autofill için `Natro Panel` kaydı hazır gelir
- extension filtre testi için `Internal ERP` kaydı `useInExtension=false` gelir
- private vault decrypt testi için `Instagram` kaydı seed edilir

## Android Emulator Notu

Flutter mobil uygulama Android Emulator'dan backend'e bağlanırken `http://localhost:3001` yerine `http://10.0.2.2:3001` kullanılmalıdır.

Detaylar:

- `backend/README.md`
- `admin-panel/README.md`
- `mobile_app/README.md`
- `chrome-extension/README.md`
- `docs/README.md`
