# V306 — Arena giriş düzeni ve mermer bilgi sayfaları

Savaş seçimi, önceki tasarım önizlemesinin bordo üst menüsünü, açık seçili sekmesini ve altın aksiyonlarını gerçek oyun menüsüne taşır. Başlığın tema tarafından karartılması giderilir. Arena Yolu, Okçu Görevi, Story savaşçıları ve Hayvan Arenası aynı hizada yer alır; mevcut oyun bağlantıları korunur.

Haftalık Arena Yolu bölüm seçimi ve haftalık sıralama, mevcut beyaz mermer görseliyle tam ekran açılır. Bölüm numarası, durum, başlık ve şehir/takım bilgisi eşit hücrelere ayrılır. Tekrarlanan şehir ve bölüm numaraları kart başlığından çıkarılır. Sıralamada başlıklar ve satırlar aynı sütunları kullanır; oyuncunun yeşil satırı yazıları tamamen kapsar. İlk 10 ve oyuncunun kendi sırası gösterilir.

Sekiz şehir ve ×1,18–×1,50 çarpanlarını gösteren genel bakış paneli ile sekmesi kaldırılır. Şehir tanınırlığı ve şampiyon saldırı hesapları değişmez. Savaş planı da aynı mermer görünümü kullanır. Gladyatör seçimi, ekipman düzeni, haftalık kayıt ve ödül akışı korunur.

Yeni görünüm katmanları kayıtlı temadan önce tanımlanır; yalnız ilgili giriş ve bilgi sayfalarını etkiler. JS ve yeni CSS kaynakları revision306 ile yüklenir. Yeni büyük görsel veya model eklenmez.

Hesap değişiminde reddedilen eski savaş kaydının yükleme hatası ortak hata ekranına yönlendirilir. Story ve özel savaşçı hazırlık sözleri başlangıç bekleme grubuna eklenir; işlenmemiş hata üretilmez. Yetki reddi korunur.

## Doğrulama

Haftalık katalog, istemci, sonuç ve gerçek savaş motoru entegrasyonu: 47 test başarılı. Yerleşim kontrolleri küçük yatay ekranlarda kart/satır sınırları, eşit boyutlar, metin taşması ve kaldırılan şehir panelini kapsar. Yayın, mevcut GitHub Actions denetim kapısından geçer.
