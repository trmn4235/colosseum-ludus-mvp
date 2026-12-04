# V312 — Yazısız demir atölyesi

Geliştirme sahnesindeki atölye adı, başlık, hazır/sonuç yazıları, deneme maliyeti ve büyük + seviye kaldırıldı. Erişilebilir açıklamalar ve hata/yeniden deneme mesajları korundu. Alan, ahşap kaidesiz büyük demir örs ve tek büyük çekiç için kullanılır; varlıklar küçük, bağımsız SVG çizimleridir.

Normal hareket ayarında çalışma aşaması 900 ms yerine en az 2900 ms sürer; 900 ms sonuç gösterimiyle toplam asgari süre 3,8 saniyedir. Sunucu yanıtı beklenmeden sonuç üretilmez. Başarıda eşyanın gerçek silüeti üzerindeki ışık bandı yukarıdan aşağıya geçer. Başarısız ve korunmuş eşya soluk kalır. Yok olan eşyanın görseli sis açılmadan silinir; yeni eşya kullanıcı tarafından seçilene kadar örs boş tutulur. Azaltılmış hareket tercihi korunur.

Doğrulama: JavaScript ve HTML içi betik sözdizimi; mevcut atölye testine altı ekran boyutu, görünmez etiketler, tek çekiç, 2,9 saniye çalışma, aşağı yönlü parlama, koruma sonrası soluk görünüm ve yok oluş/kayıp yanıt sonrası boş örs kontrolleri eklenmiştir. Test işlemleri gerçek hesap verisi veya taş harcamaz.
