const $ = (id) => document.getElementById(id),
  app = $("app"),
  key = "fieldtalk8",
  modes = [
    "Ouvir e reconhecer",
    "Montar uma frase",
    "Conversar em dupla",
    "Ler uma instrução",
    "Escrever para a equipe",
    "Simulado e revisão",
  ];
let data = {},
  day = 1,
  rec,
  url,
  clock,
  started,
  playing = [],
  epoch = 0;
function validHistory(history) {
  return (
    history !== null &&
    typeof history === "object" &&
    !Array.isArray(history) &&
    Object.entries(history).every(
      ([day, entry]) =>
        String(Number(day)) === day &&
        Number.isInteger(+day) &&
        +day >= 1 &&
        +day <= 240 &&
        entry &&
        typeof entry.note === "string" &&
        (entry.done === undefined || typeof entry.done === "boolean") &&
        (entry.writing === undefined || typeof entry.writing === "string") &&
        Array.isArray(entry.marks) &&
        entry.marks.length === 4 &&
        entry.marks.every((mark) => typeof mark === "boolean"),
    )
  );
}
try {
  const stored = JSON.parse(localStorage.getItem(key) || "{}");
  if (validHistory(stored)) data = stored;
  else throw Error();
} catch {
  alert("Não foi possível ler o histórico. Importe um backup válido.");
}
const next = () =>
  Array.from({ length: 240 }, (_, i) => i + 1).find((i) => !data[i]?.done) ||
  240;
