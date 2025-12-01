<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>
# HAYVAN-ŞİFRELERİ (Animal Codes)

Bu proje, görsel eşleştirme ve şifre çözme mekaniği etrafında kurgulanmış eğitsel bir oyun prototipidir. Oyuncunun hayvan figürleriyle verilen sıra/şifreleri çözerek doğru şekil kombinasyonlarını bulması amaçlanır. Proje React + TypeScript ile Vite üzerinde geliştirilmiştir.

**Proje Özeti:**
- **Amaç:** Görsel hafıza ve mantık yeteneğini eğlenceli bir arayüz ile test etmek.
- **Teknoloji:** React, TypeScript, Vite, Web Audio API, Google Gemini TTS (projede `@google/genai` ile entegrasyon öngörülmüş).
- **Klasör yapısı (özet):**
   - `components/` — UI bileşenleri (`ClueBoard`, `Mascot`, `PaintApp` vb.)
   - `services/` — ses ve TTS servisleri (`audioService.ts`, `geminiService.ts`)
   - `App.tsx`, `index.tsx` — uygulama giriş noktaları

Kurulum ve Çalıştırma
- Node >= 18 ve npm/yarn gereklidir. Aşağıdaki komutlarla bağımlılıkları kurup geliştirme sunucusunu başlatabilirsiniz:

```powershell
npm install
npm run dev
```

Uygulamayı derlemek (production):

```powershell
npm run build
npm run preview
```

Geliştirici Notları
- Proje React 19 ve Vite 6 ile yapılandırılmıştır.
- Ses üretimi için `services/geminiService.ts` içinde TTS entegrasyonu, `services/audioService.ts` ile oynatma kontrolü bulunmaktadır.
- `App.tsx` oyun mantığının büyük kısmını içerir: aşama üretimi, zamanlayıcılar, karakter oluşturucu ve seçim mantığı.

Kaynak Kod
- Projenin kaynak kodunun GitHub adresi: https://github.com/aliemregencer/sifreleme-oyunu.git

Rapor (Üniversite Teslimi)
- Projeyle ilgili üniversiteye teslim edilecek rapor çalışma dizininde `report.doc` (RTF) olarak eklenmiştir.

İleri Adımlar / Öneriler
- Test kapsaması ekleyin (ör. unit testler) ve CI pipeline kurun.
- TTS entegrasyonunu yerel mock ile test ederek API anahtarlarını güvenli hale getirin.
- Erişilebilirlik ve mobil performans testleri yapın.

İletişim
- Herhangi bir soru/istek için repo sahibiyle iletişime geçin (GitHub linki yukarıda).

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/drive/1WIzu4CFNtVYV91wBLhUSqyBcJTKAUnt-

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`
