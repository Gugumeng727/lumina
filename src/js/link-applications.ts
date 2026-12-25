function readField(form: HTMLFormElement, name: string): { label: string; value: string } {
  const field = form.elements.namedItem(name) as HTMLInputElement | HTMLTextAreaElement | null;
  return { label: field?.dataset.label || name, value: field?.value.trim() || "" };
}

function applicationText(form: HTMLFormElement): string {
  const lines = ["name", "url", "description"].map((name) => {
    const field = readField(form, name);
    return `${field.label}: ${field.value}`;
  });
  const logo = readField(form, "logo");
  if (logo.value) lines.splice(2, 0, `${logo.label}: ${logo.value}`);
  return lines.join("\n");
}

function selfInfoText(root: HTMLElement): string {
  const pairs: Array<[string | undefined, string | undefined]> = [
    [root.dataset.labelName, root.dataset.valueName],
    [root.dataset.labelUrl, root.dataset.valueUrl],
    [root.dataset.labelLogo, root.dataset.valueLogo],
    [root.dataset.labelDescription, root.dataset.valueDescription],
  ];
  return pairs
    .filter(([, value]) => (value || "").trim().length > 0)
    .map(([label, value]) => `${label || ""}: ${(value || "").trim()}`)
    .join("\n");
}

async function copyText(text: string): Promise<void> {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  const copied = document.execCommand("copy");
  textarea.remove();
  if (!copied) throw new Error("Copy failed");
}

export function initLinkApplications(): void {
  document.querySelectorAll<HTMLElement>("[data-link-application]").forEach((root) => {
    const form = root.querySelector<HTMLFormElement>("[data-link-apply-form]");
    const status = root.querySelector<HTMLElement>("[data-link-status]");
    if (!form) return;

    const copyApplication = async (): Promise<void> => {
      if (!form.reportValidity()) return;
      try {
        await copyText(applicationText(form));
        if (status) status.textContent = root.dataset.copySuccess || "Application copied.";
      } catch {
        if (status) status.textContent = root.dataset.copyError || "Unable to copy.";
      }
    };

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const email = root.dataset.email?.trim();
      if (!email) {
        void copyApplication();
        return;
      }
      const siteName = readField(form, "name").value;
      const subject = (root.dataset.subject || "Friend link application: [SITE]").replace("[SITE]", siteName);
      if (status) status.textContent = root.dataset.emailOpened || "Your email client has been opened.";
      window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(applicationText(form))}`;
    });

    root.querySelectorAll<HTMLButtonElement>("[data-link-copy]").forEach((button) => {
      button.addEventListener("click", () => void copyApplication());
    });
  });

  document.querySelectorAll<HTMLElement>("[data-link-self]").forEach((root) => {
    const status = root.querySelector<HTMLElement>("[data-link-self-status]");
    root.querySelectorAll<HTMLButtonElement>("[data-link-self-copy]").forEach((button) => {
      button.addEventListener("click", async () => {
        try {
          await copyText(selfInfoText(root));
          if (status) status.textContent = root.dataset.copySuccess || "Site info copied.";
        } catch {
          if (status) status.textContent = root.dataset.copyError || "Unable to copy.";
        }
      });
    });
  });
}
