# Male Muscle miğfer kontrolü — hazırlık çalışması

Kaynak: `male_muscle_13290`, resmî MakeHuman CC0 varlık paketi. Test, kaynak OBJ'nin gerçek başını kullanır; Ludus sahibinin kafasıyla değiştirilmemiştir. Gövde 1,78 metreye ölçeklenmiş, yaklaşık çene-boyun sınırından üstte kalan kaynak yüzler ayrı statik test modeline alınmıştır. Son yüz/kas/kilo hedefleri uygulanmamıştır. Kaynak, lisans, hash ve tekrar üretim dosyaları `tools/helmet-fit/source/` ve `tests/fixtures/male-muscle-head/` altındadır.

Bu çalışma yeni gladyatörü oyuna geçirmez. Ana dalın modeli, istatistikler, menzil, çarpışma alanı, ekipman kimlikleri ve mevcut miğfer dosyaları değiştirilmemiştir.

## Gerçek geometri incelemesi

Yedi miğferin mevcut oyun koduyla hazırlanmış geometrisi, kaynak başla önden/yandan/arkadan Blender'da incelendi. Roma miğferinin mevcut V259 düzeltmesi de hesaba katıldı. Görseller nötr kontrol malzemeleri kullanır; dokuların oyun içi görünümünü veya tarayıcı performansını doğrulamaz.

![Mevcut ayarlar](baseline.webp)

| Miğfer | İlk gözlem | Deneme sonucu |
|---|---|---|
| Gladyatör | Burun bandı ve baş yüzeyi teması | Derinlik artırılan adayda geometrik kesişim bulunmadı; görünüm ve varyant kontrolü gerekli |
| Şövalye | Burun taşıyor, göz yarığı yukarıda | Önceki adayın kalan 16 alt yüz kesişimi, çene bölümüne en çok 12 mm öne doğru yumuşak geçişli düzeltmeyle giderildi; göz açıklığı ve üst bölüm değiştirilmedi |
| Kanatlı | Alında ve yanda görünür deri taşması | Genişletilip göz açıklığı yukarı alınan adayda yüzey kesişimi bulunmadı |
| Roma | Görsel olarak temiz, kulak çevresinde geometrik temas | Genişletilen adayda yüzey kesişimi bulunmadı |
| Vizörlü | Kulak bölgesinde temas, göz açıklığı yakın | Adayda yüzey kesişimi bulunmadı |
| Viking | Göz açıklıkları aşağıda | Yukarı alınan adayda yüzey kesişimi bulunmadı; gözler açıklıkta görünür |
| Çelik | Göz yarığı yukarıda | Kafa kırpımında temizdi; tam beden kontrolünde ensenin iki yanında 16 temas bulundu. Alt arka kenar en çok 10 mm yukarı alınarak giderildi; göz açıklığı değiştirilmedi |

![Deneme ayarları](candidates.webp)

Sayım, gerçek üçgenler arasındaki düzlemsel olmayan yüzey kesişimlerini ölçer. Yedi aday hem kırpılmış kafa hem de **boynu içeren tam kaynak beden** üzerinde sıfır kesişim verdi. Son görsel tam nötr bedenden üretilmiştir. Sıfır sayısı; görsel kalite, gözün görüş hattı, iç hacim konforu, minimum mesafe, aynı düzlemde temas, farklı yüzler veya animasyon için onay değildir. `tools/helmet-fit/candidates.json` yalnız deney ayarlarıdır; üretim yükleyicisi bunları kullanmaz. Yerel düzeltmeler yeni üçgen eklemez; göz açıklıkları, üst bölüm ve diğer beş miğferin geometrisi önceki adaya göre aynıdır.

## Kodda düzeltilenler

