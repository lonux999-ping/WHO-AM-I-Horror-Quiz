// Unit test bank soal (tanpa browser): node tests/questions.test.mjs
import { QUESTION_BANK, pickSessionQuestions, validateQuestionBank } from '../js/questions.js';

const errors = validateQuestionBank();
if (errors.length) {
  console.error('Bank soal tidak valid:', errors);
  process.exit(1);
}

for (let round = 0; round < 500; round++) {
  const session = pickSessionQuestions(10);
  if (session.length !== 10) throw new Error(`Sesi berisi ${session.length} soal, harus 10`);
  if (new Set(session.map((q) => q.id)).size !== 10) throw new Error('Ada soal duplikat dalam satu sesi');
  for (const question of session) {
    const bankItem = QUESTION_BANK.find((item) => item.id === question.id);
    if (!bankItem) throw new Error(`Soal ${question.id} tidak ada di bank`);
    if (question.correctIndex < 0 || question.correctIndex >= question.options.length) {
      throw new Error(`Indeks jawaban tidak valid: ${question.id}`);
    }
    if (question.options[question.correctIndex] !== bankItem.options[bankItem.answer]) {
      throw new Error(`Jawaban benar bergeser setelah opsi diacak: ${question.id}`);
    }
    if (new Set(question.options).size !== question.options.length) {
      throw new Error(`Opsi duplikat: ${question.id}`);
    }
  }
}

console.log(`OK: bank ${QUESTION_BANK.length} soal, 500 sesi acak valid (10 unik per sesi).`);
