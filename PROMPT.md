# PROMPT UTAMA --- PEMBUATAN GAME "WHO AM I?"

Bertindaklah sebagai **senior web game developer, 3D gameplay
programmer, horror game designer, technical artist, dan sound
designer**. Buat game horor 3D first-person yang benar-benar dapat
dimainkan di browser dengan judul **"WHO AM I?"**. Gunakan HTML5, CSS3,
JavaScript ES Modules, Three.js, Web Audio API, dan teknologi web statis
lain yang sesuai.

## Tujuan utama

Buat game survival horror quiz. Pemain terbangun di rumah tua angker dan
harus menemukan **10 soal pengetahuan umum**. Setiap soal diwujudkan
sebagai **lembar kertas 3D** yang benar-benar berada di dalam dunia
permainan. Pemain harus mengambil/membaca kertas dan menjawab
pertanyaannya. Setiap jawaban benar mengaktifkan satu bagian mekanisme
gembok pintu keluar. Setelah 10 jawaban benar, pemain dapat kembali ke
pintu dan membuka gembok untuk kabur.

Jika pemain menjawab salah atau waktu menjawab habis, aktifkan perburuan
oleh hantu. Jika hantu berhasil menangkap pemain, tampilkan jumpscare,
kemudian reset seluruh permainan dari awal.

## Premis cerita --- wajib ditampilkan sebelum bermain

Tampilkan narasi berikut dalam layar pembuka, dengan atmosfer misterius
dan teks yang mudah dibaca:

"Ketika membuka mata, kau sudah berada di sebuah rumah tua yang tak
pernah kau kenal. Pintu depan terkunci rantai dan gembok. Jendela dipaku
dari luar. Di lantai, sebuah pesan tertulis: 'Sepuluh pertanyaan.
Sepuluh jawaban. Hanya mereka yang mengingat dunia luar yang boleh
pergi.' Dari lorong terdengar suara kain terseret dan lompatan berat.
Ada sesuatu yang tinggal di rumah ini. Temukan sepuluh lembar soal,
jawab semuanya, lalu buka pintu keluar. Jangan sampai ia menemukanmu."

Setelah narasi, jelaskan tujuan: **Cari 10 kertas soal, jawab dengan
benar, hindari pocong, lalu buka pintu keluar.** Sediakan tutorial
kontrol sebelum pemain masuk ke gameplay.

## Gameplay wajib

### 1. Kamera dan kontrol first-person

-   Gunakan kamera first-person Three.js dan Pointer Lock API.
-   WASD bergerak, mouse melihat, Shift berlari, Ctrl/C jongkok, E
    berinteraksi, Esc untuk pause/unlock.
-   Tambahkan stamina yang terkuras saat berlari dan pulih saat tidak
    berlari.
-   Tambahkan collision yang konsisten agar pemain tidak menembus
    dinding, lantai, pintu, atau furnitur besar.
-   Tampilkan crosshair dan petunjuk interaksi ketika pemain mengarah ke
    objek yang bisa digunakan.

### 2. Sepuluh soal dan kertas 3D

-   Sediakan bank soal pengetahuan umum dalam modul terpisah.
-   Pilih 10 soal secara acak untuk setiap permainan baru; jangan ada
    soal yang sama dalam satu sesi.
-   Acak juga urutan pilihan jawaban.
-   Tempatkan kertas di beberapa ruangan dan titik spawn yang telah
    ditentukan.
-   Setiap kertas harus berupa mesh/objek 3D dengan material tekstur
    kertas, sedikit lengkungan atau detail tepi, serta bayangan. Jangan
    menggantinya dengan ikon HUD.
-   Kertas harus dapat ditemukan dan didekati pemain. Tekan E untuk
    membuka panel soal.
-   Panel menampilkan pertanyaan dan 3--4 pilihan jawaban yang dapat
    diklik.
-   Setiap kertas hanya dapat dijawab satu kali.
-   Jawaban benar: tandai kertas selesai, tambah progres 1/10, bunyikan
    feedback yang sesuai, dan perbarui gembok.
-   Jawaban salah: tampilkan feedback singkat, mainkan audio sting, lalu
    picu perburuan.
-   Terapkan batas waktu menjawab sekitar 15--20 detik. Jika waktu
    habis, perlakukan sebagai jawaban salah. Jika timer tidak digunakan,
    jelaskan mekanik alternatif dengan jelas.
-   Pertanyaan harus faktual, tidak ambigu, dan cocok untuk pengetahuan
    umum.

### 3. Pintu keluar dan gembok

