# 🚗 Hidup di Jalan Jakarta

Game *arcade* lalu lintas 2D *top-down* bertema jalanan Jakarta dengan elemen lokal yang autentik, mekanik emosi/kesabaran pengemudi, kendaraan prioritas, serta audio dinamis berbasis **Web Audio API**.

## 🎮 Fitur Utama

### 1. Mode Permainan
- **Traffic Jam:** Menembus kemacetan Jakarta dengan manajemen kesabaran dan manuver menyalip.
- **Speedway:** Pacu kecepatan tinggi di jalan bebas hambatan.
- **Wrong Way · Mode Supir Gila:** Pemain berperan langsung sebagai *Supir Gila* berstrobo biru ilegal yang melaju melawan arus kemacetan dengan bonus *Near-Miss* 1.5x dan reaksi panik dari pengemudi lain.

### 2. Sistem Sabar & Kendali Dinamis
- **Penalti Tabrakan (`-30% Sabar`):** Setiap benturan langsung menguras 30% tingkat kesabaran.
- **Dynamic Intense BGM (`Sabar ≤ 25%`):** Tempo dan intensitas musik latar (Web Audio API) otomatis meningkat menjadi lebih tegang saat kesabaran menipis.
- **Sluggish Steering (`Sabar ≤ 10%`):** Respons kemudi melambat dan terasa berat saat pengemudi mulai stres.
- **Out of Control (`Sabar = 0%`):** Mobil mengalami *oversteer* acak dan sulit dikendalikan hingga pemain memulihkan kesabaran lewat *Near-Miss* atau koin `Rp`.

### 3. Kendaraan NPC & Event Prioritas
- **Lalu Lintas Harian:** Mobil penumpang, Taksi, Angkot, **Bus TransJakarta**, **Truk Box**, **Truk Kontainer**, serta **Mobil Mogok (`MOGOK!`)** lengkap dengan 4 titik *radial-glow* lampu hazard di mode malam.
- **Supir Gila (NPC):** SUV hitam berstrobo biru gril depan yang menyalip ugal-ugalan di celah sempit (tidak muncul di *Wrong Way*).
- **Ambulance:** Kendaraan medis merah-putih dengan sirine *Hi-Lo* (`-3 Armor` jika tertabrak); NPC otomatis menyingkir memberi jalan.
- **Iring-iringan Pejabat (VVIP):** Formasi 3 mobil Patwal + 1 sedan mewah VVIP melintasi 3 lajur (*Instant Game Over* jika tertabrak).
- **Pemadam Kebakaran (Damkar):** Konvoi 2–3 truk pemadam dengan sirine dan klakson *tetot-tetot* (*Instant Game Over* jika tertabrak).

### 4. Garasi, Power-Up & HUD
- **9 Kendaraan Garasi:** Mulai dari *Brio Macet*, *Avanza Sejuta Umat*, *Innova Reborn*, *Pajero Bos*, *Fortuner Tangguh*, hingga *Angkot Baja Legend*.
- **3 Power-Up:** *Mobil Polisi (Patwal)*, *Supermang Airlift*, dan *Thanos (Jentik Jari)*.
- **Forza-Style Combo HUD:** Indikator *multiplier* melayang dengan animasi *spring bounce*, tingkatan warna neon, dan *decay progress bar*.
- **GDD v2.0 & Export:** Dokumentasi desain game terintegrasi langsung di dalam aplikasi.

## 🛠️ Teknologi
- HTML5 Canvas & TypeScript / React
- Tailwind CSS
- Web Audio API (Procedural BGM & SFX)

## 🚀 Menjalankan Secara Lokal

```bash
npm install
npm run dev
