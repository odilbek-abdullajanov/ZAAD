import socket
import time
import urllib.request
import json
import ssl
from datetime import datetime

TOKEN = "8995284698:AAEn_oA4NazU15WV57zF2OPlAEEL3zmf4EY"
CHAT_ID = "6333356561"
TARGET_IP = "16.171.198.130"

DOMAINS = [
    "zaad.uz",
    "www.zaad.uz",
    "admin.zaad.uz",
    "super.zaad.uz",
    "menu.zaad.uz",
    "api.zaad.uz",
]

def send_telegram(text: str):
    """Telegram bot orqali xabar yuborish"""
    url = f"https://api.telegram.org/bot{TOKEN}/sendMessage"
    data = json.dumps({
        "chat_id": CHAT_ID,
        "text": text,
        "parse_mode": "HTML",
        "disable_web_page_preview": True
    }).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            return json.loads(resp.read().decode())
    except Exception as e:
        print(f"[{datetime.now().strftime('%H:%M:%S')}] Telegram yuborishda xato: {e}")
        return None

def check_dns(domain: str) -> tuple[bool, str]:
    """Domen DNS yozuvini tekshirish"""
    try:
        ips = socket.gethostbyname_ex(domain)
        resolved_ips = ips[2]
        if TARGET_IP in resolved_ips:
            return True, f"✅ Server IP ga bog'langan ({TARGET_IP})"
        return False, f"⚠️ Boshqa IP: {', '.join(resolved_ips)}"
    except socket.gaierror:
        return False, "❌ DNS hali tarqalmagan (Not resolved)"
    except Exception as e:
        return False, f"❌ Xatolik: {e}"

def check_http(domain: str) -> tuple[bool, str]:
    """HTTP/HTTPS so'rov orqali sayt holatini tekshirish"""
    # Avval HTTPS ni tekshiramiz
    for proto in ["https", "http"]:
        url = f"{proto}://{domain}"
        req = urllib.request.Request(
            url,
            headers={"User-Agent": "ZAAD-Domain-Watcher/1.0"}
        )
        try:
            # SSL tekshiruvini qat'iy qilmaslik (self-signed bo'lsa ham javobni ko'rish uchun)
            ctx = ssl.create_default_context()
            ctx.check_hostname = False
            ctx.verify_mode = ssl.CERT_NONE
            
            with urllib.request.urlopen(req, timeout=8, context=ctx) as resp:
                status_code = resp.getcode()
                if status_code in (200, 301, 302, 307, 308):
                    return True, f"✅ {proto.upper()} javob bermoqda (Status: {status_code})"
        except Exception:
            continue
    return False, "❌ HTTP/HTTPS ulanib bo'lmadi"

def watch_domains(interval_seconds: int = 60):
    """Domenlarni doimiy ravishda kuzatib boruvchi sikl"""
    print("=" * 60)
    print("🚀 ZAAD Domen Kuzatuvchisi (Domain Watcher) ishga tushdi!")
    print(f"🌐 Server IP: {TARGET_IP}")
    print(f"⏱️ Tekshirish oralig'i: {interval_seconds} soniya")
    print(f"📋 Kuzatilayotgan domenlar: {', '.join(DOMAINS)}")
    print("=" * 60)

    start_msg = (
        "🚀 <b>ZAAD Domen Kuzatuvchisi ishga tushdi!</b>\n\n"
        f"🌐 <b>Server IP:</b> <code>{TARGET_IP}</code>\n"
        f"📋 <b>Domenlar:</b> {', '.join(DOMAINS)}\n"
        f"⏱️ Har {interval_seconds} soniyada tekshiriladi..."
    )
    send_telegram(start_msg)

    known_status: dict[str, bool] = {}

    while True:
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        print(f"\n[{timestamp}] Domenlar tekshirilmoqda...")

        all_ready = True
        status_report = []

        for domain in DOMAINS:
            dns_ok, dns_msg = check_dns(domain)
            http_ok, http_msg = check_http(domain)
            is_active = dns_ok and http_ok

            if not is_active:
                all_ready = False

            prev = known_status.get(domain)
            if prev is not None and prev != is_active:
                # Holat o'zgardi!
                if is_active:
                    alert = f"🎉 <b>Ajoyib yangilik!</b> <code>{domain}</code> to'liq ishga tushdi va javob bermoqda!\nDNS: {dns_msg}\nHTTP: {http_msg}"
                else:
                    alert = f"⚠️ <b>Ogohlantirish!</b> <code>{domain}</code> ulanishida uzilish:\nDNS: {dns_msg}\nHTTP: {http_msg}"
                send_telegram(alert)

            known_status[domain] = is_active
            status_report.append(f"• <b>{domain}</b>:\n   DNS: {dns_msg}\n   HTTP: {http_msg}")
            print(f"  {domain} -> DNS: {dns_msg} | HTTP: {http_msg}")

        # Agar barcha domenlar tayyor bo'lsa
        if all_ready and not known_status.get("__all_notified__"):
            success_msg = (
                "🎉🎉🎉 <b>Barcha ZAAD domenlari to'liq faollashdi va serverga ulandi!</b>\n\n"
                f"Sana: {timestamp}\n\n"
                + "\n\n".join(status_report)
                + "\n\n🔐 Endi <code>./setup-ssl.sh</code> skriptini ishga tushirib SSL o'rnatishingiz mumkin!"
            )
            send_telegram(success_msg)
            known_status["__all_notified__"] = True
            print("\n🎉 Barcha domenlar to'liq faol!")

        time.sleep(interval_seconds)

if __name__ == "__main__":
    try:
        watch_domains(interval_seconds=60)
    except KeyboardInterrupt:
        print("\n🛑 Kuzatuvchi to'xtatildi.")
