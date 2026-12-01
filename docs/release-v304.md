# V304 — Story ittifakları, hayvan dağılımı ve bölüm sonucu

Story sezonu 200 bölüm ve 10 perde olarak devam eder. İlk bölüm insan rakibe karşı 1v1’dir; oyuncu kendi gladyatörünü ve ekipmanını seçer. Katalogdaki 200 savaş düzeni mekanik olarak birbirinden farklıdır. Güncel 40 kuşanılabilir eşyanın tamamı ve 25 ekipman takımı gerçek bölüm kadrolarında kullanılmaya devam eder.

## Hayvan karşılaşmaları

“100 oyunda bir” kuralı her hayvan türü için ayrı uygulanır. Dokuz türün her biri 1–100 aralığında bir, 101–200 aralığında bir kez görünür: her 100 bölümde 9, sezon boyunca toplam 18 hayvan karşılaşması (%9). Bu dağılım sabit bölüm kadrolarıyla sağlanır; yeniden oynama rastgele yeni bir hayvan seçmez. Diğer 182 bölümde hayvan yoktur.

| Tür | İlk 100 bölüm | İkinci 100 bölüm |
|---|---:|---:|
| Kaplan | 11 | 122 |
| Jaguar | 22 | 133 |
| Yaban domuzu | 33 | 144 |
| Sırtlan | 44 | 155 |
| Ayı | 55 | 166 |
| Gergedan | 66 | 177 |
| Timsah | 77 | 188 |
| Fil | 88 | 200 |
| Aslan | 100 | 111 |

Her hayvanlı rakip grup tam bir hayvan ile okçu, ciritçi veya GX-5 eşlikçilerinden oluşur; toplam iki ya da üç üyedir. Oyuncunun takımı da bu bölümlerde iki veya üç üyedir. 100. bölümde aslan + okçu + ciritçi, 200. bölümde fil + GX-5 + okçu korunur. Yeni 16 hayvan kadrosunun bölüm adı, anlatımı ve taktik ipucu gerçek savaş düzenine göre güncellenmiştir.

## GX ittifakları

GX-1–GX-5’in her biri sezon içinde hem oyuncunun takımında hem rakip takımda yer alır. GX-3, 111. bölümde; GX-5, 122. bölümde müttefiktir. Beş özel savaşçının onaylı altı ekipman parçası hangi takımda olduklarından bağımsız olarak +7 kalır.

GX-5’in başarılı çekişi, kendi takımındaki yaşayan botları çekilen rakibe altı saniye odaklar. Bu davranış iki takım için de geçerlidir; oyuncunun elle seçtiği hedefi veya kontrolünü zorlamaz. İki takımın eşzamanlı odakları birbirinden bağımsızdır. Odak bitince veya hedef elenince botlar normal hedef seçimine döner. Ağ, can emme, alan baltası, zırh kırma ve mızrak yeteneklerinin mevcut kuralları korunur.

## Bölüm sonucu ve geçiş

Savaş sonrası Story sayfasında mevcut bölümün numarası ve adı, sezon adı ve fotogerçekçi sezon görseli bulunur. Görsel `assets/story-v304/season-magnus.webp` dosyasından yüklenen tek bir özgün üretimdir: 1536 × 864 piksel, 153.830 bayt, yaklaşık 154 KB. Bütün bölümlerde aynı sezon görseli kullanılır.

Sekiz alan o karşılaşmanın gerçek savaş sayaçlarından okunur:

| Gösterilen bilgi | Kaynak |
|---|---|
| Dövüş süresi | `combat.time` |
| Verilen hasar | `combat.stats.damage` |
| Alınan hasar | `combat.stats.damageTaken` |
| İsabetli darbe | `combat.stats.hits` |
| Alt edilen rakip | `combat.stats.kills` |
| Blok | `combat.stats.blocks` |
| Sıyrılma | `combat.stats.dodges` |
| Savuşturma | `combat.stats.parries` |

Galibiyette sıradaki bölümün numarası, adı ve takım büyüklükleri gösterilir. **Devam**, sıradaki bölümün hazırlık sayfasını açar; savaşı doğrudan başlatmaz. **Geri**, mevcut bölüm seçili olarak Story hazırlığına döner. Mağlubiyet sonraki bölümü açmaz; aynı bölüm için **Tekrar dene** gösterilir. 200. bölümün galibiyetinde sezon tamamlanır; 201. bölüm veya yeni bir Devam eylemi üretilmez.

İlerleme yazıldıktan sonra yerel kayıttan yeniden doğrulanır. Yazma başarısızsa hata metni ve kayıt için yeniden deneme düğmesi görünür; **Devam** kapalı kalır. Başarılı yeniden deneme geçişi açar. Geri dönüş düğmesi bu durumda da kullanılabilir.

## Kayıt ve uyumluluk

İlerleme hesabın kimliğine göre bu cihazda tutulur. `colosseum:story-progress:v303:` öneki, `colosseum:story-selection:v303` seçim anahtarı, `magnus-200-v303` sezon kimliği ve mevcut 1–200 bölüm kimlikleri korunur. Eski ilerleme sıfırlanmaz. Katalog içerik sürümü 304’tür; dosya yolu ve `StorySeasonV303` API adı mevcut tüketicilerle uyum için değişmez.

Story savaşı hesap savaş bileti, altın/EXP ödülü veya sonuç gönderim kuyruğu oluşturmaz. Savaş ekipmanı oyuncunun envanterinin kopyasıdır; kırılan ve fırlatılan parçalar kalıcı envanteri değiştirmez.

## Doğrulama kapsamı

Yerel katalog, kampanya, savaş bütünleşimi, GX yetenekleri, görsel varlığı ve sonuç modülü denetimleri geçti. Bunlar 200 bölümün bütünlüğünü ve benzersiz kadrolarını, dokuz türün her 100 bölümde birer kez görünmesini, 40 eşya/25 takım kapsamını, beş GX’in iki tarafta da tam +7 takımlarını ve gerçek savaş motorundaki davranışlarını kapsar. Sonuç modülünde hesaba göre galibiyet kaydı, mağlubiyette ilerlememe, başarısız yazma ve yeniden deneme, kaydı geri okuyarak doğrulama, son bölüm sınırı ve `localStorage` erişiminin kapalı olması denetlendi. Birleştirme kapısı denetimleri de geçti.

Mevcut Story tarayıcı denetimi gerçek 1, 37, 100 ve 200. bölümlerle ve hesap değişimiyle geçti. Yeni sonuç ekranının ek tarayıcı kontrolü; gerçek sonuç sayaçları, kayıt hatası ve yeniden deneme, Devam/Geri rotaları, mağlubiyet ve 200. bölüm finalini kapsar. Görünüm boyutları 852 × 393, 568 × 320 ve 393 × 852’dir. Bu boyut kontrolleri fiziksel cihaz performans ölçümü değildir.