- İlk karakterin kafa ölçüsünü diğer karakterlere veren global önbellek kaldırıldı. Altı aktif runtime kendi karakterinin ölçüsünü kullanır.
- Saç, sakal, kaş, göz, diş ve ekipman kafa boyutunu büyütmez. Yeni dışa aktarımda `userData.helmetFitBody` açık sınıflandırması desteklenir.
- Morph/geometri/attribute değişimleri yeniden ölçülür. Ölçüm ilk nötr ekipman takma anında yakalanan skin dönüşümlerini kullanır; animasyon pozu kafa boyutunu bozmaz.
- Yeniden ölçümden sonra Roma miğferinin mevcut genişletme/kaydırma düzeltmesi bir kez yeniden uygulanır.
- Aynı miğfer takılıyken beden/geometri/morph değişimi için `LudusHelmets.requestRefit(m)` eklendi. Normal ekipman senkronizasyonu bir kez ölçer, takılı grubu korur ve sonraki karelerde hızlı yola döner. Her karede kafa geometrisi taranmaz. Yeni özelleştirme arayüzü, görünüm değişikliğini uyguladıktan sonra bu çağrıyı yapmalıdır.

## Doğrulama ve sınırlar

`node --test tests/helmet-head-fit.cjs tests/helmets-v189.cjs tests/helmet-identity-v194.cjs tests/helmet-budget-v195.cjs tests/helmet-v169.cjs`: **53/53 geçti**. Altı runtime'da gerçek mevcut gladyatörün morph değişimi, aynı takılı miğferi yeniden ölçme, değişimi geri alma ve Roma düzeltmesinin yalnız bir kez uygulanması dahil.

`node --test tests/helmet-motion-fit.cjs`: **48/48 geçti** (6 üst test + 42 miğfer testi). Yedi miğfer × altı runtime × sekiz hareket × on iki örnek = **4.032 hareket örneği**. Kafaya göre kayma, ekipman değiştirme, çıkarıp takma, paylaşılan geometri/malzemenin değişmemesi ve kare başına yeniden kurulmama kontrol edildi. Bunlar CPU sahne grafiği testleridir ve **mevcut `gladiator-mobile-v217` iskeletini** kullanır; Male Muscle animasyon testi değildir.

`python3 tests/helmet-static-fit.py`: **2/2 geçti**. Gerçek miğfer geometrisi yeniden dışa aktarılır, aday ayarlar uygulanır, hem kırpılmış kafa hem tam beden için yedi miğferin gerçek üçgen kesişimleri yeniden hesaplanır. Yerel düzeltmelerin göz bölgesini ve topolojiyi koruması ayrıca doğrulanır. Girdi hashleri ve sonuçlar `intersections-summary.json` dosyasındadır.

Yeni gövde için hâlâ gerekli:

- Gerçek rig/skin ağırlıkları ve seçilecek yüz/vücut morphlarıyla kontrol. Yeni rig ya da mesh değiştirilecekse karakter nötr pozda yeniden oluşturulmalı; animasyon ortasında eklenen mesh için nötr dönüşüm türetme desteklenmez.
- Yeni karakter özelleştirme arayüzünden `LudusHelmets.requestRefit(m)` çağrısını bağlama. Kemik ölçeğini değiştirmek eski nötr snapshot'ı yenilemez; rig/kemik oranı değişiminde nötr pozda yeni karakter oluşturulmalı.
- Karakter boyunu saç/miğfer dahil bütün grup yerine çıplak beden referansından ayarlama.
- 11 saç ve 6 sakal/bıyık seçiminin gerçek yeni gövdeye aktarılması; miğfer türüne göre örtülen saç/sakal parçalarının yönetimi. **Bu 66 birleşim test edilmedi.**
- Yürüme, koşma, saldırı, blok, yuvarlanma ve yere düşme; farklı boy ve yüz sınırları; fiziksel iPhone 16 Pro kontrolü.

Yerel Chromium başlatılamadı (çalıştırılabilir binary eksik; indirme uçları erişim hatası verdi). Bu nedenle burada tarayıcı piksel testi veya mobil FPS iddiası yoktur. Gerçek geometri için Blender CPU çıktısı kullanıldı.

