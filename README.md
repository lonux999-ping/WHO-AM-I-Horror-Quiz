# WHO AM I? — Horror Quiz

Game horor *survival quiz* 3D first-person berbasis browser. Pemain terbangun di rumah tua angker, harus menemukan **10 lembar kertas soal** yang tersebar secara fisik di dalam rumah, menjawab semuanya dengan benar untuk membuka 10 gembok pintu keluar, dan bertahan dari pocong yang akan memburu setiap kali ada jawaban salah atau waktu habis.

Dibuat dengan **HTML5, CSS3, JavaScript ES Modules, Three.js, dan Web Audio API**. Seluruh aset visual dan audio dibuat secara prosedural (tanpa file model/audio eksternal), sehingga game berjalan sebagai situs statis murni dan aman untuk GitHub Pages.

---

## 1. Fitur

- **First-person controller** penuh: WASD, mouse look (Pointer Lock), lari, jongkok, stamina, collision, head-bob, dan langkah kaki.
- **Rumah tua satu lantai** dengan foyer, koridor, ruang keluarga, kamar tidur, dapur, ruang makan, kamar mandi, gudang, dan aula belakang. Ada pintu berderit, jendela dipaku, tirai, furnitur, kabut, lampu kuning berkedip, dan landmark ruangan.
- **10 kertas soal 3D** (mesh kertas melengkung + penyangga + glow + rune) ditempatkan di 10 dari 14 titik spawn yang diacak setiap sesi. Kertas bukan ikon HUD.
- **Bank 34 soal pengetahuan umum**; 10 soal dipilih acak tanpa duplikat dan urutan opsi jawaban juga diacak.
- **Panel soal** dengan timer 18 detik, pilihan jawaban yang bisa diklik (atau tombol 1–4).
- **Gembok pintu keluar** dengan 10 indikator yang menyala satu per satu setiap jawaban benar.
- **AI Pocong asli (prosedural)** dengan state machine `PATROL`, `INVESTIGATE`, `CHASE`, `SEARCH`, `RETURN`; deteksi jarak + FOV + line-of-sight, pathfinding BFS pada grid (tidak menembus dinding), lompatan khas pocong, dan audio posisional.
- **Perburuan**: jawaban salah / waktu habis memicu pocong memburu pemain. Pemain bisa lari, memutus pandangan, atau bersembunyi di lemari.
- **Jumpscare + reset penuh**: tertangkap → jumpscare, layar "KAMU TERTANGKAP", lalu seluruh sesi direset (progres 0/10, soal baru, kertas aktif kembali, gembok terkunci, AI & posisi pemain reset).
- **Audio horor prosedural**: angin, dengung listrik, derit kayu, tetesan air, bisikan, detak jantung, langkah pocong, sting salah, dan jumpscare. Slider master/ambience/SFX.
- **UI lengkap**: layar judul, premis cerita, tutorial kontrol, HUD progres/stamina/objektif, crosshair + prompt interaksi, panel soal, feedback, pause, pengaturan, layar tertangkap, dan layar menang.
- **Pengaturan** volume, sensitivitas mouse, kualitas grafis (rendah/sedang/tinggi), dan opsi mengurangi efek jumpscare/getaran kamera. Disimpan di `localStorage`.
- **Fallback WebGL** bila browser tidak mendukung WebGL.

---

## 2. Kontrol

| Tombol | Aksi |
| --- | --- |
| `W A S D` / panah | Bergerak |
| Mouse | Melihat sekeliling |
| `Shift` | Berlari (menguras stamina) |
| `Ctrl` / `C` | Jongkok |
| `E` | Interaksi: baca soal, masuk/keluar lemari, buka pintu |
| `1` – `4` | Memilih jawaban saat panel soal terbuka |
| `Esc` | Menjeda / melepas kursor (klik layar untuk mengunci lagi) |

> Game dioptimalkan untuk desktop dengan mouse + keyboard. Perangkat sentuh belum memiliki kontrol khusus (lihat bagian Keterbatasan).

---

## 3. Cara menjalankan lokal

ES Modules memerlukan server HTTP (jangan membuka `index.html` lewat `file://`).

```bash
cd who-am-i            # folder proyek
python3 -m http.server 8000
```

Buka <http://localhost:8000> di Chrome atau Firefox modern.

Alternatif server statis lain:

```bash
npx serve .
# atau
php -S localhost:8000
```

