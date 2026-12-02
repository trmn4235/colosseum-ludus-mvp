# V305 — Haftalık Arena Yolu, şehir şampiyonları ve tanınırlık

Story girişi, her pazartesi Türkiye saatiyle 00.00’da başlayan tek bir 1–200 karşılaşma yoluna dönüşür. Sekiz hikâye teması haftalara sırayla uygulanır. Aynı haftada bütün hesaplar aynı karşılaşma düzenini görür. Yeni hafta ilerlemeyi ve sıralamayı yeniler; gladyatör, eşya, kazanılmış denarius ve şehir tanınırlığını korur. Önceki cihazda tutulan V303/V304 ilerlemesi haftalık ödül veya sıralamaya aktarılmaz.

## Kadro ve güç

Takım büyüklüğü karşılaşma numarasından bağımsızdır. İlk üç karşılaşma 1v1; sonraki eşleşmeler küçük düellolar ile en fazla 10v10 arasında değişir. 190. karşılaşma haftanın temasına göre 2v2 veya 3v3’tür. Her beş karşılaşmalık blokta yalnızca bir rakip takım bir kişi fazladır. Hayvan karşılaşmaları iki veya üç kişilik gruplarla sınırlıdır; dokuz türün her biri her yüz karşılaşmada bir kez çıkar. GX-1–GX-5 iki tarafta da bulunabilir ve kuşandıkları altı eşya +7 kalır.

Her rakip takımda tam bir insan şampiyon bulunur. Şehir katsayısı yalnızca o savaşçının saldırı hasarına bir kez uygulanır; can, zırh, hız, ekipman geliştirme seviyesi veya yetenek olasılığına ayrıca çarpılmaz. Normal savaşçıların ekipman seviyesi yol boyunca yükselir. Böylece ilerleyen karşılaşmalarda küçük takımlar da güçlü rakipler sunar.

| Şehir | Karşılaşmalar | Şampiyon saldırısı |
|---|---|---|
| Capua | 1–18 | ×1,18 |
| Ostia | 19–42 | ×1,22 |
| Korint | 43–67 | ×1,26 |
| Efes | 68–93 | ×1,30 |
| Antakya | 94–120 | ×1,34 |
| İskenderiye | 121–147 | ×1,38 |
| Kartaca | 148–174 | ×1,44 |
| Roma | 175–200 | ×1,50 |

Capua ×1,18 kullanıcının verdiği değerdir. Diğer yedi katsayı ilk denge ayarıdır. Şampiyonun kökeni ile karşılaşmanın şehri bu sürümde aynıdır; tanınırlık karşılaşmanın şehrine yazılır. Ayrıntılı kurallar ve mevcut haftanın 200 tam kadrosu `docs/story-weekly-v305.md` dosyasındadır.

## Sonuç, ödül ve sıralama

Bir karşılaşmanın haftadaki ilk galibiyeti gerçek hesap bakiyesine **5 denarius** ekler. Aynı zaferi tekrar göndermek veya aynı karşılaşmayı yeniden kazanmak ikinci ödülü vermez. Tam yolun haftalık ilk geçişi toplam **1.000 denarius** verir. İlk galibiyet ayrıca o şehirdeki kalıcı tanınırlığı ilk denge ayarı olarak **2 puan** artırır; bar 0–100 arasında kalır. Mağlubiyet, iptal veya süresi geçmiş savaş ödül ve tanınırlık vermez.

Haftalık sıralamada önce tamamlanan en yüksek karşılaşma, eşitlikte geçilmiş karşılaşmaların en iyi kazanma sürelerinin toplamı kullanılır. Yükleme ve bekleme süreleri bu süreye katılmaz. Hazırlık sayfasında sekiz şehir ve tanınırlık barları, ilk on sıra ve oyuncunun kendi sırası görülebilir.

