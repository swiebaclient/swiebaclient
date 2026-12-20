"use strict";
const endpoint = "https://omyvftteeofcsopfvidk.supabase.co/auth/v1/user";
const form = document.getElementById("reset");
const status = document.getElementById("status");
const password = document.getElementById("password");
const confirmPassword = document.getElementById("confirm");
const button = form.querySelector("button");
const fragment = new URLSearchParams(location.hash.slice(1));
let token = fragment.get("type") === "recovery" ? fragment.get("access_token") : null;
history.replaceState(null, "", location.pathname);
const expired = "Link jest nieprawidłowy lub wygasł. Poproś o nowy link odzyskiwania.";
if (!token || token.length > 8192) {
    token = null;
    status.textContent = expired;
} else {
    status.textContent = "Wybierz hasło zawierające co najmniej 8 znaków.";
    form.hidden = false;
}

form.addEventListener("submit", async event => {
    event.preventDefault();
    if (!token || button.disabled) return;
    if (password.value !== confirmPassword.value) {
        status.textContent = "Hasła muszą być identyczne.";
        return;
    }
    button.disabled = true;
    try {
        const configResponse = await fetch("auth-public.json", { cache: "no-store", redirect: "error" });
        if (!configResponse.ok) throw new Error("Missing configuration");
        const config = await configResponse.json();
        if (typeof config.publishableKey !== "string" || !config.publishableKey.startsWith("sb_publishable_"))
            throw new Error("Invalid configuration");
        const response = await fetch(endpoint, {
            method: "PUT",
            headers: { apikey: config.publishableKey, Authorization: "Bearer " + token, "Content-Type": "application/json" },
            body: JSON.stringify({ password: password.value }),
            redirect: "error",
            cache: "no-store",
            signal: AbortSignal.timeout(15000)
        });
        if (response.ok) {
            token = null;
            form.reset();
            form.hidden = true;
            status.textContent = "Hasło zostało zmienione. Zaloguj się nowym hasłem w SwiebaLauncherze.";
        } else if (response.status === 401 || response.status === 403) {
            token = null;
            form.reset();
            form.hidden = true;
            status.textContent = expired;
        } else {
            status.textContent = "Supabase odrzucił zmianę hasła. Spróbuj podać inne hasło lub poproś o nowy link.";
        }
    } catch {
        status.textContent = "Nie udało się połączyć z usługą. Spróbuj ponownie.";
    } finally { button.disabled = false; }
});
