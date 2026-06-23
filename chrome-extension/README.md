# Chrome Extension

BarPass için Manifest V3 tabanlı Chrome Extension.

## Kurulum

1. Chrome'da `chrome://extensions` aç
2. `Developer mode` aç
3. `Load unpacked` tıkla
4. `chrome-extension` klasörünü seç

## İlk Kullanım

1. Extension popup'ını aç
2. API URL alanına backend adresini gir
3. Employee hesabıyla giriş yap
4. `Sync` butonuna bas

## Local API örneği

```text
http://localhost:3001
```

## Test Akışı

1. Backend seed çalıştır
2. Extension yükle
3. `employee@acme.local` ile giriş yap
4. `Sync` çalıştır
5. Uyumlu login sayfasında `Doldur` kullan

## Notlar

- Extension push notification almaz.
- Sadece `useInExtension=true` olan kayıtları kullanır.
- Master password backend'e gönderilmez.
