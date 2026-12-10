# Who am I?

## Horror Quiz --- Game Design & Development README

**Who am I?** adalah game horor 3D first-person berbasis web. Pemain
terbangun di sebuah rumah tua yang gelap dan harus menemukan serta
menjawab **10 soal pengetahuan umum** untuk membuka gembok pintu keluar.
Setiap soal muncul sebagai lembar kertas 3D yang diletakkan secara fisik
di berbagai ruangan.

Jika pemain salah menjawab atau gagal menjawab dalam batas waktu, hantu
akan mendapat petunjuk lokasi dan mulai memburu pemain. Jika tertangkap,
pemain mengalami jumpscare lalu permainan dimulai ulang dari awal: 10
soal, posisi kertas, dan progres jawaban di-reset.

Game mengambil inspirasi dari ketegangan survival horror seperti
*Granny*, tetapi harus memiliki identitas, desain rumah, karakter,
audio, puzzle, dan aset orisinal sendiri.

------------------------------------------------------------------------

## 1. Premis cerita

Pemain terbangun di lantai sebuah rumah tua yang tidak dikenal. Semua
jendela dipaku, listrik hampir padam, dan pintu depan terkunci dengan
rantai serta gembok besar. Di dekat pemain terdapat secarik pesan:

> "Sepuluh pertanyaan. Sepuluh jawaban. Jika kau ingin keluar, buktikan
> bahwa kau masih mengingat dunia di luar sana. Jangan biarkan penghuni
> rumah menemukanmu."

Pemain harus menjelajahi rumah, mencari sepuluh lembar soal, membaca
pertanyaan, lalu memilih jawaban yang benar. Setiap jawaban benar
membuka satu bagian mekanisme gembok. Setelah sepuluh jawaban benar,
pintu keluar dapat dibuka. Namun, penghuni rumah tidak akan membiarkan
pemain pergi dengan mudah.

------------------------------------------------------------------------

## 2. Core gameplay loop

1.  Pemain membaca catatan pembuka dan memahami tujuan.
2.  Pemain menjelajahi rumah dalam sudut pandang first-person.
3.  Pemain mencari kertas soal 3D yang ditempatkan di lokasi berbeda.
4.  Pemain mendekati dan berinteraksi dengan kertas.
5.  UI menampilkan pertanyaan dan pilihan jawaban.
6.  Jawaban benar menambah hitungan progres.
7.  Jawaban salah atau waktu habis memicu fase perburuan: hantu
    mengetahui petunjuk lokasi pemain dan mengejar.
8.  Pemain dapat bersembunyi atau memutus garis pandang, lalu
    melanjutkan pencarian.
9.  Setelah 10 soal benar, pemain menuju pintu keluar dan membuka
    gembok.
10. Jika hantu menangkap pemain, tampilkan jumpscare singkat lalu
    restart penuh dari awal.

**Penting:** Jumpscare tidak boleh muncul secara acak tanpa sebab.
Jumpscare utama terjadi saat hantu berhasil menangkap pemain. Jawaban
salah atau waktu habis memicu ancaman/perburuan dan efek audio-visual,
sehingga pemain masih memiliki kesempatan untuk kabur.

------------------------------------------------------------------------

## 3. Persyaratan gameplay

### First-person controller

-   Kamera first-person dengan kontrol mouse menggunakan Pointer Lock
    API.
-   WASD untuk bergerak, mouse untuk melihat, `Shift` untuk berlari,
    `Ctrl` atau `C` untuk jongkok, `E` untuk interaksi.
-   `Esc` melepas pointer lock dan membuka jeda.
-   Tambahkan stamina saat berlari; stamina pulih saat berjalan atau
    diam.
-   Tampilkan crosshair kecil dan petunjuk interaksi kontekstual.
-   Sediakan sensitivitas mouse dan volume audio pada menu pengaturan.
-   Buat kontrol alternatif yang nyaman untuk perangkat tanpa mouse bila
    memungkinkan.