const count = () => Object.values(data).filter((r) => r.done).length;
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    alert("Armazenamento indisponível. Exporte seu histórico nesta sessão.");
  }
}
function clearView() {
  epoch++;
  window.speechSynthesis?.cancel();
  clearInterval(clock);
  if (rec?.state === "recording") rec.stop();
  if (url) URL.revokeObjectURL(url);
  url = null;
  scrollTo(0, 0);
}
function timer() {
  if (clock) {
    clearInterval(clock);
    clock = null;
    return ($("timer").innerText = "Iniciar 15 min");
  }
  started = Date.now();
  $("timer").innerText = "15:00 · Parar";
  clock = setInterval(() => {
    let n = Math.max(0, 900 - Math.floor((Date.now() - started) / 1000));
    $("timer").innerText = n
      ? Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0") + " · Parar"
      : "15 min ✓";
    if (!n) {
      clearInterval(clock);
      clock = null;
    }
  }, 500);
}
function line(en, pt, visible = false) {
  return (
    audioBox(en) +
    "<details " +
    (visible ? "open" : "") +
    '><summary>Texto e significado</summary><blockquote lang="en">' +
    en +
    "</blockquote>" +
    pt +
    "</details>"
  );
}
function quiz(prompt, good, bad, clue) {
  let opts = Math.random() < 0.5 ? [good, bad] : [bad, good];
  return (
    "<h3>" +
    prompt +
    "</h3>" +
    opts
      .map(
        (x) =>
          '<button class="wide" data-correct="' +
          (x === good) +
          '">' +
          x +
          "</button>",
      )
      .join("") +
    '<p id="feedback" aria-live="polite" data-clue="' +
    clue +
    '"></p>'
  );
}
function answer(btn, ok) {
  $("feedback").textContent =
    (ok ? "Isso! Explique em voz alta. " : "Tente outra vez. ") +
    $("feedback").dataset.clue;
  btn.style.background = ok ? "#c4fa83" : "#ffe4cf";
}
function lesson(dayNumber) {
  clearView();
  clock = null;
  day = dayNumber;
  playing = [];
  let topicIndex = Math.floor((dayNumber - 1) / 6),
    monthIndex = Math.floor(topicIndex / 5),
    activity = (dayNumber - 1) % 6,
    progress = data[dayNumber] || {},
    {
      topic,
      question,
      translation,
      example,
      meaning,
      hint,
      followUp,
      reply,
      passage,
      prompt,
      correct,
      distractor,
      followUpPt,
      replyPt,
    } = topics[topicIndex];
  let reviewDays = [1, 3, 7, 14, 30]
    .map((v) => dayNumber - v)
    .filter((x) => x > 0);
  let reviewTopics = [
    ...new Set(reviewDays.map((x) => Math.floor((x - 1) / 6))),
  ]
    .filter((x) => x !== topicIndex)
    .slice(-2);
  let tasks = [
    "Ouça a pergunta duas vezes. Na primeira, procure uma palavra conhecida. Na segunda, escolha o sentido.",
    "Ouça o exemplo. Repita em partes. Depois mude um detalhe para que a frase combine com você.",
    "Assuma o papel de quem responde. Ouça a segunda fala. Responda antes de ver a sugestão.",
    "Leia o trecho criado para treino. Encontre a palavra que decide a resposta e leia a linha toda em voz alta.",
    "Escreva uma mensagem curta usando a resposta de hoje. Acrescente uma pergunta para o colega e leia sua mensagem em voz alta.",
    "Feche as pistas. Escute e responda às duas falas em sequência. Troque um detalhe e refaça com suas palavras.",
  ];
  let body = [
    () =>
      audioBox(question) +
      quiz(
        "O que você ouviu?",
        translation,
        topics[(topicIndex + 1) % topics.length].translation,
        question,
      ) +
      '<details><summary>Texto e significado</summary><blockquote lang="en">' +
      question +
      "</blockquote>" +
      translation +
      "</details>",
    () =>
      line(example, meaning, true) +
      '<p class="hint">' +
      hint +
      "</p>" +
      quiz(
        "Qual frase corresponde a “" + meaning + "”?",
        example,
        topics[(topicIndex + 1) % topics.length].example,
        meaning,
      ),
    () =>
      line(question, translation, monthIndex < 2) + line(followUp, followUpPt),
    () =>
      "<blockquote>" +
      passage +
      "</blockquote>" +
      audioBox(passage) +
      quiz(prompt, correct, distractor, passage),
    () =>
      line(question, translation, monthIndex < 2) +
      '<textarea rows="3" id="writing" aria-label="Mensagem para a equipe" placeholder="Hi team, …"></textarea><p>Use a pista se precisar. Leia de novo e confira se o colega entenderia a ação ou o pedido.</p>',
    () =>
      line(question, translation) +
      line(followUp, followUpPt) +
      "<p>Mais uma rodada para consolidar.</p>" +
      (topicIndex
        ? line(
            topics[topicIndex - 1].question,
            topics[topicIndex - 1].translation,
          )
        : line("Hello! What is your name?", translation)),
  ][activity]();
  app.innerHTML = `<div class="panel"><div class="row"><small>Dia ${dayNumber} / 240 · Mês ${monthIndex + 1}</small><button class="lime" id="timer" data-action="timer">Iniciar 15 min</button></div><h1>${topic}</h1>${modes[activity]} · ${count()} concluídas<progress value="${count()}" max="240"></progress></div>
<section><small>01 · Relembre · 2 min</small><p>${reviewTopics.length ? "Responda sem ler. Depois abra o texto para conferir." : dayNumber === 1 ? "Diga “Hi” (oi). Se conseguir, acrescente seu nome. Não precisa formar uma frase longa." : "Diga seu nome e cumprimente um colega sem ler."}</p>${reviewTopics.map((i) => line(topics[i].question, topics[i].translation + " • " + topics[i].example)).join("")}</section>
<section><small>02 · ${modes[activity]} · 4 min</small><p>${tasks[activity]}</p>${body}<details><summary>Pista de inglês</summary><p>${hint}</p><p>${example} → ${meaning}</p></details></section>
<section><small>03 · Sua vez · 5 min</small><h2>${dayNumber % 30 ? "Fale e escute" : "Desafio do mês"}</h2><p>${dayNumber % 30 ? (activity === 3 ? "Diga a resposta e cite o trecho que justifica sua escolha." : monthIndex < 2 ? "Fale uma frase curta. Escute o modelo e tente de novo, sem ler." : "Grave uma resposta sua, escute e refaça com um detalhe diferente.") : goals[monthIndex] + " Salve o áudio e compare depois."}</p>
<button class="dark" id="mic" data-action="record">● Gravar resposta</button><div id="take"></div><div id="msg"></div><p class="muted">Até 2 min. Salve antes de regravar ou sair da aula. O site não envia sua gravação.</p>
<details><summary>Conferir com o modelo</summary>${activity === 3 ? "<p>" + correct + " • " + passage + "</p>" + audioBox(passage) : "<blockquote>" + example + "</blockquote>" + meaning + audioBox(example) + "<hr>" + followUp + " → " + followUpPt + audioBox(followUp) + "<blockquote>" + reply + "</blockquote>" + replyPt + audioBox(reply)}<p>Exemplo fictício. Adapte os fatos à sua experiência.</p></details></section>
<section><small>04 · Corrija · 3 min</small><h2>Como foi?</h2>${["Entendi a ideia principal", "Respondi sem copiar", "Usei a expressão no contexto certo", "Repeti mudando um detalhe"].map((v, i) => '<label><input type="checkbox" id="m' + i + '"> ' + v + "</label>").join("")}<p id="advice"></p><textarea id="note" rows="2" placeholder="Anote uma frase para amanhã…" aria-label="Notas"></textarea></section>
<section><small>05 · Fechamento · 1 min</small><p>Sem olhar, repita o que quer lembrar amanhã.</p><details><summary>Tenho mais 5 minutos</summary><p>Abra o <a href="${links[monthIndex]}" target="_blank" rel="noopener">material do mês ↗</a>. ${monthIndex === 3 || monthIndex === 5 ? "Encontre uma instrução e explique a ação em inglês." : "Escolha um áudio ou vídeo. Escute 20 segundos, confira a transcrição e imite uma frase."}</p></details><button class="dark" data-action="finish">${progress.done ? "Atualizar e avançar" : "Concluir aula ✓"}</button></section><div class="row">${dayNumber > 1 ? '<button data-action="previous">← Anterior</button>' : ""}<button data-action="plan">Ver plano</button>${dayNumber < 240 ? '<button data-action="next">Próxima →</button>' : ""}</div>`;
  $("note").value = progress.note || "";
  if ($("writing")) $("writing").value = progress.writing || "";
  for (let i = 0; i < 4; i++) $("m" + i).checked = !!progress.marks?.[i];
  function edit(persist) {
    let marks = [0, 1, 2, 3].map((i) => $("m" + i).checked);
    data[dayNumber] = {
      ...progress,
      marks,
      note: $("note").value,
      writing: $("writing")?.value || "",
    };
    if (persist) save();
    $("advice").textContent =
      [
        "Ouça devagar e consulte o significado.",
        "Cubra o exemplo e use só duas palavras de apoio.",
        "Confira a pista e corrija uma expressão.",
        "Mude um detalhe, como horário ou ferramenta.",
      ][marks.indexOf(false)] || "Ótimo. Agora tente responder sem pausa.";
  }
  app.oninput = () => edit(true);
  edit(false);
  if (data[dayNumber - 1]?.note) {
    let p = document.createElement("p");
    p.textContent = "Última nota • " + data[dayNumber - 1].note;
    app.querySelector("section").append(p);
  }
}
function finish() {
  data[day].done = true;
  save();
  if (count() === 240) return stats();
  let n = day;
  clearView();
  app.innerHTML =
    '<div class="panel"><small>Dia ' +
    n +
    " concluído</small><h1>Treino salvo ✓</h1><p>" +
    count() +
    ' de 240 aulas. Volte amanhã para praticar.</p><button class="lime" data-action="resume">Continuar</button></div>';
  app.oninput = null;
}
function plan() {
  clearView();
  app.oninput = null;
  app.innerHTML =
    "<h1>Plano de 240 dias</h1><p>Um bloco a cada seis dias. Se perder um dia, retome de onde parou.</p>" +
    months
      .map(
        (m, j) =>
          "<section><small>Mês 0" +
          (j + 1) +
          "</small><h2>" +
          m +
          "</h2><p>" +
          goals[j] +
          "</p>" +
          topics
            .slice(j * 5, j * 5 + 5)
            .map((c, i) => {
              let a = j * 30 + i * 6 + 1;
              return (
                "<details " +
                (next() >= a && next() < a + 6 ? "open" : "") +
                "><summary>" +
                a +
                "–" +
                (a + 5) +
                " · " +
                c.topic +
                "</summary>" +
                modes
                  .map(
                    (v, x) =>
                      '<button class="wide" data-day="' +
                      (a + x) +
                      '">' +
                      (data[a + x]?.done ? "✓ " : "") +
                      (a + x) +
                      " · " +
                      v +
                      "</button>",
                  )
                  .join("") +
                "</details>"
              );
            })
            .join("") +
          "</section>",
      )
      .join("");
}
function stats() {
  clearView();
  app.oninput = null;
  app.innerHTML =
    "<h1>Histórico</h1><section><h2>" +
    count() +
    ' de 240 aulas</h2><p>Autoavaliação de 0 a 4. Refaça as aulas com menos de 3 pontos. Nos dias 30, 60, 90, 120, 150, 180, 210 e 240, repita a apresentação do dia 1 e compare suas gravações.</p><p>Os dados ficam neste navegador. Limpar os dados do site pode apagá-los. Exporte semanalmente. O backup não inclui áudio.</p><button data-action="backup">Exportar JSON</button> <label class="btn">Importar<input hidden type="file" accept=".json" data-backup></label></section><section id="logs"></section>';
  for (let n = 240; n; n--)
    if (data[n]?.done) {
      let e = document.createElement("button");
      e.className = "wide";
      e.textContent =
        "Dia " +
        n +
        " • " +
        data[n].marks.filter(Boolean).length +
        "/4 · " +
        (data[n].note || topics[Math.floor((n - 1) / 6)].topic);
      e.onclick = () => lesson(n);
      $("logs").append(e);
    }
}
function backup() {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(data)], { type: "application/json" }),
  );
  a.download = "fieldtalk-8.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
async function restore(input) {
  try {
    let obj = JSON.parse(await input.files[0].text());
    if (!validHistory(obj) || !Object.keys(obj).length) throw Error();
    if (confirm("Substituir o histórico local pelo backup?")) {
      data = obj;
      save();
      stats();
    }
  } catch {
    alert("Backup inválido.");
  }
}
if (count() === 240) stats();
else lesson(next());

const actions = {
  resume: () => lesson(next()),
  previous: () => lesson(day - 1),
  next: () => lesson(day + 1),
  plan,
  stats,
  backup,
  timer,
  record,
  finish,
};
document.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const controls = button.dataset;
  if (controls.action) actions[controls.action]();
  else if (controls.day) lesson(Number(controls.day));
  else if (controls.correct !== undefined)
    answer(button, controls.correct === "true");
  else if (controls.audio !== undefined)
    listen(playing[controls.audio], Number(controls.rate || 1));
});
document.addEventListener("change", (event) => {
  if (event.target.matches("input[data-backup]")) restore(event.target);
});
