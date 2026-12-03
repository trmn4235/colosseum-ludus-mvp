# V309 — Geliştirme atölyesi

Geliştirme ekranı dört bölgeye ayrıldı: solda kompakt kırmızı vurgulu ekipman bilgileri, merkezde geniş mavi atölye, sağda mor vurgulu 4×5 ekipman envanteri, altta turuncu vurgulu 10 yuvalı taş sırası. Envanter sayfaları başlığa taşındı. Elmas, Safir, Zümrüt ve Yakut bakiyeleri başlığın sağında, gerçek hesap ve tür bazlı taş kayıtlarından gösteriliyor.

İşlem sunucu yanıtını beklerken yalnızca hazırlık animasyonu oynar. Başarı, başarısızlık, yok oluş, koruyucu yakut ve yüzde yenileme farklı görsel sonuçlar verir. Denenen eşya sonuç animasyonu bitene kadar korunur; envanter daha sonra yenilenir. Aynı işlem UUID'siyle yeniden denenebilir, işlem sırasında eşya/taş değişimi ve ikinci işlem engellenir. Hesap çıkışında animasyon ve eski yanıtlar iptal edilir.

V309 testleri altı ekran boyutu, güvenli ekran boşlukları, 20/20/1 eşya sayfaları, 10 taş yuvası, gerçek ikon alanları, +9/+10/+15 hizası, taş uyumluluğu ve bakiyeler, tüm sunucu sonuçları, kayıp yanıtta tek ödeme ve hesap değişimini kapsar. Mevcut v112 testi taş kesesi, dönüş ve telefon yön değişimi kontrollerini korur.
