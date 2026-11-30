# Hayvan Arenası varlıkları

Kaynak atıfları ve lisanslar [Görsel kaynakları](../../asset-credits-v21.txt) dosyasında yer alır.
İndirilmiş kaynak GLB’leri bir çalışma dizininde aşağıdaki adlarla tutun.

| Dosya | Kaynak |
| --- | --- |
| lion.glb | planeta-elefante |
| tiger.glb | Blender Artist |
| jaguar.glb | Ear.Rodriguez |
| elephant.glb | Rukh3D |
| donor-elephant.glb | AnimalAnimator, African Elephant Bull v3.0 |
| boar.glb | Polynudj |
| bear.glb | WildMesh 3D |

Katalogda birden fazla GLB seçeneği varsa 1K dokulu sürümü kullanın. Dönüşümdeki
eşlemeler bu kaynak GLB’lerin iskelet indekslerine bağlıdır. Kaynak dosya sürümü
değişirse eşlemeler ve temas noktaları yeniden kontrol edilmelidir.

Proje kökünden yürütün. Dönüşüm Python 3, NumPy, SciPy ve Pillow kullanır.

    python tools/animals-v298/build_animals.py /path/to/sources assets/animals-v298
    python tools/animals-v298/build_strikes.py assets/animals-v298 assets/animals-v298/strikes.js
    node --test tests/arena-animals-v298.cjs

Arenaya verilen klipler 24 Hz örneklenir ve ara kareler motorda enterpole edilir.
Yakın dövüşte saldırı pencerelerindeki temas noktaları yayınlanan GLB’lerden
örneklenir. Zamanlama değişirse temas dizisini de yeniden üretin. Dosyalarda
tek model ve bağlı dokular bulunur. Filde ayrıntılı kaynak gövde bulunmaz.

Tek oyunculu savaş seçiminden **Hayvan Arenası** açılır. Seçilen gladyatör ve
ekipman yerel antrenmana taşınır. Bu akış için Supabase şeması, ödül kaydı veya
yeni bir arena bileti gerekmez.
