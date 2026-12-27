import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Olá, eu sou…",
  );
});

test("todos os temas abrem em tela de celular", async ({ page }) => {
  const result = await page.evaluate(() => {
    plan();
    const days = [...document.querySelectorAll("details button")].map(
      (button) => parseInt(button.textContent, 10),
    );
    const issues = [];
    for (const day of days) {
      lesson(day);
      const main = document.querySelector("main");
      if (
        !main.querySelector("h1") ||
        main.textContent.includes("undefined") ||
        main.querySelectorAll("input[type=checkbox]").length !== 4 ||
        document.documentElement.scrollWidth > innerWidth
      )
        issues.push(day);
    }
    return { days, issues };
  });
  expect(result.days).toEqual(Array.from({ length: 240 }, (_, i) => i + 1));
  expect(result.issues).toEqual([]);
});

test("alternativas dão retorno e o cronômetro pode ser interrompido", async ({
  page,
}) => {
  await page.locator("#timer").click();
  await expect(page.locator("#timer")).toContainText("Parar");
  await page.locator("#timer").click();
  await expect(page.locator("#timer")).toHaveText("Iniciar 15 min");
  await page.getByText("De onde você é?", { exact: true }).click();
  await expect(page.locator("#feedback")).toContainText("Tente outra vez");
  await page.getByRole("button", { name: "Como você se chama?" }).click();
  await expect(page.locator("#feedback")).toContainText("Isso!");
});

test("salva a avaliação e retoma a próxima sessão", async ({ page }) => {
  await page.locator("#m0").check();
  await page.locator("#note").fill("Practice my introduction");
  await page.getByText("Concluir aula", { exact: false }).click();
  await page.reload();
  await expect(page.locator("main small").first()).toContainText("Dia 2 / 240");
  await expect(
    page.getByText("Última nota • Practice my introduction"),
  ).toBeVisible();
  await page.getByText("Histórico").click();
  await expect(page.getByText(/Dia 1 • 1\/4/)).toBeVisible();
});

test("mantém o rascunho mesmo sem concluir", async ({ page }) => {
  await page.getByText("Plano", { exact: true }).click();
  await page.getByText("5 · Escrever para a equipe", { exact: true }).click();
  await page.locator("#writing").fill("I need help.");
  await page.getByText("Próxima →").click();
  await page.getByText("← Anterior").click();
  await expect(page.locator("#writing")).toHaveValue("I need help.");
});

test("exporta e recupera o progresso sem incluir áudio", async ({ page }) => {
  await page.getByText("Concluir aula", { exact: false }).click();
  await page.getByText("Histórico").click();
  const file = page.waitForEvent("download");
  await page.getByText("Exportar JSON").click();
  const path = await (await file).path();
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByText("Histórico").click();
  page.once("dialog", (dialog) => dialog.accept());
  await page.locator("input[type=file]").setInputFiles(path);
  await expect(page.getByText("1 de 240 aulas")).toBeVisible();
});

test("rejeita backup malformado sem substituir os dados", async ({ page }) => {
  await page.getByText("Concluir aula", { exact: false }).click();
  await page.getByText("Histórico").click();
  let message;
  page.once("dialog", async (dialog) => {
    message = dialog.message();
    await dialog.dismiss();
  });
  await page.locator("input[type=file]").setInputFiles({
    name: "invalid.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"1":{"done":"yes","marks":[]}}'),
  });
  await expect.poll(() => message).toBe("Backup inválido.");
  await expect(page.getByText("1 de 240 aulas")).toBeVisible();
});

test("grava com o microfone simulado e oferece download local", async ({
  page,
}) => {
  await page.locator("#mic").click();
  await expect(page.locator("#mic")).toContainText("Parar");
  await page.locator("#mic").click();
  await expect(page.locator("audio")).toHaveAttribute("src", /^blob:/);
  await expect(page.getByText("Salvar gravação")).toBeVisible();
});

test("oferece alternativa quando o microfone está bloqueado", async ({
  page,
}) => {
  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new Error("Denied");
    };
  });
  await page.locator("#mic").click();
  await expect(page.locator("#msg")).toContainText("Microfone indisponível");
  await expect(page.locator("#mic")).toBeEnabled();
});

test("rodapé da aula fica acessível sem painéis sobrepostos", async ({
  page,
}) => {
  await page.setViewportSize({ width: 393, height: 720 });
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  for (const name of ["Concluir aula ✓", "Ver plano", "Próxima →"]) {
    const button = page.getByRole("button", { name, exact: true });
    await expect(button).toBeInViewport();
    expect(
      await button.evaluate((el) => {
        const rect = el.getBoundingClientRect();
        return [0.1, 0.5, 0.9].every((x) =>
          [0.2, 0.5, 0.8].every((y) =>
            el.contains(
              document.elementFromPoint(
                rect.left + x * rect.width,
                rect.top + y * rect.height,
              ),
            ),
          ),
        );
      }),
    ).toBe(true);
  }
  await page.getByRole("button", { name: "Ver plano" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Plano de 240 dias",
  );
  await page.getByRole("button", { name: "Hoje" }).click();
  await page.getByRole("button", { name: "Concluir aula ✓" }).click();
  await expect(page.getByText("Treino salvo ✓")).toBeVisible();
});
