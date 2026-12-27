# Esmâ, dua ve zikir
Esmâ bölümü Kur’an’da Allah’a açıkça nispet edilen seçilmiş isim ve nitelemelerin kaynaklı bir araştırma derlemesidir. Geleneksel 99 isim listesinin tamamını, Kur’an'daki kesin isim sayısını veya her bir ismin tek bir çevirisini iddia etmez.

- `data/esma.json` seçilmiş isimler, kısa Türkçe anlamları, konu önerileri, ayet numarası ve ayetteki hedef sözcüğü içerir.
- `scripts/build_esma.py` her hedef sözcüğü mevcut Quranic Arabic Corpus morfoloji dosyasındaki ayet ile doğrular. Farklı yazım biçimleri yalnız doğrulama için normalleştirilir; gösterimde corpus biçimi korunur. Türkçe mealler `content/` dosyalarından aynen alınır, taslak/inceleme durumu gösterilir.
- Üretim ve geliştirme öncesinde kaynak doğrulaması zorunludur; uyuşmayan ayet veya sözcük varsa derleme başarısız olur. Üretilen `src/lib/esma.generated.ts` depoya eklenmez.
- Dua konularındaki önerilen isimler bağlama göre düşünme/okuma yardımcılarıdır. Ayet geçen dualar ile kişisel örnek dua ayrı gösterilir, sağlıkta tıbbi tedaviye alternatif veya herhangi bir kesin sonuç vadetmez.
- Zikir sayaçları dinî olarak öngörülen adetler değildir; sadece kullanıcının gönüllü kişisel sayımıdır. Sayaç ve son seçilen isim cihazın yerel depolamasında kalır; hesap veya sunucu gerekmez. Günün ismi cihaz tarihine göre sırayla gösterilir ve özel bir dinî gün/isim bağı kurulmaz.
