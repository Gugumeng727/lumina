import { getMessages } from "./config";

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // 回退到旧版复制方案
  }
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    textarea.remove();
    return ok;
  } catch {
    return false;
  }
}

export function initCodeCopy(): void {
  const messages = getMessages();

  document.querySelectorAll<HTMLElement>(".prose pre").forEach((pre) => {
    if (pre.closest(".code-block")) return;

    const wrapper = document.createElement("div");
    wrapper.className = "code-block";
    if (pre.dataset.lang) wrapper.dataset.lang = pre.dataset.lang.toUpperCase();
    pre.parentNode?.insertBefore(wrapper, pre);
    wrapper.appendChild(pre);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "code-copy";
    button.textContent = messages.copy;
    button.setAttribute("aria-label", messages.copy);
    button.addEventListener("click", async () => {
      const code = pre.querySelector("code")?.innerText ?? pre.innerText;
      const ok = await copyText(code);
      if (!ok) return;
      button.textContent = messages.copied;
      button.dataset.state = "copied";
      window.setTimeout(() => {
        if (button.dataset.state !== "copied") return;
        button.textContent = messages.copy;
        delete button.dataset.state;
      }, 1600);
    });

    wrapper.appendChild(button);
  });
}
