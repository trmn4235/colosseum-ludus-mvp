# V318 — Arena Sisi bölüm akışı

Her galibiyet ekranında sol taraf tamamlanan bölümün gerçek rakiplerini yenilmiş hâliyle, sağ taraf sıradaki bölümün gerçek rakiplerini beklerken gösterir. 13 kazanıldığında sol 13 / sağ 14; 14 kazanıldığında önce sağda görülen aynı kadro yenilmiş hâliyle sola geçer, sağda 15 görünür. Sabit yenilmiş şampiyon görseli kaldırıldı.

Kadro sayısı, sırası, türü, adı, sınıf/rol eşlemesi ve şampiyon kimliği iki görünümde korunur. Dokuz insan rolü için mevcut çizimlerin yenilmiş duruşları; dokuz hayvan için aynı oyun GLB modellerinin gerçek `death` animasyonundan sabit, saydam WebP kareleri kullanılır. Yeni görüntüler toplam yaklaşık 443 KiB'dir. Sonuç ekranı ek canlı 3D sahne açmaz. GX ve özel komutanlar mevcut sınıf bazlı çizim eşlemesini korur; özel ekipman çizimleri bu değişikliğin kapsamına alınmadı.

Mağlubiyette rakipler yenilmiş gibi gösterilmez. Son bölümde yeni rakip uydurulmaz; belirsiz yeni haftada sonraki kadro boş kalır. Kayıt ve ödül doğrulaması ile 1,5 saniye inceleme + 6 saniye altın dolum davranışı korunur. Aynı sonuç yeniden çizildiğinde görseller gereksiz yere yeniden oluşturulmaz.

13→14→15 kadro devamlılığı, hayvan/GX/özel sınıflar, mağlubiyet/final/hafta değişimi ve bütün görsel dosyaları testlerle denetlenir. Masaüstü ve telefon görünümünde iki taraftaki kadrolar, görüntü yüklenmesi ve taşma kontrolleri yapılır. Tema standardının 1.1 sürümü `docs/arena-sisi-design.md` içinde saklanır.
