# Arena Sisi — Tasarım Kılavuzu

**Tema kimliği:** `arena-sisi` · **Standart:** 1.1 · **Onay tarihi:** 5 Aralık 2026
**Proje:** Colosseum & Magnus  
**Onaylı referans:** 2. seçenek, “Kum sisi geçişi”.

Arena Sisi; aydınlık Roma arenasını, koyu ve okunaklı bilgi alanıyla birleştirir. Fotoğraf gerçekliğindeki yan sahneler, ince kum sisiyle merkeze yumuşakça karışır. Sıcak fildişi yazılar, ölçülü altın vurgular ve ince ayırıcılar kullanılır. Bu adla istenen sonraki sayfalarda aynı renk, tipografi, geçiş ve bileşen dili uygulanır.

## 1. Renk standardı

| Kullanım | Değer | Uygulama |
| --- | --- | --- |
| Ana arka plan | `#0B141C` | Koyu lacivert kömür; tüm ekranın temel rengi. |
| Bilgi yüzeyi | `#172027` | Sahneyle karışan merkez yüzeyi. |
| Güçlü merkez gölgesi | `#0B141C` / %92–98 | Metnin arkasında sabit okuma kontrastı. |
| Ana metin | `#F3EBD5` | İstatistik etiketleri, mesajlar, buton yazıları. |
| İkincil metin | `#CEC5B1` | Daha düşük öncelikli bilgi. |
| Başlık ve vurgu altını | `#DFC17E` | Zafer ve sıradaki bölüm başlığı. |
| İnce altın çizgi | `#B89556` | 1 px ayırıcılar ve buton kenarı. |
| Altın dolum — açık | `#A68245` | Devam dolumunun üst rengi. |
| Altın dolum — koyu | `#70542C` | Devam dolumunun alt rengi. |
| Kum sisi | `#D5B88A` / %10–24 | Yan görsellerin iç kenarlarında ve zeminde. |
| Tanınırlık dolumu | `#9EC67D` | Şehir tanınırlık barı. |
| Tanınırlık değer yazısı | `#9EC67D` | Örneğin “26 / 100 (+2)”. |
| Tanınırlık dolumu başlangıcı | `#73A783` | Yeşil dolumun başlangıç tonu. |
| Tanınırlık boş zemin | `#0B141C` / %80 | Dolmayan bar alanı. |
| Tanınırlık kenarı | `#71835C` | İnce bar sınırı. |

Kahverengi sayfa zemini, yoğun sarı yüzey, neon altın, kalın bordo çerçeve ve beyaz kart kullanılmaz. Arena taşları, kum ve karakter giysileri doğal sahne renklerini korur.

## 2. Yazı sistemi

- **Başlık, önemli sayı ve buton:** `Georgia, 'Times New Roman', serif`.
- **Normal metin ve istatistik etiketi:** `Arial, Helvetica, sans-serif`.
- **Başlık ağırlığı:** 700. **Normal metin:** 400. **Önemli sayılar:** 700.
- Başlıklar sıcak altın veya fildişi; normal satırlar fildişidir. Uzun gövde metinleri altına çevrilmez.
- Sayılar sağa hizalanır ve `font-variant-numeric: tabular-nums` kullanır. Başlık dışındaki metinlere yapay harf aralığı verilmez.
- Ana zafer başlığı dışında tamamı büyük harfli uzun satırlar kullanılmaz. Türkçe karakterler korunur.

| Metin rolü | CSS standardı | 1536 × 706 | 852 × 393 yatay telefon | Satır yüksekliği |
| --- | --- | ---: | ---: | ---: |
| Ana sonuç başlığı: ZAFER | `clamp(30px, 7.8dvh, 60px)` | 55,1 px | 30,7 px | 1.0 |
| Bölüm başlığı: Bu karşılaşmada sen | `clamp(16px, 3.3dvh, 26px)` | 23,3 px | 16 px | 1.15 |
| Sıradaki bölüm başlığı | `clamp(18px, 3.8dvh, 30px)` | 26,8 px | 18 px | 1.1 |
| İstatistik etiketi | `clamp(12px, 2.6dvh, 19px)` | 18,4 px | 12 px | 1.15 |
| İstatistik değeri | `clamp(14px, 3dvh, 23px)` | 21,2 px | 14 px | 1.1 |
| Şampiyon mesajı | Gövde ölçüsü | 18,4 px | 12 px | 1.25 |
| Ödül mesajı | `clamp(11px, 2.4dvh, 18px)` | 16,9 px | 11 px | 1.25 |
| Tanınırlık etiketi ve değeri | Gövde ölçüsü | 18,4 px | 12 px | 1.15 |
| Buton yazısı / bölüm numarası | `clamp(16px, 3.3dvh, 26px)` | 23,3 px | 16 px | 1.1 |

