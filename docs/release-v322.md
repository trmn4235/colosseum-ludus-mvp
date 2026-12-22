# V322 · Kuro

Siyah lake görünümü, yelpaze biçimli altın alınlığı, yüz maskesi ve bordo bağları olan dört parçalı set. Miğfer, göğüslük, kol koruması ve bacak koruması ayrı üretilir ve takılır. Bir kol ekipmanı iki kolda görünür. Öğrenilmiş koruma önceki sağ kol kuralını izler. Silah, kalkan, set bonusu ve dövüş dengesi değişmedi.

## Uygulama

Model anahtarları kuro_helmet, kuro_chest, kuro_manica ve kuro_greaves. Tam setin içliği bir parça çıkarılınca eski gövde malzemesini ve bel örtüsünün görünürlüğünü geri yükler. Kol plakaları üst ve ön kolu, sarkıtlar uyluğu, dizlikler kaval kemiğini, ayak korumaları ayakları izler. Zırhın omuz bağları ayrı ağırlıklandırılır. Beş beden profili ve altı görüntüleme yolu tests/kuro-runtime-v322.cjs ile sınanır.

Yeni sürüm önceki setin aktif katalog, tarif ve model dosyalarını değiştirir. Veritabanı temizliğinde eski ürün anahtarları yalnızca hangi kayıtların kaldırılacağını belirlemek için kullanılır. Oyuncu kaydı silinmez. İstemci modelleri mevcut Pages adresinden tembel yükler. Gerçek cihaz performansı ayrı ölçülmelidir.

Eski serbest antrenman taslağı ve yeniden oynatma seçimi, okunduğunda tek seferde taşınır. Eski ürün kodu, model ve yuva eşleşirse ekipman kimliği güncellenir. Kayıt doğrulanmadan üzerine yazılmaz.
