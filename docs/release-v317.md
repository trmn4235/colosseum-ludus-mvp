# V317 — Arena Sisi

5 Aralık 2026'da onaylanan ikinci tasarım haftalık Arena Yolu sonuç ekranına uygulandı. V316 hata düzeltmeleri korunur.

- Solda yenilen şampiyon, ortada gerçek maç istatistikleri ve ilerleme, sağda sıradaki bölümün rakipleri yer alır. Eski hikâye adları, bölüm başlıkları, 2v3 satırı ve arena yolu kırıntısı kaldırıldı.
- Alt bilgi sırası: sıradaki bölüm, şehir şampiyonu sonucu, şehir tanınırlığı, hesaba gerçekten eklenen denarius. Kayıt hatası ve yeniden deneme yolu korunur; alınmayan ödül verilmiş gibi gösterilmez.
- Doğrulanmış haftalık zaferde Devam ilk 1,5 saniye koyu kalır. Sonraki 6 saniyede altınla dolar; sıradaki bölüm sayısı ortasında sabit görünür. Dolunca aynı gladyatör ve geçerli ekipmanla mevcut kimlik doğrulamalı maç başlatma yolu kullanılır.
- Otomatik devam mağlubiyet, final, kayıt hatası, bekleyen sonuç, iptal, süre sonu ve hafta değişiminde çalışmaz. Arka planda süre işlemez; Geri ve elle devam bekleyen geçişi iptal eder. Başlatma aktarımı tek kullanımlık, hesap/hafta/bölüm eşleşmeli ve kısa ömürlüdür.
- Rakip görselleri gerçek sonraki kadronun sayısını, sırasını ve türünü izler. İnsanlar sınıf/rol çizimleri, hayvanlar oyundaki modellerden alınan sabit görsellerdir; birebir ekipman ayrıntısı hazırlık ekranındadır. Sonuç ekranı için yeni bir canlı 3D sahne veya model indirmesi yoktur.
- Ortak tema `arena-sisi-theme-v317.css`, sayfa düzeni `story-results-v317.css`, kullanım standardı `docs/arena-sisi-design.md`, onaylı görsel `docs/design/arena-sisi-approved.webp` içinde saklanır. AGENTS.md sonraki sayfalarda bu standarda yönlendirir. Diğer onaylı sayfalar kendiliğinden değiştirilmez.

## Doğrulama

Zamanlama, görünür süre, tek geçiş, iptal, son bölüm ve sahiplik kontrolleri birim testleriyle; 8 haftanın 1.600 karşılaşmasındaki rakip sayısı/sırası/türleri katalog testleriyle denetlenir. Gerçek tarayıcı akışı kayıt yeniden denemesini, otomatik sonraki maç başlangıcını ve telefon görünümünü kapsar. Yayın, GitHub zorunlu kontrolleri tamamlandıktan sonra yapılır.
