// ============================================================================
// BANK SOAL "WHO AM I?"
// ----------------------------------------------------------------------------
// Cara mengganti / menambah soal:
//   1. Tambahkan objek baru ke QUESTION_BANK dengan format:
//        { id: 'q-unik', q: 'Pertanyaan?', options: ['A', 'B', 'C', 'D'], answer: 0 }
//      `answer` adalah indeks jawaban benar di dalam array `options` (mulai 0).
//   2. Pastikan `id` unik dan jumlah opsi 3-4.
//   3. Tidak perlu mengubah kode lain. Setiap sesi baru akan memilih 10 soal
//      secara acak (tanpa duplikat) dan mengacak urutan opsi jawabannya.
// Semua soal bersifat pengetahuan umum dengan satu jawaban yang jelas benar.
// ============================================================================

export const QUESTION_BANK = [
  {
    id: 'q-planet-terbesar',
    q: 'Planet terbesar di tata surya kita adalah...',
    options: ['Jupiter', 'Saturnus', 'Neptunus', 'Bumi'],
    answer: 0,
  },
  {
    id: 'q-hewan-darat-tercepat',
    q: 'Hewan darat tercepat di dunia adalah...',
    options: ['Cheetah', 'Kuda', 'Antelop', 'Serigala'],
    answer: 0,
  },
  {
    id: 'q-simbol-au',
    q: 'Unsur kimia dengan simbol "Au" adalah...',
    options: ['Emas', 'Perak', 'Tembaga', 'Aluminium'],
    answer: 0,
  },
  {
    id: 'q-gunung-tertinggi',
    q: 'Gunung tertinggi di dunia adalah...',
    options: ['Everest', 'K2', 'Kilimanjaro', 'Mont Blanc'],
    answer: 0,
  },
  {
    id: 'q-samudra-terluas',
    q: 'Samudra terluas di Bumi adalah...',
    options: ['Samudra Pasifik', 'Samudra Atlantik', 'Samudra Hindia', 'Samudra Arktik'],
    answer: 0,
  },
  {
    id: 'q-organ-pompa',
    q: 'Organ tubuh manusia yang bertugas memompa darah adalah...',
    options: ['Jantung', 'Paru-paru', 'Hati', 'Ginjal'],
    answer: 0,
  },
  {
    id: 'q-campur-warna',
    q: 'Campuran warna biru dan kuning menghasilkan warna...',
    options: ['Hijau', 'Ungu', 'Oranye', 'Cokelat'],
    answer: 0,
  },
  {
    id: 'q-sisi-segi-enam',
    q: 'Berapa jumlah sisi pada bangun segi enam?',
    options: ['6', '5', '7', '8'],
    answer: 0,
  },
  {
    id: 'q-bahasa-ular',
    q: 'Bahasa pemrograman yang namanya diambil dari seekor ular adalah...',
    options: ['Python', 'Java', 'Ruby', 'Swift'],
    answer: 0,
  },
  {
    id: 'q-asal-sushi',
    q: 'Sushi merupakan makanan khas dari negara...',
    options: ['Jepang', 'Korea Selatan', 'Thailand', 'Vietnam'],
    answer: 0,
  },
  {
    id: 'q-batik-unesco',
    q: 'Kain tradisional Indonesia yang diakui UNESCO sebagai warisan budaya adalah...',
    options: ['Batik', 'Jeans', 'Sutra', 'Tenun wol'],
    answer: 0,
  },
  {
    id: 'q-ibu-kota-jepang',
    q: 'Ibu kota Jepang adalah...',
    options: ['Tokyo', 'Osaka', 'Kyoto', 'Nagoya'],
    answer: 0,
  },
  {
    id: 'q-planet-terdekat',
    q: 'Planet yang paling dekat dengan Matahari adalah...',
    options: ['Merkurius', 'Venus', 'Bumi', 'Mars'],
    answer: 0,
  },
  {
    id: 'q-satuan-gaya',
    q: 'Satuan gaya dalam Sistem Internasional (SI) adalah...',
    options: ['Newton', 'Joule', 'Watt', 'Pascal'],
    answer: 0,
  },
  {
    id: 'q-fotosintesis',
    q: 'Proses tumbuhan membuat makanan dengan bantuan cahaya matahari disebut...',
    options: ['Fotosintesis', 'Respirasi', 'Transpirasi', 'Fermentasi'],
    answer: 0,
  },
  {
    id: 'q-mamalia-terbang',
    q: 'Satu-satunya mamalia yang benar-benar dapat terbang adalah...',
    options: ['Kelelawar', 'Tupai terbang', 'Burung hantu', 'Pinguin'],
    answer: 0,
  },
  {
    id: 'q-laskar-pelangi',
    q: 'Novel "Laskar Pelangi" ditulis oleh...',
    options: ['Andrea Hirata', 'Pramoedya Ananta Toer', 'Tere Liye', 'Dee Lestari'],
    answer: 0,
  },
  {
    id: 'q-sepak-bola',
    q: 'Berapa jumlah pemain dari satu tim sepak bola yang berada di lapangan?',
    options: ['11', '10', '12', '9'],
    answer: 0,
  },
  {
    id: 'q-mamalia-terbesar',
    q: 'Mamalia terbesar yang hidup di Bumi adalah...',
    options: ['Paus biru', 'Gajah afrika', 'Jerapah', 'Badak'],
    answer: 0,
  },
  {
    id: 'q-gas-napas',
    q: 'Gas yang kita hirup dan dibutuhkan tubuh untuk bernapas adalah...',
    options: ['Oksigen', 'Karbon dioksida', 'Nitrogen', 'Helium'],
    answer: 0,
  },
  {
    id: 'q-derajat-lingkaran',
    q: 'Berapa derajat ukuran satu lingkaran penuh?',
    options: ['360', '180', '270', '90'],
    answer: 0,
  },
  {
    id: 'q-olimpiade-2024',
    q: 'Negara yang menjadi tuan rumah Olimpiade Musim Panas 2024 adalah...',
    options: ['Prancis', 'Jepang', 'Brasil', 'Inggris'],
    answer: 0,
  },
  {
    id: 'q-mata-uang-jepang',
    q: 'Mata uang resmi Jepang adalah...',
    options: ['Yen', 'Won', 'Yuan', 'Baht'],
    answer: 0,
  },
  {
    id: 'q-krakatau',
    q: 'Gunung berapi di Selat Sunda yang meletus dahsyat pada tahun 1883 adalah...',
    options: ['Krakatau', 'Merapi', 'Sinabung', 'Semeru'],
    answer: 0,
  },
  {
    id: 'q-planet-merah',
    q: 'Planet yang dikenal sebagai "Planet Merah" adalah...',
    options: ['Mars', 'Venus', 'Jupiter', 'Merkurius'],
    answer: 0,
  },
  {
    id: 'q-tulang-dewasa',
    q: 'Berapa jumlah tulang pada tubuh manusia dewasa?',
    options: ['206', '186', '226', '246'],
    answer: 0,
  },
  {
    id: 'q-ibu-kota-australia',
    q: 'Ibu kota Australia adalah...',
    options: ['Canberra', 'Sydney', 'Melbourne', 'Perth'],
    answer: 0,
  },
  {
    id: 'q-mona-lisa',
    q: 'Lukisan "Mona Lisa" dibuat oleh...',
    options: ['Leonardo da Vinci', 'Vincent van Gogh', 'Michelangelo', 'Pablo Picasso'],
    answer: 0,
  },
  {
    id: 'q-bahan-tempe',
    q: 'Bahan utama pembuatan tempe adalah...',
    options: ['Kedelai', 'Jagung', 'Kacang tanah', 'Beras'],
    answer: 0,
  },
  {
    id: 'q-hewan-belalai',
    q: 'Hewan yang memiliki belalai panjang adalah...',
    options: ['Gajah', 'Badak', 'Jerapah', 'Kuda nil'],
    answer: 0,
  },
  {
    id: 'q-alat-suhu',
    q: 'Alat yang digunakan untuk mengukur suhu adalah...',
    options: ['Termometer', 'Barometer', 'Higrometer', 'Anemometer'],
    answer: 0,
  },
  {
    id: 'q-danau-terbesar-indonesia',
    q: 'Danau terbesar di Indonesia adalah...',
    options: ['Danau Toba', 'Danau Sentani', 'Danau Singkarak', 'Danau Tempe'],
    answer: 0,
  },
  {
    id: 'q-ibu-kota-prancis',
    q: 'Ibu kota Prancis adalah...',
    options: ['Paris', 'Lyon', 'Marseille', 'Nice'],
    answer: 0,
  },
  {
    id: 'q-bulan-kemerdekaan',
    q: 'Bulan kemerdekaan Indonesia diperingati setiap tanggal 17...',
    options: ['Agustus', 'Juli', 'Juni', 'September'],
    answer: 0,
  },
];

