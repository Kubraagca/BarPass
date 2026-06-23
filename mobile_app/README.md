# Mobile App

Flutter tabanlı BarPass mobil uygulaması.

## Kurulum

```powershell
cd mobile_app
C:\flutter\bin\flutter.bat pub get
```

## Çalıştırma

### Android Emulator

```powershell
C:\flutter\bin\flutter.bat run --dart-define=API_URL=http://10.0.2.2:3001
```

### Fiziksel Android cihaz

```powershell
C:\flutter\bin\flutter.bat run --dart-define=API_URL=http://BILGISAYAR_IP:3001
```

Örnek:

```powershell
C:\flutter\bin\flutter.bat run --dart-define=API_URL=http://192.168.1.225:3001
```

## APK Build

```powershell
C:\flutter\bin\flutter.bat build apk --debug --dart-define=API_URL=http://192.168.1.225:3001
```

## APK Kurulum

Önce cihazları listele:

```powershell
C:\Users\Kubra\AppData\Local\Android\Sdk\platform-tools\adb.exe devices
```

Sonra kur:

```powershell
C:\Users\Kubra\AppData\Local\Android\Sdk\platform-tools\adb.exe -s "CIHAZ_ID" install -r "C:\Users\Kubra\Desktop\Vaultora\mobile_app\build\app\outputs\flutter-apk\app-debug.apk"
```

## Notlar

- Emulator için `localhost` değil `http://10.0.2.2:3001` kullanılır.
- Fiziksel telefonda bilgisayarın yerel ağ IP adresi kullanılır.
- Private vault master password backend'e gönderilmez.
- Push notification için Android tarafında `google-services.json` gerekir.