Tidak ada proses build, backend, database, atau API berbayar. Three.js sudah disertakan secara lokal di `assets/vendor/three.module.js` (MIT), jadi game juga berjalan offline.

---

## 4. Deploy ke GitHub Pages

1. Buat repository GitHub (mis. `who-am-i`).
2. Upload seluruh isi folder proyek ke root repository, pastikan `index.html` ada di root.
3. Buka **Settings → Pages**.
4. Pada **Build and deployment**, pilih **Deploy from a branch**.
5. Pilih branch `main` dan folder `/ (root)`, lalu simpan.
6. Buka URL yang diberikan GitHub.

Semua path aset relatif (`./css/...`, `./js/...`, `./assets/...`), sehingga aman dipublikasikan pada subpath repository.

---

## 5. Struktur proyek

```text
who-am-i/
├── index.html              # struktur UI + import map Three.js
├── README.md               # dokumen ini
├── PROMPT.md               # brief desain
├── package.json            # metadata dev + skrip test bank soal
├── css/
│   └── style.css           # seluruh tampilan menu, HUD, panel soal, jumpscare
├── js/
│   ├── main.js             # entry point + fallback WebGL
│   ├── game.js             # state permainan, loop, interaksi, soal, hunt, reset
│   ├── player.js           # controller first-person, stamina, collision, hide
│   ├── enemy.js            # model pocong + state machine AI
│   ├── questions.js        # bank soal, pengacakan, validasi
│   ├── interactables.js    # kertas 3D, pintu keluar/gembok, hide spot
│   ├── audio.js            # seluruh audio prosedural Web Audio
│   ├── ui.js               # semua layar/HUD/panel dan event DOM
│   ├── level.js            # denah rumah, material, furnitur, cahaya, pathfinding
│   └── textures.js         # tekstur canvas prosedural (kayu, kertas, kain, dst.)
├── tests/
│   └── questions.test.mjs  # unit test bank soal (Node, tanpa browser)
└── assets/
    └── vendor/
        └── three.module.js # Three.js r160 (MIT)
```

Pemisahan tanggung jawab: `game.js` memegang satu sumber kebenaran state, `level.js` geometri & navigasi, `enemy.js` AI, `player.js` input/fisika pemain, `ui.js` presentasi.

---

## 6. Mekanik permainan

### Progres dan gembok
- HUD menampilkan `SOAL x/10` dan 10 pip.
- Jawaban benar menandai kertas selesai dan menyalakan satu indikator gembok.
- Pintu hanya bisa dibuka (`E`) setelah 10/10. Sebelumnya muncul pesan "Gembok masih terkunci".
- Setelah 10/10, objektif berubah menjadi instruksi kembali ke pintu keluar.

### Timer dan hukuman
- Setiap panel soal punya batas waktu **18 detik**.
- Jawaban salah atau waktu habis → sting audio, pesan, dan **perburuan pocong** selama 25 detik.
- Kertas yang dijawab salah **tidak** dikonsumsi agar permainan tetap bisa diselesaikan (10 kertas = 10 progres). Pemain boleh mencoba lagi, tetapi pocong sudah waspada.

### Pocong
- Melihat pemain bila jarak ≤ 14 m, berada dalam FOV 120°, dan line-of-sight tidak terhalang dinding.
- Saat perburuan, pocong mendapat petunjuk posisi terakhir; pemain dapat memutus pandangan atau bersembunyi.
- AI memakai pathfinding BFS sehingga tidak menembus dinding atau teleport.
- Saat berhasil menyentuh pemain (≤ 1,15 m) dan pemain tidak bersembunyi → tertangkap.

### Bersembunyi
- Lemari di kamar tidur dan gudang dapat dimasuki dengan `E`.
- Saat bersembunyi, pocong tidak dapat mendeteksi pemain; tekan `E` lagi untuk keluar.

### Reset
- Tertangkap → jumpscare → "KAMU TERTANGKAP" → hitung mundur 7 detik (atau tombol "Main Lagi Sekarang") → sesi baru dengan 10 soal acak baru dan seluruh state direset.

---

## 7. Mengganti bank soal

Edit `js/questions.js`:

```js
{
  id: 'q-unik',
  q: 'Pertanyaan?',
  options: ['A', 'B', 'C', 'D'],
  answer: 0, // indeks jawaban benar
}
```

