# BarPass Docs

Bu klasör proje genelindeki hızlı kurulum ve test referanslarını toplar.

## Bileşenler

- `backend/README.md`: REST API, migration, seed ve Postman akışları
- `admin-panel/README.md`: React admin panel kurulumu
- `mobile_app/README.md`: Flutter mobil uygulama kurulumu
- `chrome-extension/README.md`: Chrome Extension yükleme ve kullanım
- `docs/Vaultora-backend-report.html`: proje baştan sona backend odaklı ayrıntılı teknik rapor

## Demo Test Akışı

1. `backend` içinde `npm install`
2. `backend` içinde `.env` oluştur
3. `npm run prisma:generate`
4. `npm run prisma:migrate`
5. `npm run prisma:seed`
6. `npm run dev`
7. `admin-panel`, `mobile_app` veya `chrome-extension` bileşenlerinden birini açıp demo hesaplarla test et

## Demo Hesaplar

- `superadmin@Vaultora.local`
- `admin@acme.local`
- `employee@acme.local`
- `pending@acme.local`
- `disabled@acme.local`
- `rejected@acme.local`
- `admin@beta.local`
- `employee@beta.local`

Login şifresi:

```text
Test12345!
```

Private vault demo master password:

```text
VaultMaster123!
```

## Hızlı Kontrol Listesi

### Admin Panel

- `admin@acme.local` ile giriş yap
- pending kullanıcı listesini kontrol et
- kullanıcı ve company secret listelerini görüntüle

### Mobile App

- `employee@acme.local` ile giriş yap
- sync sonrası company secrets listesini kontrol et
- private vault içinde demo kaydı aç

### Chrome Extension

- `employee@acme.local` ile giriş yap
- `Sync` çalıştır
- `https://panel.natro.com` sayfasında `Natro Panel` kaydını gör
- `VaultMaster123!` ile private vault unlock yap
- `instagram.com` alanında private secret eşleşmesini test et

### Multi-Tenant

- `admin@beta.local` ile giriş yap
- yalnızca `beta-labs` kullanıcı ve secret verilerini gördüğünü doğrula