-   Buat pintu keluar 3D yang jelas dikenali.
-   Modelkan gembok dengan 10 indikator/simbol.
-   Setiap jawaban benar mengaktifkan satu indikator.
-   Pintu tidak dapat dibuka sebelum progres 10/10.
-   Saat progres 10/10, tampilkan instruksi kembali ke pintu dan tekan E
    untuk membuka.
-   Tampilkan HUD objektif dan progres yang selalu akurat.

### 4. AI hantu pocong

Buat musuh utama berupa **pocong khas horor Indonesia** dengan model
orisinal: - Tubuh terbungkus kain kafan kusam, ikatan kain terlihat,
tekstur kain kotor, siluet tinggi, dan wajah pucat menyeramkan. - Buat
animasi bergerak seperti pocong melompat/bergerak dengan tubuh
terikat. - Jangan memakai aset atau desain karakter berhak cipta dari
game lain. - Buat AI berbasis state machine dengan state `PATROL`,
`INVESTIGATE`, `CHASE`, `SEARCH`, dan `RETURN`. - PATROL: bergerak di
waypoint rumah. - INVESTIGATE: mendatangi sumber suara atau lokasi
terakhir yang diketahui. - CHASE: mengejar pemain saat terlihat atau
ketika perburuan dipicu. - SEARCH: mencari di sekitar lokasi terakhir
setelah kehilangan pandangan. - RETURN: kembali ke jalur patroli. -
Gunakan jarak deteksi, field of view, raycast line-of-sight, dan
collision/rintangan. - Jangan membuat musuh menembus tembok atau
teleport ke pemain. - Pemain harus dapat memutus line-of-sight dan
bersembunyi. Setelah kehilangan jejak, AI mencari sementara, bukan
mengetahui posisi pemain tanpa batas. - Buat perilaku menegangkan namun
adil. Beri petunjuk audio saat musuh mendekat.

### 5. Jumpscare dan reset penuh

-   Jika jarak/collision musuh dengan pemain memenuhi kondisi
    tertangkap, kunci input pemain.
-   Jalankan animasi serangan/mendekat dan jumpscare singkat dengan efek
    suara.
-   Tampilkan layar "KAMU TERTANGKAP".
-   Setelah jeda singkat, mulai ulang permainan sepenuhnya di titik
    awal.
-   Reset progres menjadi 0/10, pilih 10 soal baru, aktifkan kembali
    seluruh kertas, kunci gembok, reset AI dan posisi pemain.
-   Jangan menyimpan progres soal setelah pemain tertangkap.
-   Berikan opsi mengurangi intensitas flash/camera shake untuk
    kenyamanan.

## Desain rumah dan atmosfer

Buat rumah tua 3D yang terasa seperti lokasi horor Indonesia: ruang
depan, ruang keluarga, dapur, ruang makan, kamar tidur, kamar mandi,
gudang, serta koridor sempit. Boleh dibuat dua lantai jika navigasi dan
performa tetap baik.

Lingkungan harus memiliki: - Dinding kusam dan mengelupas, lantai
kayu/ubin tua, noda lembap, jendela berdebu, furnitur usang, tirai,
lemari, dan pintu berderit. - Pencahayaan redup dengan lampu kuning
berkedip, bayangan kuat, kabut tipis, dan area gelap yang tetap bisa
dinavigasi. - Landmark visual agar pemain dapat mengingat lokasi dan
menemukan jalan kembali ke pintu keluar. - Tempat bersembunyi seperti
lemari atau bawah meja jika sesuai. - Collision dan navigasi yang benar.
Jangan menempatkan soal di lokasi yang tidak dapat dijangkau. - Kertas
soal disebarkan di beberapa area. Variasikan titik spawn setiap sesi.

## Audio wajib

Buat soundscape horor yang mendukung ketegangan: - Ambient angin,
dengung listrik, kayu berderit, tetesan air, dan suara rumah tua. -
Langkah/lompatan pocong dengan audio 3D positional. - Suara napas,
bisikan samar, pintu berderit, dan bunyi objek jatuh. - Saat pocong
mendekat, audio berubah makin intens. - Jawaban salah memicu sting
singkat dan memulai ancaman. - Jumpscare memiliki audio sting yang kuat
tetapi singkat. - Gunakan aset audio orisinal atau aset berlisensi yang
boleh digunakan. - Tambahkan slider master volume, ambience, dan SFX.
Patuhi kebijakan autoplay browser: mulai audio setelah interaksi pertama
pemain.

## UI wajib

