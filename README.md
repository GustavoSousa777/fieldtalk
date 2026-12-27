# Fieldtalk

[Estudar no navegador](https://fieldtalk-english.netlify.app)

O Fieldtalk é um aplicativo de inglês para quem trabalha com software e dados. A primeira aula começa com uma apresentação pessoal. Na última, o aluno precisa justificar uma decisão técnica, responder a um cliente e fazer uma pergunta ao entrevistador.

A trilha tem 40 temas. Cada tema volta em seis atividades de cerca de 15 minutos, alternando escuta, construção de frases, diálogo, leitura, escrita e simulação. O aluno pode gravar uma resposta, comparar com o exemplo e tentar de novo.

## Como usar

1. Abra **Hoje** para retomar a primeira aula pendente ou escolha um tema em **Plano**.
2. Ouça a pergunta antes de abrir a tradução. Se precisar, reduza a velocidade.
3. Grave sua resposta e confira o exemplo. A avaliação é feita pelo próprio aluno.
4. Anote uma frase para revisar e conclua a sessão.

O histórico fica no `localStorage` do navegador. Para mudar de aparelho ou domínio, exporte o JSON em **Histórico** e importe no destino. A importação substitui os dados locais. O áudio fica em memória até sair da aula ou fazer outra gravação. Baixe o arquivo separadamente para guardá-lo.

## Desenvolvimento

A aplicação é estática. Para executá-la localmente, basta servir a pasta `public` com Python 3.

```sh
python3 -m http.server 4173 --bind 127.0.0.1 --directory public
```

Abra [localhost:4173](http://localhost:4173). A gravação requer permissão de microfone e um contexto seguro, como localhost ou HTTPS. As vozes disponíveis para leitura dependem do navegador e do sistema operacional.

| Arquivo | Responsabilidade |
| --- | --- |
| `public/lessons.js` | Temas, diálogos bilíngues, questões de leitura e metas mensais |
| `public/app.js` | Navegação, revisão, cronômetro, histórico e backup |
| `public/audio.js` | Síntese de voz, captura de áudio e download |
| `public/style.css` | Layout responsivo e estados dos controles |
| `tests/course.spec.js` | Testes de navegador com Playwright |

Os exemplos profissionais são situações de treino. O aplicativo não envia gravações para análise nem atribui notas de pronúncia.

## Testes

Use Node.js 24 e Python 3. As dependências do npm são usadas apenas no desenvolvimento.

```sh
npm ci
npx playwright install --with-deps chromium
npm run check
npm test
```

O Playwright inicia o servidor local. A suíte percorre as 240 sessões em uma janela de 375 × 812 pixels e verifica o cronômetro, os exercícios, a persistência, a restauração de backups e os fluxos de microfone simulado e bloqueado.

Para executar a mesma suíte em uma publicação, defina `BASE_URL`.

```sh
BASE_URL=https://fieldtalk-english.netlify.app npm test
```

O workflow em `.github/workflows/ci.yml` executa as verificações de formatação, sintaxe e navegador a cada push e pull request. Também pode ser iniciado manualmente.

## Publicação

O Netlify serve a pasta `public` conforme o `netlify.toml`. Não há etapa de compilação, banco de dados, credenciais ou variáveis de ambiente obrigatórias. A CI faz apenas validação. A publicação pode ser feita separadamente no Netlify.