### Sistem soal

-   Tepat 10 soal per sesi.
-   Pertanyaan diacak dari bank soal setiap permainan baru.
-   Hindari pertanyaan duplikat dalam satu sesi.
-   Sebarkan kertas soal di titik spawn yang telah ditentukan pada
    berbagai ruangan.
-   Setiap kertas adalah objek 3D di dunia, bukan sekadar ikon UI.
-   Saat didekati, kertas dapat disorot; tekan `E` untuk membaca.
-   Tampilkan pertanyaan dan 3--4 pilihan jawaban pada panel UI yang
    mudah dibaca.
-   Satu kertas hanya dapat diselesaikan sekali.
-   Jawaban benar: tandai kertas sebagai selesai, tambahkan progres
    `x/10`, dan berikan feedback positif yang halus.
-   Jawaban salah: beri feedback, bunyikan sting audio, lalu aktifkan
    perburuan.
-   Opsional: timer menjawab sekitar 15--20 detik. Jika habis,
    perlakukan seperti jawaban salah.
-   Acak urutan opsi jawaban tanpa mengubah pasangan jawaban yang benar.
-   Simpan bank soal dalam file JavaScript/JSON terpisah agar mudah
    diedit.
-   Gunakan soal pengetahuan umum yang sesuai untuk pemain umum, dengan
    jawaban faktual dan tidak ambigu.

### Pintu keluar dan progres

-   Pintu keluar memiliki gembok dengan 10 slot/simbol indikator.
-   Setiap jawaban benar mengaktifkan satu indikator.
-   Pintu tidak bisa dibuka sebelum 10 jawaban benar.
-   Setelah 10 jawaban benar, pemain harus kembali ke pintu dan menekan
    `E` untuk membuka gembok.
-   Tampilkan pesan objektif yang jelas, misalnya "Temukan soal: 4/10".
-   Jangan mengunci pemain dalam kondisi yang tidak mungkin
    diselesaikan.

### Musuh AI: Pocong

Buat hantu pocong orisinal yang terinspirasi folklor Indonesia, bukan
menyalin model atau aset dari game lain. - Siluet tinggi, tubuh
terbungkus kain kafan kusam, ikatan kain terlihat, tekstur kain kotor
dan lembap. - Wajah pucat menyeramkan dengan detail secukupnya; hindari
gore berlebihan. - Animasi bergerak khas pocong: lompatan pendek/gerakan
terikat yang tetap terasa mengancam. - AI menggunakan state machine: -
`Patrol`: berkeliling rumah melalui waypoint. - `Investigate`: menuju
lokasi suara atau petunjuk terakhir. - `Chase`: mengejar pemain setelah
mendeteksi pemain atau perburuan dipicu. - `Search`: mencari di sekitar
posisi terakhir pemain setelah kehilangan pandangan. - `Return`: kembali
ke area patroli jika pencarian berakhir. - Deteksi pemain menggunakan
jarak, field of view, dan line-of-sight/raycast. - Berikan batas
kecepatan dan navigasi yang wajar agar musuh tidak menembus dinding. -
Jika navmesh terlalu kompleks, gunakan waypoint graph dan pemeriksaan
rintangan. - Tingkat kesulitan dapat meningkat perlahan, tetapi AI harus
tetap adil dan dapat dipahami. - Musuh tidak boleh mengetahui posisi
pemain secara permanen jika pemain sudah bersembunyi dan kehilangan
line-of-sight.

### Jumpscare dan reset

-   Saat musuh menyentuh/menangkap pemain, hentikan kontrol sementara.
-   Mainkan animasi mendekat/serangan dan jumpscare singkat dengan audio
    sting.
-   Hindari flash berlebihan; sediakan opsi mengurangi efek visual.
-   Setelah jumpscare, tampilkan teks "KAMU TERTANGKAP" lalu restart
    level.
