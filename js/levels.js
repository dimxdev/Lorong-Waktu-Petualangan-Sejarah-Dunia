// Level data for "Lorong Waktu".
// Plain scripts (no ES modules) so index.html also works when opened from file://.
//
// Jump budget used when laying out platforms: about 145 px high and 190 px far,
// so gaps stay <= 150 px and ledge-to-ledge climbs stay <= 100 px.

const WORLD_H = 540;
const GROUND_Y = 450;

const ground = (x, w) => ({ x, y: GROUND_Y, w, h: WORLD_H - GROUND_Y, solid: true });
const ledge = (x, y, w) => ({ x, y, w, h: 22, solid: false });
const artifact = (x, y, fact) => ({ x, y, fact });
const enemy = (type, from, to) => ({ type, range: [from, to] });

const LEVELS = [
  {
    id: 'egypt',
    title: 'Mesir Kuno',
    era: '± 3100 – 30 SM',
    bg: 'bg_egypt',
    item: 'item_ankh',
    width: 3600,
    theme: { top: '#f0d38a', topLight: '#fff0b8', body: '#cf9f58', line: '#a97b3a', void: '#2a1a12' },
    platforms: [
      ground(0, 820), ground(950, 750), ground(1850, 750), ground(2740, 860),
      ledge(400, 350, 160),
      ledge(1130, 345, 150), ledge(1340, 265, 150),
      ledge(2040, 340, 150), ledge(2250, 260, 150),
      ledge(3000, 330, 170),
    ],
    artifacts: [
      artifact(480, 305, {
        year: '± 3100 SM', sort: -3100, title: 'Mesir Hulu dan Hilir bersatu',
        text: 'Sekitar 3100 SM, Mesir Hulu di selatan dan Mesir Hilir di utara disatukan menjadi satu kerajaan. Tradisi mengaitkannya dengan Raja Narmer, yang juga dikenal sebagai Menes.',
      }),
      artifact(1415, 220, {
        year: '± 2560 SM', sort: -2560, title: 'Piramida Agung Giza',
        text: 'Piramida Agung dibangun untuk Firaun Khufu. Tingginya semula sekitar 146 meter, dan selama sekitar 3.800 tahun ia menjadi bangunan buatan manusia tertinggi di dunia.',
      }),
      artifact(2325, 215, {
        year: '± 450 SM', sort: -450, title: 'Hadiah dari Sungai Nil',
        text: 'Sejarawan Yunani Herodotus menyebut Mesir sebagai "hadiah Sungai Nil". Banjir tahunan membawa lumpur subur yang menopang pertanian dan peradaban Mesir.',
      }),
      artifact(3085, 285, {
        year: '30 SM', sort: -30, title: 'Kleopatra VII, firaun terakhir',
        text: 'Kleopatra VII adalah penguasa terakhir dinasti Ptolemeus. Ia hidup lebih dekat dengan pendaratan manusia di Bulan (1969) daripada dengan pembangunan Piramida Agung.',
      }),
    ],
    enemies: [enemy('scarab', 1000, 1500), enemy('scarab', 1900, 2450), enemy('scarab', 2800, 3250)],
    checkpoints: [1620, 2540],
    gate: 3430,
    quiz: {
      question: 'Piramida Agung di Giza dibangun untuk firaun yang bernama...',
      options: ['Khufu', 'Tutankhamun', 'Kleopatra VII'],
      answer: 0,
      hint: 'Petunjuk: piramida itu dibangun sekitar 2560 SM, jauh sebelum masa Kleopatra.',
    },
  },

  {
    id: 'rome',
    title: 'Romawi Kuno',
    era: '753 SM – 476 M',
    bg: 'bg_rome',
    item: 'item_laurel',
    width: 3800,
    theme: { top: '#f4f0e4', topLight: '#ffffff', body: '#d3cdbd', line: '#a29b88', void: '#161a2c' },
    platforms: [
      ground(0, 700), ground(850, 650), ground(1650, 600), ground(2400, 700), ground(3250, 550),
      ledge(330, 350, 150),
      ledge(920, 340, 150), ledge(1140, 260, 150),
      ledge(1700, 350, 160), ledge(1900, 270, 150),
      ledge(2520, 340, 150), ledge(2750, 250, 150),
    ],
    artifacts: [
      artifact(405, 305, {
        year: '753 SM', sort: -753, title: 'Berdirinya kota Roma',
        text: 'Menurut tradisi, Roma didirikan oleh Romulus pada 753 SM. Dari kota kecil di tepi Sungai Tiber, Roma tumbuh menjadi pusat salah satu kekaisaran terbesar di dunia kuno.',
      }),
      artifact(1215, 215, {
        year: '± 390 SM', sort: -390, title: 'Angsa penyelamat Capitolium',
        text: 'Menurut sejarawan Livius, saat bangsa Galia menyelinap naik ke Bukit Capitolium, angsa-angsa suci berkoak dan membangunkan para penjaga, sehingga Roma selamat.',
      }),
      artifact(1975, 225, {
        year: '312 SM', sort: -312, title: 'Via Appia dan akuaduk pertama',
        text: 'Pada 312 SM, Appius Claudius Caecus memulai jalan Via Appia dan akuaduk pertama Roma, Aqua Appia. Jalan dan saluran air membuat Roma terhubung dan kota-kotanya tetap bersih.',
      }),
      artifact(2825, 205, {
        year: '80 M', sort: 80, title: 'Colosseum diresmikan',
        text: 'Kaisar Titus meresmikan Colosseum pada tahun 80 M. Arena ini dapat menampung sekitar 50.000 penonton untuk pertarungan gladiator dan berbagai pertunjukan.',
      }),
    ],
    enemies: [enemy('goose', 900, 1400), enemy('goose', 1700, 2150), enemy('goose', 2450, 3000), enemy('goose', 3300, 3500)],
    checkpoints: [1440, 3050],
    gate: 3630,
    quiz: {
      question: 'Kira-kira berapa penonton yang dapat ditampung Colosseum?',
      options: ['5.000 orang', '500.000 orang', 'sekitar 50.000 orang'],
      answer: 2,
      hint: 'Petunjuk: arena ini cukup besar untuk puluhan ribu penonton, tetapi bukan ratusan ribu.',
    },
  },

  {
    id: 'medieval',
    title: 'Eropa Abad Pertengahan',
    era: '1066 – 1450 M',
    bg: 'bg_medieval',
    item: 'item_scroll',
    width: 4000,
    theme: { top: '#6cbd45', topLight: '#a6e07a', body: '#8a6a47', line: '#5f4630', void: '#14111e' },
    platforms: [
      ground(0, 600), ground(1000, 700), ground(1850, 600), ground(2600, 600), ground(3350, 650),
      ledge(650, 380, 110), ledge(810, 340, 110),
      ledge(1130, 330, 150),
      ledge(1890, 350, 150), ledge(2100, 270, 150),
      ledge(2640, 340, 150), ledge(2840, 260, 150),
      ledge(3500, 330, 180),
    ],
    artifacts: [
      artifact(1205, 285, {
        year: '1066 M', sort: 1066, title: 'Pertempuran Hastings',
        text: 'Pada 14 Oktober 1066, Adipati William dari Normandia mengalahkan Raja Harold di Hastings dan menjadi Raja Inggris. Bangsa Norman lalu membangun banyak kastil untuk mengendalikan wilayah taklukan.',
      }),
      artifact(2175, 225, {
        year: '1215 M', sort: 1215, title: 'Magna Carta',
        text: 'Pada 15 Juni 1215, Raja John dari Inggris menyegel Magna Carta di Runnymede. Piagam ini menegaskan bahwa raja pun terikat oleh hukum.',
      }),
      artifact(2915, 215, {
        year: '1347 M', sort: 1347, title: 'Wabah Maut Hitam',
        text: 'Wabah Maut Hitam tiba di Eropa pada 1347 dan berlangsung hingga 1351. Bakteri penyebabnya dibawa kutu pada tikus, dan wabah ini menewaskan sekitar sepertiga atau lebih penduduk Eropa.',
      }),
      artifact(3590, 285, {
        year: '± 1450 M', sort: 1450, title: 'Mesin cetak Gutenberg',
        text: 'Sekitar 1450, Johannes Gutenberg di Mainz mengembangkan mesin cetak dengan huruf logam yang dapat dipindah-pindah. Alkitab Gutenberg (± 1455) mempercepat penyebaran pengetahuan di Eropa.',
      }),
    ],
    enemies: [enemy('rat', 1050, 1550), enemy('rat', 1900, 2350), enemy('rat', 2650, 3100), enemy('rat', 3400, 3700)],
    checkpoints: [1650, 3150],
    gate: 3870,
    quiz: {
      question: 'Pada tahun berapa Raja John menyegel Magna Carta?',
      options: ['1066', '1215', '1347'],
      answer: 1,
      hint: 'Petunjuk: ini terjadi sekitar 150 tahun setelah Pertempuran Hastings dan sebelum Wabah Maut Hitam.',
    },
  },
];