Kaynak hazırlığının kalan bağımlılıkları: Male Muscle OBJ/proxy dosyası rigsızdır. Ludus sahibi GLB'sinde 10 saç + saçsız, 5 sakal/bıyık + sakalsız seçimleri bulunur; bu parçalar yeni bedene aktarılmamıştır. Mevcut sahip GLB'sinin bedeninde 14.517 vertex varken orijinal HM08 tabanında 19.158 vertex vardır; kaynak indeks eşlemesi olmadan proxy'yi doğrudan GLB vertex sırasına uygulamak güvenli değildir. Kaynak üzerinden ağırlık/morph aktarımı ve saç/sakal uyarlaması gerekir. Saç/sakalı ölçümden dışlamak, onların miğfer içinden görünmesini tek başına engellemez.

## Tekrar üretim

```bash
blender -b -P tools/helmet-fit/prepare.py -- --source tools/helmet-fit/source/male_muscle_13290.obj --output tests/fixtures/male-muscle-head
node tools/helmet-fit/export.cjs tests/fixtures/male-muscle-head /tmp/helmet-fit
blender -b -P tools/helmet-fit/intersections.py -- tests/fixtures/male-muscle-head/head.glb /tmp/helmet-fit/geometry.json /tmp/helmet-fit/baseline-intersections.json
python3 tools/helmet-fit/apply_candidates.py /tmp/helmet-fit/geometry.json tools/helmet-fit/candidates.json /tmp/helmet-fit/candidates.json
blender -b -P tools/helmet-fit/intersections.py -- tests/fixtures/male-muscle-head/head.glb /tmp/helmet-fit/candidates.json /tmp/helmet-fit/candidate-intersections.json
blender -b -P tools/helmet-fit/intersections.py -- tools/helmet-fit/source/male_muscle_13290.obj /tmp/helmet-fit/candidates.json /tmp/helmet-fit/body-intersections.json
blender -b -P tools/helmet-fit/render_geometry.py -- tools/helmet-fit/source/male_muscle_13290.obj /tmp/helmet-fit/candidates.json /tmp/helmet-fit/rendered
python3 tools/helmet-fit/contact_sheet.py /tmp/helmet-fit/rendered docs/helmet-fit/candidates.webp
python3 tests/helmet-static-fit.py
```

Kaynak üretimi aynı Blender sürümünde iki farklı çalışma dizininden birebir aynı GLB ve JSON verdi. Yeni model, deney ayarları ve bu görseller canlıya alınmadı.

## Üç servis teslim kontrolü — hazırlık dalı

2026-12-09: GitHub ana dalı V319 (`dd4c965`), Supabase `colosseum-ludus` projesi sağlıklı, Cloudflare'da `colosseumludus` R2 kovası mevcut; Pages/Workers uygulaması yok. Bu hazırlık dalı Supabase şemasını/fonksiyonlarını veya üretimdeki GLB dosyalarını değiştirmez. Kullanıcının her V sürümünü üç serviste tamamlama yetkisi `AGENTS.md` içine kaydedildi.

Canlı sürüm hazırlanırken mevcut GitHub test/merge/Pages kapısı izlenmeli; iki yeni Node miğfer testi `equipment-v168.yml` kontrollerine eklenmeli. Değişen runtime için `caravan-battle-v126.js`, `pit-visit-v172.js` ve `ranked-team-v244.html` içindeki yükleme sorguları; bunların üst yükleyicileri `caravan-field.html` ve `san-avlusu.html` sürüm sorguları da güncellenmeli. İlgili sayfa sürümleri ve gerçek birleştirme commit'ine bağlı R2 yayın kaydı birlikte doğrulanmalı. Bu hazırlık dalının gönderilmesi canlı sürüm yayını değildir.
