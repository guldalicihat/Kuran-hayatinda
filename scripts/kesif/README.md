# Keşif Motoru — özel entegrasyon testi
Mevcut data/raw/quran-morphology.txt ve data/surah_meta.json dosyalarından oluşturulur. Ham veri değişmez; 114 sûre, 6.236 ayet, 77.429 yazılı kelime doğrulanır.
 
`npm run test:kesif` motor kontrollerini yapar. `npm run dev` ve `npm run build` öncesinde public/kesif/index.html oluşturulur (gitignore). Sor ekranında Keşif Motoru kartı, ayet sayfalarına ve Sor ekranına geri dönüş bulunur. Türkçe meal mevcut content kayıtlarından, yalnız kullanıcı detay açtığında alınır; incelendi/taslak ayrımı gösterilir.

Sayım türleri: kök, lemma, yüzey, ardışık ifade, namazı kıl emri. Jaccard aynı ayette kök örtüşmesini ölçer, anlam eşitliği değildir. Eşit sayı grupları kanıt değildir. Sınırlı Türkçe kavram sözlüğü vardır; serbest cümle yorumlanmaz.

Kaynak ve lisans: KAYNAKLAR.md. Açık yayından önce veri kaynağı lisansları, özgün metin, mevcut açıklamalar ve gerçek mobil tarayıcı testleri incelenmelidir. Ana dala birleştirme ve GitHub Pages yayınını ayrıca onaylayın.
