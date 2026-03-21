import fetch from "node-fetch";
import http from "http";

const TELEGRAM_TOKEN = process.env.TELEGRAM_TOKEN;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID;
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_KEY;

async function getEvents() {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/events?select=*&notified=eq.false`, {
    headers: {
      "apikey": SUPABASE_KEY,
      "Authorization": `Bearer ${SUPABASE_KEY}`
    }
  });
  return res.json();
}

async function markNotified(id) {
  await fetch(`${SUPABASE_URL}/rest/v1/events?id=eq.${id}`, {
    method: "PATCH",
    headers: {
      "apikey": SUPABASE_KEY,
      "Authorization": `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ notified: true })
  });
}

async function sendTelegram(text) {
  await fetch(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      chat_id: TELEGRAM_CHAT_ID,
      text,
      parse_mode: "HTML"
    })
  });
}

async function check() {
  console.log("Kontrol ediliyor...", new Date().toISOString());
  try {
    const events = await getEvents();
    if (!Array.isArray(events)) {
      console.log("Veri alınamadı:", events);
      return;
    }
    
    const now = new Date();
    for (const ev of events) {
      const evDate = new Date(`${ev.date}T${ev.time || "09:00"}`);
      const diff = evDate - now;
      
      if (diff > 0 && diff < 3600000) {
        await sendTelegram(`⏰ <b>Hatırlatma:</b> ${ev.title}\n📅 ${ev.date} ${ev.time || ""}`);
        await markNotified(ev.id);
        console.log("Bildirim gönderildi:", ev.title);
      }
    }
  } catch (e) {
    console.error("Hata:", e);
  }
}

check();
setInterval(check, 20 * 60 * 1000);
http.createServer((req, res) => res.end("MindVault Reminder çalışıyor!")).listen(process.env.PORT || 3000);
