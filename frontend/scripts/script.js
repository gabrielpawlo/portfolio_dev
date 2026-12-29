document.addEventListener("DOMContentLoaded", () => {
    // Modais dos projetos
    document.querySelectorAll("[data-modal-open]").forEach((button) => {
        button.addEventListener("click", () => {
            const dialog = document.getElementById(button.dataset.modalOpen);
            if (dialog && typeof dialog.showModal === "function") dialog.showModal();
        });
    });

    document.querySelectorAll("[data-modal-close]").forEach((button) => {
        button.addEventListener("click", () => button.closest("dialog")?.close());
    });

    document.querySelectorAll(".project-dialog").forEach((dialog) => {
        dialog.addEventListener("click", (event) => {
            if (event.target === dialog) dialog.close();
        });
        dialog.addEventListener("click", (event) => {
            if (event.target.closest(".project-dialog-content")) return;
        });
    });

    // Terminal interativo do portfólio
    const terminalForm = document.getElementById("terminal-form");
    const terminalInput = document.getElementById("terminal-input");
    const terminalOutput = document.getElementById("terminal-output");

    if (terminalForm && terminalInput && terminalOutput) {
        const commands = {
            help: [
                "Comandos disponíveis:",
                "  about     — um resumo sobre mim",
                "  projects  — meus projetos",
                "  skills    — tecnologias que estudo",
                "  contact   — formas de contato",
                "  clear     — limpar o terminal"
            ],
            about: [
                "Gabriel Pawlowski",
                "Estudante de Sistemas de Informação na UFOP.",
                "Interessado em desenvolvimento de software, principalmente C# e .NET.",
                "Sempre aprendendo e construindo projetos..."
            ],
            projects: [
                "Projetos em destaque:",
                "  chat-realtime  — C#, ASP.NET Core, SignalR e Docker",
                "  Cafezes        — sistema de controle e gerenciamento",
                "  HelpAnki       — análise e documentação com UML",
                "Use a seção Projetos para acessar os repositórios e demonstrações."
            ],
            skills: [
                "Tecnologias e ferramentas que venho estudando:",
                "  C# · .NET · ASP.NET Core · SQL",
                "  Docker · Git · JavaScript · HTML · CSS"
            ],
            contact: [
                "Vamos conversar?",
                "E-mail: gabrielgpawlowski@gmail.com",
                "GitHub: github.com/gabrielpawlo",
                "LinkedIn: linkedin.com/in/ggpawlowski"
            ]
        };

        const appendLine = (text, className = "") => {
            const line = document.createElement("p");
            if (className) line.className = className;
            line.textContent = text;
            terminalOutput.appendChild(line);
        };

        const runCommand = (rawCommand) => {
            const command = rawCommand.trim().toLowerCase();
            if (!command) return;
            appendLine("gabriel@portfolio:~$ " + command, "terminal-command-line");

            if (command === "clear") {
                terminalOutput.replaceChildren();
                return;
            }

            const result = commands[command];
            if (!result) {
                appendLine("Comando não encontrado: " + command + ". Digite help para ver as opções.", "terminal-error");
            } else {
                result.forEach((line) => appendLine(line, "terminal-result-line"));
            }
            terminalOutput.scrollTop = terminalOutput.scrollHeight;
        };

        terminalForm.addEventListener("submit", (event) => {
            event.preventDefault();
            runCommand(terminalInput.value);
            terminalInput.value = "";
            terminalInput.focus();
        });

        document.querySelectorAll("[data-terminal-command]").forEach((button) => {
            button.addEventListener("click", () => {
                runCommand(button.dataset.terminalCommand);
                terminalInput.focus();
            });
        });
    }

    // Formulário de contato: API quando configurada; e-mail como alternativa.
    const form = document.getElementById("contact-form");
    if (!form) return;

    const status = document.getElementById("form-status");
    const submit = document.getElementById("contact-submit");
    const apiBaseUrl = (window.PORTFOLIO_API_URL || "").trim().replace(/\/$/, "");

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!form.reportValidity()) return;

        const data = Object.fromEntries(new FormData(form).entries());
        const payload = {
            name: String(data.name).trim(),
            email: String(data.email).trim(),
            subject: String(data.subject).trim(),
            message: String(data.message).trim()
        };

        status.className = "form-status";
        submit.disabled = true;
        submit.textContent = "Enviando...";

        if (!apiBaseUrl) {
            const body = [
                "Nome: " + payload.name,
                "E-mail: " + payload.email,
                "",
                payload.message
            ].join("\n");
            const mailto = "mailto:gabrielgpawlowski@gmail.com?subject=" +
                encodeURIComponent(payload.subject) + "&body=" + encodeURIComponent(body);
            window.location.href = mailto;
            status.textContent = "Seu aplicativo de e-mail foi aberto para concluir o envio.";
            submit.disabled = false;
            submit.innerHTML = 'Enviar mensagem <span aria-hidden="true">↗</span>';
            return;
        }

        try {
            const response = await fetch(apiBaseUrl + "/api/contact", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok) {
                const message = result.message || result.title || "Não foi possível enviar sua mensagem.";
                throw new Error(message);
            }
            form.reset();
            status.textContent = result.message || "Mensagem enviada com sucesso. Obrigado pelo contato!";
            status.classList.add("success");
        } catch (error) {
            status.textContent = error.message || "Ocorreu um erro. Tente novamente ou utilize o e-mail abaixo.";
            status.classList.add("error");
        } finally {
            submit.disabled = false;
            submit.innerHTML = 'Enviar mensagem <span aria-hidden="true">↗</span>';
        }
    });
});