Ölçüler kullanılabilir dinamik ekran yüksekliğine (`dvh`) göre akışkan ölçeklenir. Ana zafer başlığının harf aralığı `0.055em`; diğer metinlerde normal aralık kullanılır. Yazıların sığması için harfler yatay sıkıştırılmaz. Önce boşluklar azaltılır; uzun metinler kontrollü sarılır. Standart yatay telefonda gövde 12 px; 650 px ve daha dar yatay ekranlarda kompakt gövde 11 px, kısa ödül notu 10 px olabilir.

**Uygulama notu:** Onaylı görsel bir raster taslak olduğundan gerçek font dosyası ve CSS ölçüsü içermez. Yukarıdaki mevcut web font yığınları ve ölçüler, görünümü tekrar üretilebilir bir standarda dönüştürür.

## 3. Ana yerleşim

- Referans oran: yaklaşık **2,18:1**, yatay ve tam ekran.
- Ana dağılım: **sol %29 / merkez %42 / sağ %29**. Üç alan da aynı oyun dünyasının parçası gibi görünür.
- Sol: tamamlanan karşılaşmada mağlup edilen gerçek rakip kadrosunun tamamı, yazısız ve yenilmiş duruşla gösterilir. Sabit bir şampiyon resmi kullanılmaz; hayvanlar, özel karakterler ve normal gladyatörler aynı kurala uyar. Üzerinde hikâye başlığı, istatistik veya ödül rozeti bulunmaz.
- Sağ: sıradaki karşılaşmanın rakipleri Colosseum içinde yan yana görünür. Gösterilen takım gerçek sıradaki karşılaşmayla eşleşir. 1–4 rakip yan yana; 5–10 rakip iki perspektif sırası halinde gösterilir.
- Merkez: başlık, maç istatistikleri ve ilerleme bilgisi. Yan görseller metnin altına taşarak okunabilirliği bozmaz.
- Alt eylem alanı: solda Geri, sağda Devam. Tek ince altın üst ayırıcı kullanılır. Standart eylem butonu yüksekliği `clamp(44px, 7.7dvh, 64px)`; çok kısa/dar yatay ekranda 38 px, dikey görünümde 44 px olur. Mümkün olan ekranlarda 44 px veya üzeri dokunma alanı hedeflenir.
- Kalın kart çerçeveleri, birbirinin içine giren kutular, büyük boş başlık şeritleri ve sayfa içinde dikey kaydırma kullanılmaz.

## 4. Kum sisi ve bilgi alanı

1. Yan görseller kendi dış kenarlarında net kalır.
2. Her görselin merkeze bakan son yaklaşık %20–28 bölümü, kademeli alfa maskesiyle koyu merkez yüzeyine karışır.
3. Zemine yakın ince kum sisi iki yandan yükselir; sis rengi sıcak ve soluktur. Karakterlerin yüzü, ekipmanı ve takım silüeti okunur kalır.
4. Merkez metninin doğrudan arkasında koyu yüzey güçlenir. Sis, harflerin üzerinden geçen bağımsız bir opak katman olmaz.
5. Bilgi alanını çevreleyen sert dikey sınır bulunmaz. Ayırıcılar yalnızca içerik grupları arasında 1 px ve düşük opaklıklı olur.
6. Görsel derinlik; doğal ışık, hafif vinyet ve saydam katmanlarla sağlanır. Yoğun blur, parıltı yağmuru veya sürekli parçacık üretimi gerekli değildir.

Bu görünüm mümkün olduğunda optimize edilmiş sabit görseller ve CSS maskeleriyle uygulanır. Sırf dekor için ek 3D sahne yüklenmez.