Tidak perlu mengubah modul lain. `validateQuestionBank()` (dipakai unit test) memeriksa id duplikat, jumlah opsi, opsi duplikat, dan indeks jawaban tidak valid.

---

## 8. Mengganti / menambah aset

- **Tekstur**: semuanya digambar runtime di `js/textures.js` (canvas). Ganti fungsi seperti `makeWallpaperTexture()` untuk mengubah tampilan rumah, atau ganti material di `js/level.js`.
- **Model pocong**: dibuat prosedural di `Enemy.buildModel()` (`js/enemy.js`).
- **Kertas**: `Paper` di `js/interactables.js`.
- **Audio**: seluruh suara disintesis di `js/audio.js`; tidak ada file audio yang perlu diunduh.
- **Denah rumah**: grid 29×21 dibentuk di `buildGrid()` (`js/level.js`). Tambah dinding/pintu lewat helper `wallV` / `wallH`, lalu sesuaikan furnitur dan titik spawn kertas.

---

## 9. Pengaturan

Tersedia dari layar judul atau pause:

- Volume master, ambience, dan efek suara.
- Sensitivitas mouse.
- Kualitas grafis: rendah / sedang / tinggi (pixel ratio, shadow map, ukuran shadow).
- Kurangi efek jumpscare, kilatan, dan getaran kamera.

Pengaturan disimpan di `localStorage` (`whoami-settings-v1`).

---

## 10. Performa, kompatibilitas, aksesibilitas

- Target: laptop/PC kelas menengah di Chrome & Firefox modern.
- Dinding memakai `InstancedMesh`; tekstur dibuat sekali dan dipakai ulang; hanya satu directional light yang membayangi.
- Opsi kualitas mengurangi beban GPU; opsi "kurangi efek" menenangkan jumpscare dan shake untuk kenyamanan.
- Ukuran layar/resize ditangani; kehilangan pointer lock otomatis menjeda permainan; tab tidak aktif menjeda permainan.
- Fallback pesan ditampilkan bila WebGL tidak tersedia.
- Tidak ada aset berhak cipta pihak ketiga selain Three.js (MIT).

---

## 11. Keterbatasan yang diketahui (jujur)

- **Kontrol sentuh/mobile belum diimplementasikan.** Game membutuhkan mouse + keyboard (Pointer Lock API). Ini adalah area yang bisa ditambahkan di masa depan.
- Denah rumah satu lantai (bukan dua lantai) agar navigasi dan performa tetap stabil.
- AI memakai grid BFS + line-of-sight sampling, bukan navmesh kompleks; ini dipilih agar stabil dan tidak menembus dinding.
- Model pocong dan furnitur bersifat low-poly prosedural (placeholder berkualitas, bukan sculpt 3D).
- Audio posisional disederhanakan menjadi stereo panning + atenuasi jarak (bukan HRTF/Ambisonics penuh).
- Kertas yang salah dijawab tetap dapat dicoba lagi agar sesi selalu bisa diselesaikan; ini keputusan desain, bukan bug.

---

## 12. Pengujian

Proyek diuji otomatis dengan Playwright (Firefox) mencakup:

- Pemuatan tanpa error konsol, layar judul, premis, mulai gameplay.
- 10 soal unik, 10 kertas di sel berbeda yang semuanya dapat dijangkau dari spawn.
- Menjawab benar via UI menaikkan progres dan pip gembok; 10/10 membuka pintu dan layar menang.
- Jawaban salah dan waktu habis memicu perburuan.
- Tertangkap → jumpscare → layar tertangkap → restart penuh.
- Bersembunyi menyembunyikan pemain dari deteksi pocong.
- Restart, pause/resume, pengaturan tersimpan, collision dinding, gerak/stamina, dan AI tetap berada di sel valid.
- Bank soal divalidasi unik dan jawaban benar tetap terpetakan dengan benar setelah opsi diacak.

Menjalankan manual: buka di browser dan mainkan. Untuk unit test bank soal (Node 18+):

```bash
npm run test:questions
# atau
node tests/questions.test.mjs
```

---

## 13. Lisensi / kredit

- Three.js r160 — MIT License.
- Kode, desain rumah, karakter pocong, tekstur, dan audio dalam proyek ini dibuat orisinal untuk game ini.
- Inspirasi genre: survival horror dan *quiz horror*, tanpa menyalin aset dari game mana pun.
