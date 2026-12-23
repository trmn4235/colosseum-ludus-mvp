# V323 · Zafer Sandığı

Savaş hazırlığında gladyatörünü seç, **Kostümler** düğmesine bas ve iki tasarıma bak. Önizlemek ücretsizdir ve sandık açmaz. **Ücretsiz aç** ile ödül kaydedilir. **Kuşan** ya da **Kostümü göster** seçeneğiyle bu gladyatörün görünümünü değiştir. Onayı kaldırınca gerçek ekipman tekrar görünür. **Atla** sonucu hemen gösterir. **Tekrar izle** yalnızca açılış animasyonunu oynatır.

## İlk deneme koleksiyonu

- Kayıtlı hesap başına toplam iki ücretsiz sandık var. İlkinde Samuray Kuro ve Kıpçak eşit olasılıklı. İkincisinde eksik olan tasarım gelir. Her açılışta nadirlik bağımsız belirlenir.
- Samuray Kuro dört mevcut parçayı kullanır. Geçici Kıpçak tasarımında konik miğfer, yüz ve ense koruması ile yeniden renklendirilmiş Kuro zırhı bulunur. İki tasarım da revizyona açıktır.
- Kostümler gladyatörler arasında kullanılabilir. Bir gladyatör el değiştirirse üzerindeki kostüm seçimi temizlenir. Kostüm ilk hesabın koleksiyonunda kalır.
- Silah, kalkan, gerçek zırh, taş, dayanıklılık, düşen eşya ve hasar hesabı aynen korunur. Standart arena hazırlığı ile tek ve çok oyunculu arena görünümleri kapsamdadır. Pasifler kapalıdır.
- Bu deneme ödülleri satılamaz, devredilemez ve gelecekte Steam envanterine aktarım hakkı vermez.

| Nadirlik | Her sandıktaki olasılık |
| --- | ---: |
| Standart | %55 |
| Nadir | %27 |
| Destansı | %12 |
| Efsanevi | %5 |
| Mitolojik | %0,9 |
| İmparatorluk | %0,1 |

## Teknik notlar

Önce [veritabanı geçişini](../supabase/migrations/20261223102042_arena_costumes_v323.sql) ardından [hesap erişim kuralını](../supabase/migrations/20261223102146_costume_owner_policy_v323.sql) ve [oturum sorgusu düzenlemesini](../supabase/migrations/20261223102242_costume_jwt_init_v323.sql) uygula. Mevcut hesaplar için toplu kayıt oluşturulmaz. İstemci, pencere açılınca koleksiyonu okur. Sunucu açılışta hesap satırını kilitler ve aynı hesap ile sandık numarası için aynı kaydı geri verir. Nadirlik yalnızca sunucuda seçilir. Görünüm değişiklikleri gladyatöre yazılır. Yeni zamanlanmış görev, sürekli sorgu, ödeme, harici varlık yüklemesi veya sosyal medya bağlantısı yoktur.

Yerel denetim için proje kökünde Node.js, Playwright, Chromium ve PGlite ile `node --test tests/costume-*-v323.cjs` çalıştırılır. Tarayıcı testi ağ isteklerini yerel dosya ve sahte hesaplarla sınırlar. Veritabanı testi yalıtılmış PostgreSQL kullanır.

## Sonraki aşamalar

- Yeni sınıf ve renk eşleşmeleri ile pasif çeşitleri ayrı denge denemelerinden sonra belirlenecek. Tam arayüz ve UX rötuşları geliştirme sonuna bırakıldı.
- Steam tarafında hedef, oyuncuların birbirine satış yapabildiği Topluluk Pazarı. Katılım ve envanter uygunluğu doğrulanmadan bağlantı açılmayacak. Doğrudan kostüm satışı planlanmıyor.
- Ücretsiz Erken Erişim hedefi için 10.000 kişilik açılış senaryosunda eşzamanlı oturumları, maç başlatma ve bitirme sürelerini, veri tabanı disk kullanımını ve maliyeti ayrı bir test ortamında ölçmek gerekiyor. Henüz kapasite doğrulanmadı.
- **ComunityBuilder** ayrı bir yazılım projesi olacak. İlk kapsam içerik takvimi, kanal bazlı taslaklar, yayın onayı, oyuncu geri bildirimleri ve sonuçların ölçümü. Bu sürümde sosyal medya hesaplarına erişim veya paylaşım yok.
