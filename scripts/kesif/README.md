# Keşif Motoru — araştırma sürümü
Mevcut data/raw/quran-morphology.txt ve data/surah_meta.json dosyalarından oluşturulur. Ham veri değişmez; 114 sûre, 6.236 ayet, 77.429 yazılı kelime doğrulanır.
 
`npm run test:kesif` motor kontrollerini yapar. `npm run dev` ve `npm run build` öncesinde public/kesif/index.html oluşturulur (gitignore). Sor ekranında Keşif Motoru kartı, ayet sayfalarına ve Sor ekranına geri dönüş bulunur. Türkçe meal mevcut content kayıtlarından, yalnız kullanıcı detay açtığında alınır; incelendi/taslak ayrımı gösterilir.

Sayım türleri: kök, lemma, yüzey, ardışık ifade, namazı kıl emri. Jaccard aynı ayette kök örtüşmesini ölçer, anlam eşitliği değildir. Eşit sayı grupları kanıt değildir. Sınırlı Türkçe kavram sözlüğü vardır; serbest cümle yorumlanmaz.

Kaynak ve lisans: KAYNAKLAR.md. Quranic Arabic Corpus v0.4 © 2011 Kais Dukes (GNU GPL-3.0), mustafa0x/quran-morphology uyarlaması; Tanzil Quran Text © 2007–2021 Tanzil Project (CC BY 3.0). Kaynak verinin biçimleri değiştirilmeden birleştirilir. Ham veri ve üretim kaynakları GitHub’da erişilebilir. GPL metni çıktı ile birlikte sunulur. Ayrıntılar: https://corpus.quran.com/download/ ve https://tanzil.net/docs/Text_License.