Buat tampilan polished dan konsisten: - Title screen: **WHO AM I?** -
Tombol Mulai, Pengaturan, dan Cara Bermain. - Layar premis cerita
sebelum gameplay. - HUD progres soal `0/10`, stamina, dan objektif. -
Crosshair dan prompt interaksi. - Panel soal yang mudah dibaca. -
Feedback benar/salah. - Pause menu. - Layar tertangkap dan restart. -
Layar menang saat pintu keluar berhasil dibuka. - Pengaturan volume dan
sensitivitas mouse. - Opsi mengurangi efek jumpscare/visual shake.

## Teknologi dan batasan deployment

-   Gunakan HTML5, CSS3, JavaScript ES Modules, dan Three.js.
-   Game harus dapat berjalan sebagai **static website di GitHub
    Pages**.
-   Jangan mewajibkan backend, database, server Node.js produksi, atau
    API berbayar.
-   Gunakan path relatif untuk seluruh asset agar aman di subpath GitHub
    Pages.
-   Sediakan `index.html` di root repository.
-   Pastikan import Three.js dan dependency memakai versi yang
    konsisten.
-   Sediakan fallback pesan jika WebGL tidak tersedia.
-   Jangan menggunakan `file://` sebagai cara pengujian utama;
    dokumentasikan server lokal statis seperti
    `python3 -m http.server 8000`.

Struktur proyek yang disarankan:

``` text
who-am-i/
├── index.html
├── README.md
├── PROMPT.md
├── css/style.css
├── js/
│   ├── main.js
│   ├── game.js
│   ├── player.js
│   ├── enemy.js
│   ├── questions.js
│   ├── interactables.js
│   ├── audio.js
│   ├── ui.js
│   └── level.js
└── assets/
    ├── models/
    ├── textures/
    ├── audio/
    └── fonts/
```

Kamu boleh mengubah struktur jika ada alasan teknis, tetapi tetap
pisahkan modul berdasarkan tanggung jawab.

## Standar kualitas implementasi

1.  Jangan hanya membuat konsep, mockup, atau halaman menu. Buat game
    yang dapat dimainkan.
2.  Implementasikan loop gameplay end-to-end terlebih dahulu.
3.  Gunakan procedural/low-poly Three.js placeholder jika model
    eksternal belum tersedia. Jangan membuat asset path palsu.
4.  Pastikan seluruh tombol, interaksi, timer, collision, AI, audio,
    restart, dan win condition benar-benar berfungsi.
5.  Jangan meninggalkan fungsi penting sebagai TODO atau pseudocode.
6.  Tangani resize, pause, kehilangan pointer lock, tab tidak aktif, dan
    restart dengan benar.
7.  Hindari memory leak: bersihkan listener, timer, audio node, dan
    objek yang perlu dibuang saat restart.
8.  Pastikan tidak ada error fatal di console.
9.  Komentar kode bagian yang kompleks dan dokumentasikan cara mengganti
    bank soal serta asset.
10. Jika ada keterbatasan browser atau AI/pathfinding, pilih
    implementasi sederhana yang stabil dan jelaskan secara jujur.

## Tahapan pengerjaan

Kerjakan berurutan: 1. Buat struktur proyek dan scene Three.js. 2. Buat
rumah, pencahayaan, collision, dan first-person controller. 3. Buat
kertas 3D, bank soal acak, panel pertanyaan, dan progres gembok. 4. Buat
AI pocong dengan patrol, investigate, chase, search, dan return. 5. Buat
perburuan setelah jawaban salah/waktu habis, jumpscare saat tertangkap,
serta reset penuh. 6. Tambahkan audio horor, UI, menu, pengaturan, dan
polish visual. 7. Uji seluruh alur menang/kalah dan perbaiki bug. 8.
Tulis README yang berisi kontrol, fitur, struktur file, cara menjalankan
lokal, dan cara deploy GitHub Pages.

## Definisi selesai

Game baru dianggap selesai apabila: - Dapat di-host di GitHub Pages
tanpa backend. - Pemain dapat memainkan game dalam first-person. -
Terdapat 10 soal acak berbentuk kertas 3D. - Jawaban benar mengisi
progres gembok. - Jawaban salah/waktu habis memicu perburuan. - Pocong
dapat patroli dan mengejar dengan navigasi yang masuk akal. - Jumpscare
terjadi ketika pemain tertangkap. - Tertangkap mengulang semua progres
dari awal. - Sepuluh jawaban benar memungkinkan pintu keluar dibuka. -
Terdapat audio horor, premis awal, menu, pause, dan layar menang. -
Tidak ada tombol palsu, placeholder fungsi inti, atau error fatal.

**Mulailah dengan membuat seluruh file proyek dan implementasi yang
dapat dijalankan. Jangan berhenti setelah memberikan rencana.**
