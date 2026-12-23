# Dinamik Ada

**Windows için iPhone tarzı "Dynamic Island".** Ekranın üst ortasında duran, çalan müziği, bildirimleri, zamanlayıcıyı, hava durumunu ve takvimi gösteren küçük bir ada.

> An iPhone-style Dynamic Island for Windows: now playing, notifications, timer, weather and calendar at the top of your screen. UI is in Turkish.

> 🚧 **Geliştirme aşamasında.** Proje aktif olarak geliştiriliyor; hatalar ve değişen özellikler olabilir. Neler değiştiğini [Yama Notları](CHANGELOG.md) sayfasında görebilirsiniz.
>
> 🔓 **Açık kaynak.** Kodun tamamı herkese açık ([MIT](LICENSE)). İsteyen indirip kendine göre değiştirebilir, geliştirebilir ve paylaşabilir.

## Özellikler

| Durum | Görünüm |
|---|---|
| Boşta | Hava durumu, ortada saniyeli tarih/saat, (dizüstünde) pil |
| Müzik çalıyor | Kapak + hava durumu, ortada tarih/saat, sağda kapak renginde dalga çubukları |
| Zamanlayıcı | Turuncu geri sayım. Müzik de çalıyorsa yanda ilerleme halkası olan ayrı bir kabarcık |
| Ses değişti | Kısa süre görünen ses çubuğu |
| Bildirim | Geniş hap: simge, başlık, metin (tıklayınca kapanır) |
| Fareyle üzerine gelince | Medya kontrolleri, araç kutucukları, hava durumu, ses kaydırıcısı, CPU / RAM / FPS (tam ekran oyun) / ağ hızı |

- **Araçlar:** zamanlayıcı, takvim, ekran görüntüsü, renk seçici (ekrandan HEX), pano geçmişi, ekranı uyanık tutma, hesap makinesi, notlar, mikrofonu sustur, ekrandan yazı kopyalama (OCR), kapatma/uyku zamanlayıcısı, RAM boşaltma. Ayarlardan açılıp kapatılabilir.
- **Hızlı kontroller:** ses yüzdesi ve kaydırıcısı, ses çıkışı değiştirme (kulaklık ↔ hoparlör), Wi-Fi ve Bluetooth sayfaları (aç/kapat, ağlara bağlanma, eşleşmiş cihazlar).
- **Cihaz pilleri:** kablosuz fare, kulaklık, Bluetooth cihazlar ve DualSense pil yüzdesi; %20'de uyarı, şarjda ⚡.
- **Takvim:** ay görünümü; etkinlik olan günlerde nokta, seçilen günün etkinlikleri ve notları yanda.
- **Sistem bilgisi:** CPU, RAM ve ağ indirme/yükleme hızı. İsterseniz boştaki adada da CPU/RAM.
- **Medya:** Chrome, Edge, Spotify, VLC vb. Windows medya oturumu olan her şey. Birden çok kaynak varsa çalanı seçer.
- **Otomatik bildirimler:** parça değişimi, şarj takıldı/çıkarıldı, düşük pil, internet kesildi/geldi, zamanlayıcı bitti, takvim etkinliği yaklaşıyor/başlıyor.
- **Çoklu monitör:** ana ekran boşsa orada durur. Ana ekranda tam ekran veya büyütülmüş bir uygulama varsa boş monitöre geçer, hepsi doluysa gizlenir. Geçişler Windows pencere olaylarıyla anında yapılır, yoklama yok.
- **Görünüm:** gerçek cam (arkadaki pencereler bulanık, saydamlığı ayarlanabilir) veya düz siyah; ada ya da çentik şekli; ayrı simge rengi; isteğe bağlı panel animasyonları; vurgu rengi duvar kâğıdından otomatik ya da elle. Koyuluk ayarlanabilir (varsayılan: fare uzaktayken %45, üzerindeyken %70). Boş alanlar tıklamaları alttaki pencerelere geçirir, odak çalmaz.
- **Hafif:** boştayken toplam işlemci kullanımı yaklaşık %0,5.

## Kurulum

[Releases](../../releases) sayfasından en son `Dinamik Ada Setup x.y.z.exe` dosyasını indirip çalıştırın.