/** Fisher-Yates shuffle (tidak mengubah array asli). */
export function shuffleArray(array, rng = Math.random) {
  const copy = array.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Memilih `count` soal unik secara acak lalu mengacak opsi tiap soal.
 * Hasil: { id, question, options, correctIndex }
 */
export function pickSessionQuestions(count = 10, rng = Math.random) {
  const pool = shuffleArray(QUESTION_BANK, rng).slice(0, Math.min(count, QUESTION_BANK.length));
  return pool.map((item) => {
    const tagged = item.options.map((text, index) => ({
      text,
      correct: index === item.answer,
    }));
    const shuffled = shuffleArray(tagged, rng);
    return {
      id: item.id,
      question: item.q,
      options: shuffled.map((option) => option.text),
      correctIndex: shuffled.findIndex((option) => option.correct),
    };
  });
}

/** Validasi bank soal (dipakai juga oleh unit test). */
export function validateQuestionBank() {
  const errors = [];
  const ids = new Set();
  for (const item of QUESTION_BANK) {
    if (!item.id || ids.has(item.id)) errors.push(`id duplikat/kosong: ${item.id}`);
    ids.add(item.id);
    if (!item.q || !item.q.trim()) errors.push(`pertanyaan kosong: ${item.id}`);
    if (!Array.isArray(item.options) || item.options.length < 3 || item.options.length > 4) {
      errors.push(`jumlah opsi tidak valid: ${item.id}`);
    }
    if (new Set(item.options).size !== item.options.length) {
      errors.push(`opsi duplikat: ${item.id}`);
    }
    if (!Number.isInteger(item.answer) || item.answer < 0 || item.answer >= item.options.length) {
      errors.push(`indeks jawaban tidak valid: ${item.id}`);
    }
  }
  if (QUESTION_BANK.length < 10) errors.push('bank soal kurang dari 10');
  return errors;
}
