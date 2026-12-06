// Read the same trusted, repository-owned data scripts used by the legacy bank.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const context = vm.createContext({});
for (const name of ['data','official','lessons-data','exams-data','upgrade-questions','full-bank-data','full-bank','term-practice-data','term-lessons','school-exams-data']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', name + '.js'), 'utf8'), context, {filename:name});
}
const inventory = vm.runInContext(`[
  ...questions.map(q => ({
    id:q.id, year:q.examYear, subject:q.examSubject,
    number:q.paperView?.number ?? (q.examYear ? Number(q.id.match(/(\\d+)$/)?.[1]) : null),
    prompt:q.prompt, choices:q.choices, answer:q.answer,
    plain:!q.official && !q.passage && !q.image && !q.paperView
  })),
  ...schoolExamPapers.flatMap(p => p.questions.map(q => ({
    id:'school:'+p.id+':'+q.number, digest:p.paperSha256, number:q.number, answer:'ABCD'.indexOf(q.answer)
  })))
]`,context);
process.stdout.write(JSON.stringify(inventory));