- Yönetici izni istemez. `%LOCALAPPDATA%\Programs\dinamik-ada` klasörüne kurulur, Masaüstü'ne ve Başlat menüsüne kısayol eklenir.
- Kod imzası olmadığı için Windows SmartScreen uyarabilir: **Ek bilgi → Yine de çalıştır**.
- İlk açılışta **Ayarlar** penceresi açılır: şehir (hava durumu) ve takvim adresi. Sonra tepsi simgesinden tekrar açılabilir.
- Bilgisayar açılınca başlasın: tepsi simgesi → **Windows ile başlat**.

Gereksinim: Windows 10/11 (64 bit). Ek bir şey kurmak gerekmez.

## Takvim bağlama

iCal (.ics) adresi kullanılır, şifre veya hesap girişi gerekmez.

- **Google Takvim:** calendar.google.com → ⚙️ Ayarlar → soldan takviminiz → **Takvimi entegre et** → **iCal biçimindeki gizli adres**
- **Outlook:** Ayarlar → Takvim → Paylaşılan takvimler → Takvim yayımla → ICS bağlantısı
- **iCloud:** takvimi herkese açık paylaşıp `webcal://` bağlantısını kullanın

Birden çok adres eklenebilir. Takvim 10 dakikada bir yenilenir, tekrarlayan etkinlikler desteklenir. Gizli adresi kimseyle paylaşmayın; adresi bilen herkes takviminizi görebilir.

## Kendi bildirimlerinizi gönderme

Uygulama yalnızca `127.0.0.1:47800` adresini dinler. Betiklerinizden adaya bildirim gönderebilirsiniz:

```powershell
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:47800/notify -ContentType 'application/json' -Body '{"title":"Derleme bitti","body":"Tüm testler geçti","icon":"info"}'
```

`icon`: `bell`, `info`, `music`, `timer`, `bolt`, `wifi`, `calendar`. İsteğe bağlı `duration` (ms, 1000–15000).

## Kaynaktan çalıştırma

Gereksinim: [Node.js](https://nodejs.org) 20 veya üstü.

```powershell
git clone https://github.com/Adromijar/dinamik-ada.git
cd dinamik-ada
npm install
npm start
```

Kurulum dosyası üretmek için `npm run dist` çalıştırın; çıktı `dist\` klasörüne yazılır.

Kurulu sürüm açıkken geliştirme sürümü açılmaz (aynı anda tek kopya çalışır); önce tepsiden **Çıkış** yapın. Ayrıntılı kayıt için: `$env:ADA_DEBUG=1; npm start`.

Arayüz tarayıcıda da açılabilir (`src/renderer/index.html`, bir yerel sunucu üzerinden). Bu durumda sahte verilerle demo modunda çalışır.

## Nasıl çalışıyor

- `src/main.js`: Electron ana süreci. Pencere, monitör seçimi, tepsi, ayarlar, hava durumu ([Open-Meteo](https://open-meteo.com), anahtarsız), takvim ([node-ical](https://github.com/jens-maus/node-ical)), yerel bildirim API'si.
- `src/renderer/`: ada arayüzü (HTML/CSS/JS) ve ayarlar penceresi.
- `helper/ada-helper.cs`: derlenmiş yardımcı (`npm run build:helper`, Windows ile gelen csc.exe ile; ~15 MB bellek). Windows medya oturumu (GSMTC), Core Audio ses seviyesi ve pencere olaylarıyla (`SetWinEventHook`) monitör başına tam ekran/büyütülmüş pencere tespiti. stdout'a JSON yazar, stdin'den komut alır.

Ayarlar `%APPDATA%\dinamik-ada\settings.json` dosyasında saklanır.

## Bilinen sınırlar

- Windows'un kendi bildirimleri (WhatsApp, Discord vb.) adaya düşmüyor. Windows bu erişimi yalnızca paketlenmiş (MSIX) uygulamalara veriyor. Şimdilik yerel API kullanılabilir.
- Takvim yalnızca okunur; değişiklikler en geç 10 dakikada görünür.
- Bazı siteler kapak görseli göndermez; o zaman kapak alanı boş kalır.

## Katkıda bulunma

Proje açık kaynak ve geliştirmeye açık. Kendi sürümünüzü yapmak için depoyu **fork**layıp [Kaynaktan çalıştırma](#kaynaktan-çalıştırma) adımlarını izleyin. Hata bildirimi ve öneriler için [Issues](../../issues), değişiklik önermek için Pull Request açabilirsiniz.

## Lisans

[MIT](LICENSE)
