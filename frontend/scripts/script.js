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

    // Brilho azul sutil que acompanha o cursor no fundo
    const cursorGlow = document.querySelector(".cursor-glow");

    if (cursorGlow && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        document.addEventListener("pointermove", (event) => {
            if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
            cursorGlow.style.setProperty("--glow-x", event.clientX + "px");
            cursorGlow.style.setProperty("--glow-y", event.clientY + "px");
            cursorGlow.classList.add("is-visible");
        }, { passive: true });

        document.addEventListener("pointerleave", () => {
            cursorGlow.classList.remove("is-visible");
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