-   Reset penuh: progres soal kembali `0/10`, semua kertas kembali
    aktif, status gembok terkunci, AI kembali ke kondisi awal, dan
    pemain spawn di titik awal.
-   Jangan mempertahankan progres lama setelah tertangkap.

------------------------------------------------------------------------

## 4. Desain rumah dan level

Buat rumah tua dua lantai atau satu lantai luas dengan beberapa area
yang saling terhubung. Pastikan ukuran dan tata letaknya mudah
dinavigasi, tetapi tetap membingungkan secara atmosferik.

Area yang disarankan: - Ruang depan: titik bangun pemain dan pintu
keluar. - Ruang keluarga: furnitur tertutup kain, televisi rusak. -
Dapur: meja, lemari, wastafel, suara tetesan air. - Ruang makan: meja
panjang dan kursi tidak beraturan. - Kamar tidur: lemari pakaian yang
dapat menjadi tempat bersembunyi. - Kamar mandi: cermin kusam dan lampu
berkedip. - Gudang: rak, kardus, dan jalur sempit. - Koridor: lorong
gelap dengan beberapa titik buta. - Tangga/lantai atas (jika dibuat):
gunakan sebagai area opsional untuk memperluas eksplorasi.

Ketentuan level: - Buat denah yang saling terhubung dan memiliki
landmark yang mudah dikenali. - Tempatkan 10 kertas pada lokasi spawn
yang telah ditentukan dan acak lokasi/urutan kemunculannya setiap
sesi. - Hindari spawn kertas di dalam geometri, di balik objek yang
tidak dapat dijangkau, atau di area yang tertutup permanen. - Sediakan
tempat bersembunyi seperti lemari atau bawah meja jika sesuai. - Gunakan
collision untuk dinding, lantai, furnitur besar, dan pintu. - Jangan
membuat lorong buntu yang membuat pemain pasti tertangkap. - Pintu
keluar harus selalu dapat ditemukan kembali melalui landmark atau
petunjuk visual.

------------------------------------------------------------------------

## 5. Arahan visual dan audio

### Visual

-   Gaya: 3D horror realistis-stilisasi, kusam, lembap, berdebu, dan
    minim cahaya.
-   Palet warna: cokelat tua, abu-abu, hijau kusam, dan aksen cahaya
    kuning redup.
-   Pencahayaan: lampu berkedip, bayangan kuat, kabut tipis,
    volumetric-like fog bila performa memungkinkan.
-   Gunakan tekstur dinding mengelupas, lantai kayu tua, noda air,
    jendela berdebu, dan furnitur usang.
-   Tambahkan detail lingkungan seperti pintu berderit, tirai bergerak,
    bayangan sekilas, dan objek kecil yang jatuh.
-   Kertas soal harus terlihat seperti kertas fisik: mesh tipis, tekstur
    kertas, sedikit melengkung, bayangan, dan posisi di atas
    meja/lantai/rak.
-   Pastikan pertanyaan tetap terbaca saat panel UI terbuka.

### Audio

-   Ambient loop: angin, dengung listrik, kayu berderit, tetesan air,
    dan suara rumah tua.
-   Audio 3D positional untuk langkah pocong, napas, ketukan, dan suara
    dari ruangan lain.
-   Musik sangat minimal; gunakan keheningan untuk membangun ketegangan.
-   Saat AI mendekat, tingkatkan intensitas langkah, napas, atau
    low-frequency drone.
-   Jawaban salah memicu sting pendek dan suara hantu mulai aktif.
-   Jumpscare memiliki audio sting yang kuat tetapi tidak terlalu
    panjang.
-   Gunakan audio berlisensi sesuai atau audio buatan sendiri; jangan
    mengambil aset berhak cipta tanpa izin.
-   Sediakan slider master, ambience, dan SFX; hormati mute dan
    pengaturan volume.

