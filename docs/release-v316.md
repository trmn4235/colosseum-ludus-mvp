# V316 — Arena, atölye ve kervan hata denetimi

V313 atölye tasarımı, V314 ilk giriş düzeltmesi ve V315 isim etiketleri üzerine uygulanır. Bekleme listesindeki özellikler, savaş dengesi, model ayrıntısı ve veritabanı şeması değiştirilmedi.

## Arena ve 3D kaynakları

- Aynı türden ikinci hayvan oluşturulduğunda ilk hayvanın modelini kendisine taşıyan hata düzeltildi. Her hayvanın iskeleti ve animasyon oynatıcısı bağımsız; geometri, malzeme ve dokular ortak kalır. Bir hayvanın kaldırılması diğerini veya sonraki karşılaşmayı bozmaz. Gerçek kaplan modeliyle önce ilk hayvanın kökünde 0, sonra 1 model kaldığı doğrulandı.
- Büyük hayvanlara çift kılıç darbesi, alan vuruşu ve kalkan kıran özel saldırıların erişimi normal yakın saldırıyla aynı gövde mesafesini kullanır. Uzaklaşan hedefe vuruş geçmez; insan hedeflerin menzili korunur.
- İki hayvanın çarpışma mesafesi iki gövdeyi de hesaba katar. Önceki tek hayvan + insan yarıçapı hesabından kaynaklanan iç içe geçme ve sıra bağımlılığı kaldırıldı.
- Havada ağla yakalanan kedigillerin havada kalma/yükseklik bilgisi temizlenir; yere inen animasyonla çarpışma durumu eşleşir.
- Aktif standart Colosseum tabanı 13 GLB, toplam 24.643.788 bayt (23,50 MiB): Colosseum 15.825.436; gladyatör ve 11 ekipman 8.818.352 bayt. Eski kök silah dosyaları aktif indirme değildir; mevcut optimize ekipman yaklaşık 606 KB'dir. Hayvan ve özel savaşçı kaynakları karşılaşmaya göre yüklenir. Bu sürüm dosya boyutu veya fiziksel cihaz FPS kazancı iddia etmez.

## Artı basma

- Yanıtsız envanter ve işlem istekleri 15 saniye sonra yeniden denenebilir.
- Belirsiz bağlantı/sunucu hatalarında kayıtlı işlem kimliği korunur. Sunucuda tamamlanmış işlemin kayıp yanıtı tekrar elmas harcatmaz.
- Gecikmiş yanıtların yeni işlem veya hesap durumunu değiştirmesi engellenir. Sessizce biten oturumda eski envanter ve bakiyeler temizlenir.

## Kervan

- Sunucuda doğrulanmış sonuç, yerel kayıt temizleme hatasıyla başarısız gösterilmez.
- Bozuk kayıt için kullanıcı tarafından seçilen, aynı karşılaşmayı baştan açma yolu bulunur. Geçerli kayıtlar korunur.
- Tamamlanmış veya terk edilmiş karşılaşma, depolama dolu olsa da eldeki doğrulama kaydıyla sonuçlandırılabilir. Kaydedilemeyen ilerleme mesajı bunu açıkça belirtir.
- Sonuç isteği 45 saniye, isteğe bağlı hata ayrıntısı 3 saniyeyle sınırlıdır; belirsiz sonuçta aynı savaş kaydı yeniden gönderilir.
- Kesin reddedilen klan kervanı isteği yeni işlemleri kilitlemez. Yanıtı belirsiz istek aynı kimlikle tekrar edilir.

## Doğrulama

Yerel genel testler: 334 başarılı, 1 mevcut isteğe bağlı atlama. Ek arena kontrolleri büyük hayvan menzili, iki hayvan çarpışması, havada ağ yakalama ve gerçek GLB yaşam döngüsünü kapsar. 200 haftalık karşılaşmanın her biri en fazla 7.200 simülasyon adımıyla tarandı; çalışma hatası ve geçersiz sayısal durum görülmedi. 198 karşılaşma bu süre içinde bitti; iki okçu karşılaşması 120 simülasyon saniyesinde devam ediyordu.

Tarayıcı testleri atölyede altı ekran ölçüsü, tüm işlem sonuçları, kayıp/geç yanıtlar, tek ödeme ve hesap izolasyonunu; kervanda bozuk/geçerli kayıt, dolu depolama, sonuç tekrarı ve hata zaman aşımını kapsar. Önceki kervan doğrulayıcı, replay, yedi ölçüde sonuç ekranı ve üretim/kervan veritabanı testleri başarılıdır. 14 aktif sayfadaki 553 HTML ve 243 CSS yerel kaynak bağlantısı mevcut; 271 aktif kod dosyası ve 63 HTML içi betik sözdizimi kontrolünden geçti. İlk giriş ve yükleme kurtarma kontrolleri korundu.

Canlı Supabase projesinde ilgili RPC imzaları mevcut; kervan combat ve defense dağıtımlarındaki 16 dosya kaynakla eşleşiyor. Oyuncu hesaplarında test savaşı veya gerçek envanter işlemi yapılmadı. Bot zamanlayıcısında iki eski hesap-satırı kilit bekleme zaman aşımı gözlendi; güvenli bir kök neden düzeltmesi kanıtlanmadığından bu sürüm sunucu şemasını değiştirmez. Fiziksel iPhone FPS ve canlı iki cihaz maçı ölçülmedi. Yayın için ayrıca zorunlu GitHub kontrollerinin geçmesi gerekir.
