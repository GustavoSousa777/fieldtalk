function listen(t, speed = 1) {
  if (!window.speechSynthesis)
    return alert("Áudio indisponível. Abra a transcrição e leia em voz alta.");
  speechSynthesis.cancel();
  let u = new SpeechSynthesisUtterance(t);
  u.lang = "en-US";
  u.rate = speed;
  u.onerror = (e) => {
    if (e.error !== "interrupted" && e.error !== "canceled")
      alert("Confira a voz em inglês do aparelho ou use a transcrição.");
  };
  speechSynthesis.speak(u);
}
function audioBox(t) {
  let i = playing.push(t) - 1;
  return (
    '<div class="bar"><button onclick="listen(playing[' +
    i +
    '])">▶ Ouvir</button><button onclick="listen(playing[' +
    i +
    '],.78)">0,78× Lento</button></div>'
  );
}
async function record() {
  if (rec?.state === "recording") {
    rec.stop();
    return;
  }
  let stream,
    version = epoch;
  $("mic").disabled = true;
  try {
    window.speechSynthesis?.cancel();
    if (!window.MediaRecorder) throw Error();
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (version !== epoch) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    let chunks = [],
      r = (rec = new MediaRecorder(stream));
    r.ondataavailable = (e) => chunks.push(e.data);
    r.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      if (version !== epoch) return;
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(new Blob(chunks, { type: r.mimeType }));
      $("take").innerHTML =
        '<audio controls src="' +
        url +
        '"></audio><a download="Dia-' +
        day +
        (r.mimeType.includes("mp4") ? ".mp4" : ".webm") +
        '" href="' +
        url +
        '">Salvar gravação</a>';
      $("mic").innerText = "● Gravar novamente";
    };
    r.onerror = () => {
      stream.getTracks().forEach((track) => track.stop());
      if (version === epoch)
        $("msg").textContent = "Erro de gravação. Confira o microfone.";
    };
    r.start();
    $("mic").innerText = "■ Parar gravação";
    setTimeout(() => {
      if (r.state === "recording") r.stop();
    }, 120000);
  } catch {
    stream?.getTracks().forEach((t) => t.stop());
    if (version === epoch && $("msg"))
      $("msg").innerText =
        "Microfone indisponível. Use o Gravador do celular ou responda em voz alta.";
  } finally {
    if (version === epoch && $("mic")) $("mic").disabled = false;
  }
}
