const SUPABASE_URL = "https://rpcwdyxpuslvqtlgqmht.supabase.co";
const SUPABASE_KEY = "sb_publishable_KVUEgShuYAbn_DzZHdVPSg_fcp435It";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);
async function getTicket(serviceId) {
    const result = document.getElementById("ticket-result");

    result.innerHTML = "⏳ جارٍ تجهيز تذكرتك...";

    try {
        const { data, error } = await supabaseClient
            .from("tickets")
            .insert({
                service_id: serviceId,
                status: "waiting"
            })
            .select()
            .single();

        if (error) throw error;

        result.innerHTML = `
            <h2>تم حجز تذكرتك بنجاح!</h2>
            <p>رقم تذكرتك: ${data.ticket_number}</p>
            <p>احتفظ برقم التذكرة لمتابعة دورك.</p>
        `;

    } catch (error) {
        console.error(error);
        result.innerHTML = "تعذر الحجز. سنتحقق من إعدادات الاتصال.";
    }
}