## 5. Maç sonu bilgi hiyerarşisi

1. **ZAFER** — ana sonuç başlığı.
2. **Bu karşılaşmada sen** — mevcut maçın canlı verileri: dövüş süresi, verilen hasar, alınan hasar, isabetli darbe, alt edilen rakip, blok, sıyrılma ve savuşturma. İki dengeli sütun; her sütunda etiket solda, değer sağda.
3. İnce ayırıcıdan sonra alt bilgi alanının en üstünde **Sıradaki 14/200**. Bölüm numarası oyun verisinden gelir; başında sıfır gösterilmez.
4. **Capua Şampiyonunu yendin.** — şehir ve sonuç gerçek maçtan gelir.
5. **Capua tanınırlığı**, sayısal değer ve yeşil bar.
6. İlgili alanın en altında küçük altın para simgesiyle **5 denarius hesabına eklendi.** Bu ifade ödülün gerçekten işlendiği durumda gösterilir.

Kaldırılan metinler yeniden eklenmez: “Arena yolu 013/200 Capua”, “Capua · Son Hamle 13”, “Haftanın hikâyesi”, “Kumdaki İlk Yemin”, “İlk zaferin kaydedildi”, “Capua · Kalkanların Hesabı 14”, “Capua · 2v3”. Görselin üstüne ayrıca “+5 denarius” rozeti konmaz. Verilen hasar büyük bir ek rozetle tekrarlanmaz.

## 6. Devam butonu

| Durum | Süre | Görünüm ve davranış |
| --- | --- | --- |
| İlk gösterim | 0–1,5 saniye | Geri ile aynı koyu zemin. Ortada “Devam”. Otomatik geçiş başlamaz. |
| Dolum | Sonraki 6 saniye | Altın dolum soldan sağa doğrusal ilerler. Ortada sıradaki bölüm numarası görünür; örneğin “14”. |
| Tamamlanma | Toplam 7,5 saniye | Sonraki maç bir kez başlatılır. |

- Bölüm numarası butonun **tam geometrik merkezinde sabit** durur; dolum sınırını takip etmez.
- Dolum butonun içinde olur. Dışarıda ikinci bar veya ek saniye sayacı bulunmaz.
- Geriye dönülmesi ya da sonuç ekranından çıkılması bekleyen geçişi iptal eder. Yeniden açıldığında eski zamanlayıcı çalışmaz.
- Sekme/uygulama görünür değilken oyuncunun görmediği bir geçiş yapılmaz; geri dönünce görünür süreye göre devam edilir.
- Mağlubiyet durumunda “Tekrar dene” gösterilir; zaferin otomatik sonraki maç davranışı yanlışlıkla çalışmaz. Son bölümden sonra olmayan 201. maça geçilmez.
- Yeniden kullanılan temadaki başka sayfalar otomatik geçişi kendiliğinden devralmaz; bu davranış maç sonu akışına aittir.

## 7. Küçük ekran ve erişilebilirlik

Yatay telefon temel kullanım biçimidir. iPhone güvenli alanları `env(safe-area-inset-*)` ile korunur. Başlık ve butonlar çentik altında kalmaz. Alan daraldığında merkez alanın payı artırılabilir; yan karakter görselleri kadrajlanır, bilgi metni görselin üzerine bindirilmez. Standart ve kompakt buton ölçüleri uygulanır; metin ve eylemler ekrandan taşmaz.

Dikey görünümde merkez bilgi alanı öne çıkar; yan sahneler üstte kısa, iki parçalı bir görsel şeride dönüşebilir. Bilgi sırası ve alt butonların yönü değişmez. Dikey kaydırma eklemek yerine dekoratif alan küçültülür.

İstatistikler, başlıklar, ödül, şehir tanınırlığı ve buton metinleri canlı HTML olarak kalır; resme gömülmez. Barın sayısal karşılığı yazıyla da gösterilir. Klavye odağı görünürdür. Hareket azaltma tercihi, dekoratif sis hareketini kapatır; zamanlama bilgisi ve buton durumu okunur kalır.

## 8. Diğer sayfalarda yeniden kullanım