Sonuç ekranındaki **verilen hasar** alanı belirginleştirildi. Sekiz mevcut savaş sayacı da korunur: dövüş süresi, verilen/alınan hasar, isabetli darbe, alt edilen rakip, blok, sıyrılma ve savuşturma. Sayaçlar oyuncunun gerçek karşılaşma verisidir. Sonraki karşılaşmanın numarası, adı, şehri, takım sayısı ve şampiyon katsayısı gösterilir. **Devam**, kayıt onaylandıktan sonra hazırlık sayfasını açar; **Geri** Arena Yolu’na döner. 200’den sonra 201 üretilmez.

Fotogerçekçi mevcut `season-magnus.webp` görseli haftalık tema başlığıyla kullanılır. Bu sürüm sekiz ayrı yeni görsel içermez. Siyah ve altın panel düzeni korunur.

## Hesap kaydı ve hata durumları

Yeni `ludus_story_private` şemasındaki ilerleme, giriş bileti, ilk geçiş ve tanınırlık tabloları doğrudan istemci yazımına kapalıdır ve RLS açıktır. Beş kimlik doğrulamalı RPC, oyuncunun kendi hesabına ait gladyatör ve ekipmandan savaş kopyası üretir. Normal arena sonuç, eşya kaybı ve ödül akışları değiştirilmez.

Hesap satırı kilidi eşzamanlı başlatma ve sonuçları sıraya koyar. Hesap başına bir etkin Arena Yolu bileti bulunur; yeni giriş önceki terk edilmiş bileti kapatır. Sonuç makbuzu değişmezdir. Yerel gönderim kuyruğu, sunucudan eşleşen makbuz gelene kadar sonucu saklar. Ağ veya kayıt hatasında ilerleme açılmaz; yeniden gönderim aynı ödülü çoğaltmaz. Yerel saklama kapalıysa sayfayı açık tutma bilgisi gösterilir.

Bilet en fazla iki saat ve başladığı haftanın sonuna kadar geçerlidir. Aynı haftada süre dolması, hafta değişimi ve başka girişle iptal edilmesi farklı sonuç durumlarıdır. Eski hafta sonuçları yeni haftanın yolunu veya ödüllerini etkilemez. Hesap değişimi başka oyuncunun kuyruğunu göndermez veya ilerlemesini göstermez.

Tek oyunculu savaşın mevcut güven modeli korunur: savaş sonucu istemciden bildirilir; sunucu kimliği, sahipliği, bileti, sırayı, süre sınırlarını ve ödül işlemini doğrular. Sunucuda savaş fiziği yeniden oynatılmaz ve tam hile önleme sağlandığı iddia edilmez.

## Doğrulama

- Katalog özellik kontrolleri sekiz haftada 200 karşılaşmayı, takım matematiğini, 18 hayvan karşılaşmasını, bütün GX’leri ve 40 kuşanılabilir eşyanın kapsamını doğrular.
- Gerçek savaş motoru testleri iki haftanın 400 kadrosunu, sekiz şehirde hasar katsayısını, ok/mızrak uçuşunu, ekipman yenilemeyi, GX alan vuruşunu ve can emmesini kapsar.
- İstemci ve sonuç testleri hesaba göre kayıt, tekrar gönderim, zaman aşımı, hatalı kayıt, hafta değişimi, iptal, mağlubiyet ve final sınırını denetler.
- PGlite testi 20 senaryoda 200 gerçek RPC geçişi, haftalık 1.000 denarius, tanınırlık sınırı, sahiplik ve izinleri doğrular.
- Tarayıcı denetimi gerçek 3D savaşlarla hazırlık, sonuç, 10v10, 190. karşılaşma, 200. final ve 852×393 / 568×320 / 393×852 görünümlerini kapsar. Fiziksel iPhone performans ölçümü yerine geçmez.

Sunucu göçü `supabase/migrations/20261202092230_story_weekly_v305.sql` dosyasıdır. Uygulandıktan sonra gerçek sunucuda salt okunur durum/sıralama denetimi ve yetki kontrolleri yapılmıştır; denetim için hesaplara ödül yazılmamıştır.
