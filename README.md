# yakupberhuni.github.io

Yakup Berhuni — kişisel portföy sitesi. Saf HTML5, CSS3 ve Vanilla JavaScript; build adımı yok.

```
index.html            Sayfa iskeleti (semantik HTML, SEO / Open Graph)
css/style.css         Tema token'ları, koyu/açık tema, responsive düzen, animasyonlar
js/i18n.js            TR / EN metin sözlüğü
js/main.js            Dil, tema, filtre, mobil menü, kaydırma animasyonları, e-posta kopyalama
assets/images/        Profil ve proje görselleri
assets/cv/            yakup-berhuni-cv.pdf
```

**Görsel eklemek:** `<div class="img-placeholder">…</div>` bloğunu silip yerine
`<img src="assets/images/dosya.jpg" alt="...">` yaz. Her yer tutucunun üstünde hazır bir yorum satırı var.

**Metin değiştirmek:** `js/i18n.js` içinde ilgili anahtarı iki dilde de güncelle.

Yerelde önizleme: `python3 -m http.server` → http://localhost:8000
