const SUPABASE_URL = "https://rpcwdyxpuslvqtlgqmht.supabase.co";
const SUPABASE_KEY = "sb_publishable_KVUEgShuYAbn_DzZHdVPSg_fcp435It";

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const translations = {
    ar: {
        home: "الرئيسية",
        staff_title: "لوحة إدارة الطابور",
        staff_description: "إدارة التذاكر واستدعاء الزوار.",
        login_title: "تسجيل دخول الموظف",
        login: "تسجيل الدخول",
        logout: "تسجيل الخروج",
        services: "الخدمات",
        tickets: "التذاكر",
        refresh: "تحديث القائمة",
        email: "البريد الإلكتروني",
        password: "كلمة المرور",
        call: "استدعاء التالي",
        complete: "إنهاء الخدمة",
        waiting: "في الانتظار",
        called: "تم الاستدعاء",
        completed: "مكتملة",
        no_tickets: "لا توجد تذاكر",
        no_waiting: "لا توجد تذاكر منتظرة",
        login_error: "تعذر تسجيل الدخول",
        unauthorized: "هذا الحساب غير مسجل كموظف.",
        loading: "جارٍ التحميل...",
        called_success: "تم استدعاء التذكرة",
        completed_success: "تم إنهاء الخدمة"
    },
    fr: {
        home: "Accueil",
        staff_title: "Tableau de gestion de la file",
        staff_description: "Gérer les tickets et appeler les visiteurs.",
        login_title: "Connexion du personnel",
        login: "Se connecter",
        logout: "Déconnexion",
        services: "Services",
        tickets: "Tickets",
        refresh: "Actualiser la liste",
        email: "Adresse e-mail",
        password: "Mot de passe",
        call: "Appeler le suivant",
        complete: "Terminer le service",
        waiting: "En attente",
        called: "Appelé",
        completed: "Terminé",
        no_tickets: "Aucun ticket",
        no_waiting: "Aucun ticket en attente",
        login_error: "Connexion impossible",
        unauthorized: "Ce compte n'est pas autorisé comme employé.",
        loading: "Chargement...",
        called_success: "Ticket appelé",
        completed_success: "Service terminé"
    },
    en: {
        home: "Home",
        staff_title: "Queue Management Dashboard",
        staff_description: "Manage tickets and call visitors.",
        login_title: "Staff Login",
        login: "Log in",
        logout: "Log out",
        services: "Services",
        tickets: "Tickets",
        refresh: "Refresh list",
        email: "Email address",
        password: "Password",
        call: "Call next",
        complete: "Complete service",
        waiting: "Waiting",
        called: "Called",
        completed: "Completed",
        no_tickets: "No tickets",
        no_waiting: "No tickets waiting",
        login_error: "Login failed",
        unauthorized: "This account is not registered as staff.",
        loading: "Loading...",
        called_success: "Ticket called",
        completed_success: "Service completed"
    }
};

let currentLanguage = localStorage.getItem("dawri-language") || "ar";
let serviceNames = [];

function t(key) {
    return translations[currentLanguage][key] || key;
}

function applyLanguage() {
    document.documentElement.lang = currentLanguage;
    document.documentElement.dir = currentLanguage === "ar" ? "rtl" : "ltr";

    document.querySelectorAll("[data-i18n]").forEach(element => {
        const key = element.dataset.i18n;
        if (translations[currentLanguage][key]) {
            element.textContent = t(key);
        }
    });

    document.getElementById("email").placeholder = t("email");
    document.getElementById("password").placeholder = t("password");

    document.getElementById("language-select").value = currentLanguage;

    if (!document.getElementById("dashboard").hidden) {
        renderServices();
        refreshTickets();
    }
}

document.getElementById("language-select").addEventListener("change", event => {
    currentLanguage = event.target.value;
    localStorage.setItem("dawri-language", currentLanguage);
    applyLanguage();
});

document.getElementById("login-form").addEventListener("submit", async event => {
    event.preventDefault();

    const message = document.getElementById("login-message");
    message.textContent = t("loading");

    const { error } = await db.auth.signInWithPassword({
        email: document.getElementById("email").value,
        password: document.getElementById("password").value
    });

    if (error) {
        message.textContent = t("login_error") + ": " + error.message;
        return;
    }

    await initializeDashboard();
});

document.getElementById("logout").addEventListener("click", async () => {
    await db.auth.signOut();
    location.reload();
});

document.getElementById("refresh").addEventListener("click", refreshTickets);

async function initializeDashboard() {
    const { data: { user } } = await db.auth.getUser();

    if (!user) return;

    const { data: member, error } = await db
        .from("staff_members")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();

    if (error || !member) {
        await db.auth.signOut();
        document.getElementById("login-message").textContent = t("unauthorized");
        return;
    }

    document.getElementById("login-panel").hidden = true;
    document.getElementById("dashboard").hidden = false;

    await loadServices();
    await refreshTickets();
}

async function loadServices() {
    const { data, error } = await db
        .from("services")
        .select("id,name")
        .eq("is_active", true)
        .order("id");

    if (error) {
        document.getElementById("message").textContent = error.message;
        return;
    }

    serviceNames = data || [];
    renderServices();
}

function renderServices() {
    document.getElementById("services").innerHTML = serviceNames.map(service => `
        <div class="panel">
            <h3>${escapeHTML(service.name)}</h3>
            <button data-service="${service.id}">${t("call")}</button>
        </div>
    `).join("");

    document.querySelectorAll("[data-service]").forEach(button => {
        button.addEventListener("click", () => {
            callNext(Number(button.dataset.service));
        });
    });
}

async function callNext(serviceId) {
    const message = document.getElementById("message");
    message.textContent = t("loading");

    const { data, error } = await db.rpc("call_next_dawri_ticket", {
        p_service_id: serviceId
    });

    if (error) {
        message.textContent = error.message;
        return;
    }

    message.textContent = data?.length
        ? `${t("called_success")}: D-${data[0].ticket_number}`
        : t("no_waiting");

    await refreshTickets();
}

async function refreshTickets() {
    const container = document.getElementById("tickets");

    const { data, error } = await db
        .from("tickets")
        .select("id,ticket_number,status,services(name)")
        .order("created_at", { ascending: true });

    if (error) {
        container.textContent = error.message;
        return;
    }

    if (!data?.length) {
        container.textContent = t("no_tickets");
        return;
    }

    const statusNames = {
        waiting: t("waiting"),
        called: t("called"),
        completed: t("completed")
    };

    container.innerHTML = data.map(ticket => `
        <div class="panel">
            <strong>D-${ticket.ticket_number}</strong>
            <p>${escapeHTML(ticket.services?.name || "")}</p>
            <p>${statusNames[ticket.status] || ticket.status}</p>
            ${ticket.status === "called"
                ? `<button data-complete="${ticket.id}">${t("complete")}</button>`
                : ""}
        </div>
    `).join("");

    document.querySelectorAll("[data-complete]").forEach(button => {
        button.addEventListener("click", async () => {
            const { error } = await db.rpc("complete_dawri_ticket", {
                p_ticket_id: Number(button.dataset.complete)
            });

            if (error) {
                document.getElementById("message").textContent = error.message;
                return;
            }

            document.getElementById("message").textContent = t("completed_success");
            await refreshTickets();
        });
    });
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

applyLanguage();

(async () => {
    const { data: { session } } = await db.auth.getSession();
    if (session) await initializeDashboard();
})();