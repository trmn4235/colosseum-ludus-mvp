# V307 — Onaylanan savaş seçimi görünümü

Singleplayer menüsü onaylanan görselin beş kartlı yerleşimini kullanır: solda iki satırı kaplayan Arena Yolu, sağda Takımlı Arena, Solo 20, Survival ve Deniz Savaşı. Gönderilen görsel değiştirilmeden ortak çizim kaynağı olarak kullanılır; yalnız çizim bölgeleri SVG viewBox ile gösterilir. Başlıklar, düğmeler ve ilerleme gerçek HTML öğeleridir. Bordo üst menü, açık seçili sekme, altın çerçeveler ve arena fonu korunur.

Arena Yolu kartındaki bölüm ve 200 bölümlük ilerleme doğrulanmış haftalık hesaptan gelir. İlk yükleme/hata halinde örnek bölüm gösterilmez. Menü yüklemesi haftalık ağ isteğini beklemez; eski hesap yanıtları yeni hesabı değiştiremez. Haftanın bitişi sunucu zamanı dikkate alınarak yenilenir. Okçu, Story savaşçıları ve hayvan denemeleri üstteki Antrenman menüsünden açılır.

Yatay telefonlarda beş kart tek ekrana sığar. Singleplayer menüsü dikey telefonda büyük kart üstte ve dört mod altta düzenlenir; savaş hazırlıklarının mevcut yön kuralı korunur. V306 mermer bilgi sayfaları değişmez.

Doğrulama: altı yeni haftalık kart/durum testi, 36 mevcut haftalık regresyon, hesap yükleme ve sanat varlıkları kontrolleri. Tarayıcı yerleşim testi yedi ekran ölçüsünde kart hizalarını, metin sınırlarını, sekmeleri ve kaydırmasız ekranı denetler. Yatay/dikey telefon görünümü tarayıcı önizlemesinde incelendi. Yayın mevcut Main merge gate üzerinden yapılır.