------------------------------------------------------------------------

## 6. Teknologi dan struktur proyek

Gunakan teknologi web statis agar dapat di-host langsung melalui
**GitHub Pages**: - HTML5 untuk halaman dan struktur UI. - CSS3 untuk
menu, HUD, panel soal, dan efek layar. - JavaScript ES Modules untuk
logika permainan. - Three.js untuk rendering 3D. - Pointer Lock API
untuk kontrol first-person. - Web Audio API atau audio HTML untuk
suara. - Opsional: library pathfinding/navmesh jika benar-benar
diperlukan.

Jangan mewajibkan backend, database, Node server, atau API berbayar.
Proyek harus berjalan sebagai situs statis. Gunakan CDN atau dependency
yang dapat diakses browser, dan dokumentasikan versinya. Jika
menggunakan import map/CDN, pastikan kompatibel dengan GitHub Pages dan
browser modern.

### Struktur folder yang disarankan

``` text
who-am-i/
├── index.html
├── README.md
├── PROMPT.md
├── css/
│   └── style.css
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
├── assets/
│   ├── models/
│   ├── textures/
│   ├── audio/
│   └── fonts/
└── docs/
    └── controls.md
```

Jika AI memilih struktur berbeda, pertahankan pemisahan tanggung jawab
yang setara.

------------------------------------------------------------------------

## 7. Arsitektur kode yang diharapkan

-   `main.js`: inisialisasi renderer, scene, kamera, dan game.
-   `game.js`: state permainan, mulai, menang, kalah, dan restart.
-   `player.js`: first-person movement, stamina, collision, dan
    interaksi.
-   `enemy.js`: state machine AI, deteksi, patrol, chase, dan tangkap
    pemain.
-   `questions.js`: bank soal, pengacakan, validasi jawaban, dan
    progres.
-   `interactables.js`: kertas soal, pintu, gembok, lemari, dan objek
    interaktif.
-   `audio.js`: pengelolaan audio, positional sound, volume, dan
    transisi.
-   `ui.js`: menu, HUD, panel soal, pause, setting, dan layar hasil.
-   `level.js`: geometri rumah, material, lighting, waypoint, dan spawn
    point.

Gunakan satu sumber kebenaran untuk state permainan. Hindari membuat
beberapa penghitung progres yang dapat berbeda. Pisahkan update loop,
input, rendering, dan logika AI.

------------------------------------------------------------------------

## 8. UI/UX yang wajib tersedia

-   Layar judul: **WHO AM I?**
-   Tombol `Mulai`, `Pengaturan`, dan `Cara Bermain`.
-   Premis cerita ditampilkan sebelum gameplay dimulai.
-   Instruksi kontrol singkat.
-   HUD: progres `0/10`, indikator stamina, dan objektif saat ini.
-   Panel soal dengan pertanyaan dan tombol pilihan jawaban.
-   Feedback jawaban benar/salah.
-   Pause menu dengan lanjutkan dan kembali ke menu.
-   Layar tertangkap dan restart.
-   Layar menang setelah pintu keluar berhasil dibuka.
-   Konfirmasi sebelum kembali ke menu jika progres sedang berjalan.

Jangan menutupi seluruh pandangan pemain dengan HUD. Gunakan tipografi
yang jelas dan kontras tinggi.

------------------------------------------------------------------------

## 9. Performa, kompatibilitas, dan aksesibilitas

-   Targetkan performa stabil pada laptop/PC kelas menengah.
-   Gunakan geometri dan tekstur yang efisien, batasi shadow map, dan
    gunakan instancing bila sesuai.
-   Sediakan opsi kualitas grafis rendah/sedang/tinggi jika
    memungkinkan.
-   Tangani perubahan ukuran layar dengan benar.
-   Tampilkan pesan jika browser tidak mendukung WebGL.
-   Pastikan audio baru dimulai setelah interaksi pengguna pertama
    sesuai kebijakan autoplay browser.
