# V314 — Ludus'a ilk dokunuşla giriş

Giriş paneli görünür olmaya başladığında bir saniye daha `inert` kalıyor, bu sıradaki ilk dokunuş tarayıcı tarafından yok sayılıyordu. Panel artık görünme animasyonunun başında etkileşime açılır. İki saniyelik görsel sunum ve bir saniyelik açılış animasyonu korunur; hesap bilgisi hazır olmadan giriş düğmesi yine etkinleşmez.

Giriş sayfasının betik sürümü güncellendi. Gerçek dokunma koordinatlarıyla çalışan regresyon testi eski kodda ilk dokunuşun kaybolduğunu ve ikinci dokunuşun çalıştığını tekrarladı. Düzeltilmiş kod; kayıtlı hesap, dikeyden yataya geçiş, animasyon sırasında döndürme, azaltılmış hareket ve geciken hesap yanıtı senaryolarını geçti. Mevcut giriş tasarımı ve hesap yükleme tarayıcı testleri de başarılı. Yeni ilk dokunuş testi Chromium ve WebKit yayın kontrollerine eklendi.
