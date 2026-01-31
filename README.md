# Hikaye Diyagram Tuvali (PWA)

Bu depo, oyun hikayesi/karakter/mekân takibi için sürükle-bırak diyagram tuvalini PWA (Progressive Web App) olarak sunar.

## Özellikler

- Sonsuz tuval (pan/zoom) ve sürükle-bırak kutular
- 12 bağlantı noktası (sol: 4, sağ: 4, üst: 2, alt: 2)
- Bağlantı modu ile kutular arası çizgiler (renk seçilebilir)
- Kutulara görsel ekleme ve alt kısma metin yazma
- Detay paneli (kalem simgesiyle düzenleme, kapatınca kaydetme)
- Açık/Koyu tema seçimi (başlangıç teması açık)
- Sağ tık kısayol menüsü
- Yerel kayıt (LocalStorage) + uygulama klasörü içindeki `save/` dizinine JSON kayıt

## Kullanım

```bash
python -m http.server 4173
```

Tarayıcıda `http://localhost:4173/index.html` adresini açın ve “Yükle” seçeneğiyle PWA olarak kurabilirsiniz.

## Notlar

- “Kayıt klasörü” ile uygulamanın bulunduğu klasörü seçtiğinizde içeride `save/` klasörü oluşturulur.
- Çerçeve PNG’lerini “Çerçeve PNG” seçeneğiyle yükleyerek kutucuklara stil verebilirsiniz.

## Geliştirme

- `index.html`, `styles.css` ve `renderer.js` UI/işlevsellik içerir.
- `service-worker.js` ve `manifest.json` PWA desteğini sağlar.