**Sabitler:** renk tokenları; başlık/gövde font yığınları; yazı hiyerarşisi; altın çizgi ve buton dili; koyu merkez bilgi yüzeyi; yumuşak kum sisi geçişi; fildişi ana yazı; yeşil ilerleme göstergesi.

**Sayfaya göre değişenler:** yan görseller, başlık, içerik, istatistik satırları, eylem metinleri ve bilgi yoğunluğu. Her sayfayı zorunlu olarak üç sütuna bölmek gerekmez; tema dili korunur.

**Uygulama kapsamı:** Tema sınıfı veya veri özniteliğiyle açıkça etkinleştirilir. Diğer onaylı ekranlar kendiliğinden değiştirilmez. “Arena Sisi uygula” talebi bu standardın kullanılmasını ifade eder.

## 9. Kodda tekrar kullanım anahtarları

Tema dosyası: `arena-sisi-theme-v317.css`. Etkinleştirme: `.arena-sisi-theme` veya `[data-arena-sisi="true"]`. Ortak sınıflar: `.arena-sisi-heading`, `.arena-sisi-rule`, `.arena-sisi-surface`, `.arena-sisi-button`. Maç sonuna özel yerleşim: `story-results-v317.css`.

Renkler `--as-bg`, `--as-surface`, `--as-text`, `--as-muted`, `--as-gold`, `--as-line`, `--as-fill-top`, `--as-fill-bottom`, `--as-recognition` değişkenlerinde tutulur. Fontlar `--as-font-heading` ve `--as-font-body`; yazı ölçüleri `--as-size-victory`, `--as-size-heading`, `--as-size-body`, `--as-size-value`, `--as-size-next`, `--as-size-note`, `--as-size-button` değişkenlerindedir.

Buton köşe yarıçapı `--as-radius: 6px`, çizgi `--as-stroke: 1px`; içerik aralığı `--as-inner-gap: clamp(8px, 1.4dvh, 14px)`. Alt eylem bandı `--as-footer-height: max(54px, 14dvh)`. Kolonlar `--as-left-width`, `--as-center-width`, `--as-right-width` ile yönetilir. Bekleme ve dolum süreleri `--as-idle-ms: 1500` ve `--as-fill-ms: 6000` olarak adlandırılır. Gerçek zamanlayıcı aynı süreleri JavaScript tarafında uygular.

## 10. Bölümler arasında sağdan sola kadro devamlılığı — V318

| Tamamlanan karşılaşma | Sol görsel | Sağ görsel | Ortadaki sıradaki bölüm |
| --- | --- | --- | --- |
| 13. bölüm kazanıldı | 13. bölümün yenilmiş rakipleri | 14. bölümün bekleyen rakipleri | 14/200 |
| 14. bölüm kazanıldı | Önce sağda görülen aynı 14. bölüm ekibi, yenilmiş hâliyle | 15. bölümün bekleyen rakipleri | 15/200 |
| 200. bölüm kazanıldı | 200. bölümün yenilmiş rakipleri | Yeni rakip gösterilmez | 200/200 tamamlandı |

İki taraf da gerçek karşılaşma kataloğuna bağlıdır. Sağdan sola geçen ekibin sayısı, sırası, türü, adı, sınıfı ve şampiyon kimliği korunur; yalnızca bekleyen duruşu yenilmiş duruşa dönüşür. İnsan görselleri aynı V317 sınıf/rol çizimlerinin diz çökmüş varyantlarıdır. Hayvanlar aynı mevcut oyun modellerinin gerçek ölüm animasyonundan alınmış, kan/yara eklenmemiş sabit pozları kullanır. GX ve özel komutanların mevcut sınıf bazlı görsel eşlemesi iki tarafta da aynıdır; özgün ekipman görseli hazır değilse varmış gibi gösterilmez.

Mağlubiyette bölüm ilerlemez ve bizi yenen rakipler yenilmiş gibi gösterilmez. Bilinmeyen yeni haftanın kadrosu uydurulmaz. Görseller yüklenmeden 1,5 saniyelik inceleme süresi başlamaz. Renk, yazı, merkez panel ve 1,5 + 6 saniyelik devam davranışı değişmez.
