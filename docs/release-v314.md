# V314 — İlk açılışta Ludus'a giriş

İlk açılışta Ludus belgesi beklerken giriş ekranı hiçbir durum göstermiyordu. Ayrıca Ludus'un yükleme ekranı, şehir haritasının bütün önizlemelerini içeren 2,09 MB'lık eşzamanlı betiği bekliyordu. Ludus artık kendi belgesinde zaten bulunan fotoğrafı ve küçük varış tanımını kullanır; bu gereksiz indirme giriş yolundan çıkarıldı. Harita ve diğer varış noktaları mevcut verilerini kullanmaya devam eder.

Giriş düğmesi ilk dokunuşta "Ludus açılıyor…" durumunu gösterir. Tekrarlanan dokunuşlar bekleyen indirmeyi yeniden başlatmaz. Belge yanıtı 15 saniye boyunca gelmezse aynı ekranda yeniden deneme açılır; uygulamayı kapatmaya gerek kalmaz. Geri dönüşte eski gezinme kilidi temizlenir. Hesap değiştirme ve şifre kurtarma işlemleri bekleyen girişi iptal eder; hesap bilgisi hazır olmadan giriş etkinleşmez.

Açılış animasyonunda görünen panelin bir saniye daha dokunmaya kapalı kalması da düzeltildi. İki saniyelik görsel sunum ve bir saniyelik animasyon korunur.

Doğrulama: Eski kodda ilk dokunuşun animasyon sırasında kaybolması ve yavaş belge yanıtında giriş ekranının değişmeden kalması tekrarlanabildi. Yeni kod; gerçek dokunma, ekranı döndürme, geciken hesap ve belge yanıtları, aynı uygulamada yeniden deneme ve geri dönüş senaryolarıyla sınanır. Gerçek Ludus belgesinde sonraki betik bekletilip dış fotoğraflar kapatıldığında yükleme ekranı ve mevcut 25 saniyelik kurtarma kontrolleri çalışır. Harita geçişleri ve dokuz çevrimdışı fotoğraf yüzeyi testleri başarılıdır. İlk dokunuş ve erken yükleme kontrolleri Chromium ve WebKit yayın testlerine eklendi.
