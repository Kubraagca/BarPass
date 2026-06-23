# Backend

Node.js + TypeScript + Express + Prisma tabanlı çok firmalı REST API backend'i.

Hazır modüller:

- auth
- admin kullanıcı yönetimi
- company secrets
- private vault
- sync
- notification altyapısı
- secret action log

## Kurulum

```bash
docker compose up -d
npm install
cp .env.example .env
npm run prisma:generate
npm run prisma:migrate -- --name init
npm run prisma:seed
npm run dev
```

PowerShell:

```powershell
Copy-Item .env.example .env
```

## Environment Variables

```env
PORT=3001
DATABASE_URL="mysql://Vaultora:Vaultora123@127.0.0.1:3307/password_vault"
SHADOW_DATABASE_URL="mysql://root:root123@127.0.0.1:3307/prisma_migrate_shadow_db"
JWT_ACCESS_SECRET="change-me-access-secret"
JWT_REFRESH_SECRET="change-me-refresh-secret"
JWT_ACCESS_EXPIRES_IN="15m"
JWT_REFRESH_EXPIRES_IN="7d"
MASTER_SERVER_KEY="change-me-32-byte-master-key"
NOTIFICATION_PROVIDER="MOCK"
FIREBASE_PROJECT_ID=""
FIREBASE_CLIENT_EMAIL=""
FIREBASE_PRIVATE_KEY=""
FIREBASE_SERVICE_ACCOUNT_JSON=""
```

`NOTIFICATION_PROVIDER` değerleri:

- `MOCK`: gerçek push göndermez, delivery kaydı oluşturur
- `FCM`: Firebase Cloud Messaging üzerinden gerçek push gönderir

FCM credential'ını iki farklı şekilde verebilirsin:

```env
FIREBASE_SERVICE_ACCOUNT_JSON='{"project_id":"...","client_email":"...","private_key":"-----BEGIN PRIVATE KEY-----\\n...\\n-----END PRIVATE KEY-----\\n"}'
```

veya

```env
FIREBASE_PROJECT_ID="your-project-id"
FIREBASE_CLIENT_EMAIL="firebase-adminsdk-xxx@your-project-id.iam.gserviceaccount.com"
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\\n...\\n-----END PRIVATE KEY-----\\n"
```

## Demo Seed

- `superadmin@Vaultora.local`
- `admin@acme.local`
- `employee@acme.local`
- `pending@acme.local`
- `disabled@acme.local`
- `rejected@acme.local`
- `admin@beta.local`
- `employee@beta.local`
- tüm demo login şifreleri: `Test12345!`
- private vault master password: `VaultMaster123!`

Seed ayrıca şunları üretir:

- `acme-inc` ve `beta-labs` firmaları
- extension testi için `Natro Panel`
- extension dışı filtre testi için `Internal ERP`
- private vault testi için `Instagram`

## Temel Endpoint

### `GET /health`

```json
{
  "status": "ok",
  "service": "password-vault-backend"
}
```

## Postman Örnekleri

### `POST /auth/login`

```json
{
  "email": "employee@acme.local",
  "password": "Test12345!"
}
```

### `GET /sync/extension`

Header:

```text
Authorization: Bearer YOUR_ACCESS_TOKEN
```

### `POST /logs/secret-action`

```json
{
  "secretType": "COMPANY",
  "secretId": "seed-natro-secret",
  "action": "AUTOFILL",
  "platform": "EXTENSION"
}
```

## Sync Endpointleri

### `GET /sync/mobile`

- company secrets decrypt edilmiş döner
- private secrets encrypted kalır
- private vault metadata döner

### `GET /sync/extension`

- sadece `useInExtension: true` kayıtları döner
- `domain` veya `url` alanı olmayanlar filtrelenir
- private secret alanları encrypted kalır

## Chrome Extension Test Akışı

1. `npm run prisma:seed` çalıştır
2. `employee@acme.local` ile extension login ol
3. `Sync` çalıştır
4. `https://panel.natro.com` veya `https://www.natro.com` benzeri bir sayfa aç
5. `Natro Panel` kaydının popup'ta listelendiğini doğrula
6. `Doldur` ile autofill yap
7. `POST /logs/secret-action` sonucu `secret_access_logs` içinde kontrol et
8. `instagram.com` tarafında `VaultMaster123!` ile private vault unlock testini yap

## Notification Altyapısı

Backend şu anda:

- cihaz token'larını `notification_devices` tablosunda saklar
- her gönderim denemesini `notification_deliveries` tablosunda loglar
- `MOCK` provider ile akışı test eder
- `FCM` provider ile gerçek cihazlara push gönderir

### Bildirim Tetiklenen Akışlar

- pending kullanıcı onaylandığında
- company secret güncellendiğinde
- company secret izni verildiğinde
- company secret izni kaldırıldığında

## JSON Hata Formatı

```json
{
  "error": {
    "message": "Route not found: GET /unknown",
    "code": "NOT_FOUND"
  }
}
```

## Notlar

- tüm endpointler JSON request/response kullanır
- `passwordHash` hiçbir response içinde dönmez
- `useInExtension: true` ise `domain` veya `url` verilmelidir
- private vault encryption tamamen client-side kalır
