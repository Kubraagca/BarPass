# Chrome Extension

BarPass için Manifest V3 tabanlı Chrome Extension MVP'si.

## Özellikler

- `POST /auth/login` ile giriş
- `GET /sync/extension` ile sync
- `chrome.storage.local` içinde token, API URL ve sync verisi saklama
- aktif tab domain'ine göre company secret eşleştirme
- private vault kayıtlarını extension içinde master password ile çözme
- autofill öncesi kullanıcı onayı alma
- autofill sonrası `POST /logs/secret-action` çağrısı

## Kurulum

1. Chrome'da `chrome://extensions` aç
2. `Developer mode` aç
3. `Load unpacked` tıkla
4. `chrome-extension` klasörünü seç

## İlk Kullanım

1. Extension popup'ını aç
2. `API URL` alanına backend adresini gir
3. Employee hesabıyla giriş yap
4. `Sync` butonuna bas
5. Login sayfası olan bir domaine git
6. Eşleşen kayıt varsa `Doldur` butonuyla alanları doldur

Varsayılan local backend örneği:

```text
http://localhost:3001
```

## Demo Test Hesapları

- `employee@acme.local` / `Test12345!`
- private vault master password: `VaultMaster123!`

## Domain Eşleşmesi

MVP'de domain ailesi son iki label üzerinden eşleşir:

- `natro.com`
- `www.natro.com`
- `panel.natro.com`

aynı aile olarak kabul edilir.

## Private Vault

- master password backend'e gönderilmez
- backend yalnızca encrypted private payload saklar
- extension açıldığında private kayıtlar encrypted gelir
- popup içindeki `Master Password` alanı ile local decrypt yapılır

Flutter ile uyumlu payload formatı:

```json
{
  "iv": "...",
  "salt": "...",
  "cipherText": "...",
  "mac": "..."
}
```

## Test Akışı

1. `backend` içinde `npm run prisma:seed` çalıştır
2. `chrome://extensions` üzerinden extension'ı yükle
3. Popup'ta `http://localhost:3001` API URL'ini kaydet
4. `employee@acme.local` hesabıyla giriş yap
5. `Sync` çalıştır
6. `https://panel.natro.com` veya `https://www.natro.com` benzeri sayfayı aç
7. `Natro Panel` kaydı için `Doldur` butonunu kullan
8. `instagram.com` sayfasında master password girip private secret eşleşmesini test et

## Notlar

- extension push notification almaz
- `useInExtension=false` olan kayıtlar gösterilmez
- `domain` veya `url` olmayan kayıtlar autofill listesine girmez
- otomatik submit yapılmaz; yalnızca alanlar doldurulur