-   Jangan memuat aset besar yang tidak digunakan.
-   Berikan opsi mengurangi camera shake, vignette, dan intensitas
    jumpscare.
-   Uji di Chrome dan Firefox versi modern.

------------------------------------------------------------------------

## 10. Kriteria penerimaan

Game dianggap selesai jika semua poin berikut berjalan:

-   [ ] Game dapat dibuka dari `index.html` melalui hosting statis
    GitHub Pages.
-   [ ] Menu, premis, dan tutorial kontrol tersedia.
-   [ ] Gameplay berjalan dalam first-person 3D.
-   [ ] Pemain dapat berjalan, berlari, jongkok, melihat, dan
    berinteraksi.
-   [ ] Rumah memiliki beberapa ruangan, pencahayaan horor, collision,
    dan landmark.
-   [ ] Terdapat tepat 10 soal per sesi, diacak tanpa duplikat.
-   [ ] Setiap soal direpresentasikan oleh kertas 3D di dalam rumah.
-   [ ] Jawaban benar menambah progres dan mengaktifkan indikator
    gembok.
-   [ ] Jawaban salah/waktu habis mengaktifkan perburuan.
-   [ ] AI pocong dapat patroli, menyelidiki, mengejar, dan mencari
    pemain.
-   [ ] Pemain dapat memutus line-of-sight dan menggunakan tempat
    bersembunyi.
-   [ ] Jumpscare terjadi ketika pemain tertangkap.
-   [ ] Setelah tertangkap, semua progres di-reset dan pemain kembali ke
    awal.
-   [ ] Pintu keluar hanya terbuka setelah 10 jawaban benar.
-   [ ] Audio ambience, langkah, ancaman, interaksi, dan jumpscare
    berfungsi.
-   [ ] Pause, pengaturan volume, dan layar menang tersedia.
-   [ ] Tidak ada error fatal di console dan tidak ada asset path yang
    rusak.

------------------------------------------------------------------------

## 11. GitHub Pages deployment

1.  Buat repository GitHub bernama `who-am-i` (atau nama lain).
2.  Upload seluruh isi folder proyek ke root repository.
3.  Pastikan `index.html` berada di root.
4.  Buka **Settings → Pages**.
5.  Pada **Build and deployment**, pilih **Deploy from a branch**.
6.  Pilih branch `main` dan folder `/ (root)`, lalu simpan.
7.  Tunggu proses deployment selesai dan buka URL GitHub Pages yang
    diberikan GitHub.

Karena GitHub Pages menyajikan file statis, semua asset harus memakai
path relatif yang benar. Hindari path absolut seperti `/assets/...` jika
proyek mungkin dipublikasikan di subpath repository. Gunakan misalnya
`./assets/...`.

Untuk pengujian lokal, jalankan server statis sederhana dari folder
proyek, misalnya:

``` bash
python3 -m http.server 8000
```

Lalu buka `http://localhost:8000`. Jangan hanya membuka `index.html`
melalui `file://`, karena ES Modules dan pemuatan asset dapat dibatasi
browser.

------------------------------------------------------------------------

## 12. Instruksi kerja untuk AI developer

Gunakan file `PROMPT.md` sebagai prompt utama. Implementasikan game
secara bertahap dan pastikan setiap tahap dapat dijalankan. Jangan hanya
membuat mockup UI atau demo statis: hasil akhir harus memiliki gameplay
yang benar-benar berfungsi. Jika aset 3D eksternal tidak tersedia, buat
model low-poly/procedural menggunakan Three.js sebagai placeholder yang
konsisten, lalu sediakan folder dan dokumentasi untuk menggantinya.

**Prioritas implementasi:** gameplay loop yang berfungsi → kontrol dan
collision → soal dan kertas 3D → AI musuh → jumpscare/reset →
visual/audio polish → optimasi dan deployment.
