"""Bot xabarlari lug'ati. Bot endi faqat bron uchun."""

from shared.enums import Language

MESSAGES: dict[str, dict[Language, str]] = {
    "start_greeting": {
        Language.UZ: (
            "Assalomu alaykum, {name}! 👋\n\n"
            "<b>{restaurant}</b> ning rasmiy botiga xush kelibsiz.\n\n"
            "🍽 Quyidagi tugma orqali menyuni ochishingiz, taomlar buyurtma qilishingiz yoki xona/stol bron qilishingiz mumkin!"
        ),
        Language.RU: (
            "Здравствуйте, {name}! 👋\n\n"
            "Добро пожаловать в официальный бот <b>{restaurant}</b>.\n\n"
            "🍽 Нажмите кнопку ниже, чтобы открыть меню, заказать блюда или забронировать стол/зал!"
        ),
    },
    "btn_menu_webapp": {
        Language.UZ: "🍽 Menyu & Buyurtma 🚀",
        Language.RU: "🍽 Меню & Заказ 🚀",
    },
    "btn_open_menu_inline": {
        Language.UZ: "🍽 Menyuni Ochish ✨",
        Language.RU: "🍽 Открыть меню ✨",
    },
    "btn_language": {Language.UZ: "🌐 Til", Language.RU: "🌐 Язык"},
    "btn_back": {Language.UZ: "⬅️ Orqaga", Language.RU: "⬅️ Назад"},
    "btn_cancel": {Language.UZ: "❌ Bekor qilish", Language.RU: "❌ Отмена"},
    "btn_confirm": {Language.UZ: "✅ Tasdiqlash", Language.RU: "✅ Подтвердить"},
    "btn_send_phone": {
        Language.UZ: "📱 Telefon raqamni yuborish",
        Language.RU: "📱 Отправить номер",
    },
    "btn_skip": {Language.UZ: "⏭ O'tkazib yuborish", Language.RU: "⏭ Пропустить"},

    "choose_language": {
        Language.UZ: "Tilni tanlang:",
        Language.RU: "Выберите язык:",
    },
    "language_changed": {
        Language.UZ: "✅ Til o'zbekchaga o'zgartirildi.",
        Language.RU: "✅ Язык изменён на русский.",
    },

    "unknown_command": {
        Language.UZ: "Buyruq tushunarsiz. /start ni bosing.",
        Language.RU: "Команда не понятна. Нажмите /start.",
    },

    # ===== Bron qilish (Reservation) =====
    "btn_reserve": {Language.UZ: "📅 Bron qilish", Language.RU: "📅 Бронировать"},
    "btn_today": {Language.UZ: "Bugun", Language.RU: "Сегодня"},
    "btn_tomorrow": {Language.UZ: "Ertaga", Language.RU: "Завтра"},

    "reservation_intro": {
        Language.UZ: "📅 <b>Stol bron qilish</b>\n\nKun tanlang:",
        Language.RU: "📅 <b>Бронирование стола</b>\n\nВыберите день:",
    },
    "reservation_choose_time": {
        Language.UZ: "Vaqtni tanlang (ish vaqti {open}–{close}, kamida {advance} soat oldin):",
        Language.RU: "Выберите время (часы работы {open}–{close}, не позже чем за {advance} ч):",
    },
    "reservation_ask_people": {
        Language.UZ: "Necha kishi? (raqam yozing, 1-50)",
        Language.RU: "Сколько человек? (число, 1-50)",
    },
    "reservation_ask_name": {
        Language.UZ: "Ismingiz?",
        Language.RU: "Ваше имя?",
    },
    "reservation_ask_phone": {
        Language.UZ: "Telefon raqamingizni yuboring:",
        Language.RU: "Отправьте ваш номер телефона:",
    },
    "reservation_ask_note": {
        Language.UZ: "Qo'shimcha izoh (yoki o'tkazib yuboring):",
        Language.RU: "Дополнительный комментарий (или пропустите):",
    },
    "reservation_summary": {
        Language.UZ: (
            "📋 <b>Bron tafsilotlari</b>\n\n"
            "Sana/vaqt: <b>{when}</b>\n"
            "Kishi soni: <b>{people}</b>\n"
            "Ism: {name}\n"
            "Tel: {phone}\n"
            "{note_line}"
            "\nYubormoqchimisiz?"
        ),
        Language.RU: (
            "📋 <b>Детали брони</b>\n\n"
            "Дата/время: <b>{when}</b>\n"
            "Человек: <b>{people}</b>\n"
            "Имя: {name}\n"
            "Тел: {phone}\n"
            "{note_line}"
            "\nОтправить?"
        ),
    },
    "reservation_sent": {
        Language.UZ: (
            "✅ Bron so'rovi yuborildi!\n\n"
            "Admin ko'rib chiqib tasdiqlaganda sizga xabar beramiz."
        ),
        Language.RU: (
            "✅ Заявка на бронь отправлена!\n\n"
            "Когда админ подтвердит, мы вам сообщим."
        ),
    },
    "reservation_too_soon": {
        Language.UZ: "❌ Bron kamida {hours} soat oldin bo'lishi kerak.",
        Language.RU: "❌ Бронь должна быть не позже чем за {hours} ч.",
    },
    "reservation_invalid_time": {
        Language.UZ: "❌ Bu vaqt ish vaqtiga to'g'ri kelmaydi.",
        Language.RU: "❌ Это время вне рабочих часов.",
    },
    "reservation_invalid_people": {
        Language.UZ: "❌ 1 dan 50 gacha raqam kiriting.",
        Language.RU: "❌ Введите число от 1 до 50.",
    },
    "reservation_cancelled": {
        Language.UZ: "❌ Bron bekor qilindi.",
        Language.RU: "❌ Бронь отменена.",
    },
    "reservation_approved": {
        Language.UZ: (
            "🎉 <b>Bron tasdiqlandi!</b>\n\n"
            "Sana/vaqt: {when}\n"
            "Joy: <b>{place}</b>\n\n"
            "Restoranga kelganingizda stoldagi QR kodni skanerlang — "
            "buyurtma sahifasi avtomatik ochiladi."
        ),
        Language.RU: (
            "🎉 <b>Бронь подтверждена!</b>\n\n"
            "Дата/время: {when}\n"
            "Место: <b>{place}</b>\n\n"
            "По прибытии в ресторан отсканируйте QR-код на столе — "
            "страница для заказа откроется автоматически."
        ),
    },
    "reservation_rejected": {
        Language.UZ: "❌ Bron rad etildi.\n\nSabab: {reason}",
        Language.RU: "❌ Бронь отклонена.\n\nПричина: {reason}",
    },
    "reservation_reminder": {
        Language.UZ: "⏰ Eslatma: bron vaqtigacha 30 daqiqa qoldi.\n\nVaqt: {when}",
        Language.RU: "⏰ Напоминание: до брони осталось 30 минут.\n\nВремя: {when}",
    },

    # ===== Lead (murojaat) =====
    "btn_lead": {
        Language.UZ: "📩 Restoraningizni qo‘shish",
        Language.RU: "📩 Подключить ваш ресторан",
    },
    "btn_loyalty": {
        Language.UZ: "⭐ Mening ballarim",
        Language.RU: "⭐ Мои баллы",
    },
    "loyalty_balance": {
        Language.UZ: (
            "⭐ <b>Sizning balansingiz</b>\n\n"
            "Joriy ballar: <b>{points}</b>\n"
            "1 ball = {value} so'm\n\n"
            "Buyurtmada ushbu ballarni saytdagi rasmiylashtirish bosqichida ishlatishingiz mumkin."
        ),
        Language.RU: (
            "⭐ <b>Ваш баланс</b>\n\n"
            "Баллы: <b>{points}</b>\n"
            "1 балл = {value} сум\n\n"
            "Баллы можно использовать при оформлении заказа на сайте."
        ),
    },
    "loyalty_history_title": {
        Language.UZ: "\n\n<b>So'nggi amallar:</b>",
        Language.RU: "\n\n<b>Последние операции:</b>",
    },
    "loyalty_no_history": {
        Language.UZ: "\n\nHali balans tarixi yo'q.",
        Language.RU: "\n\nИстория баллов пуста.",
    },
    "lead_intro": {
        Language.UZ: (
            "👋 <b>ZAAD</b> platformasiga xush kelibsiz!\n\n"
            "Restoraningizni platformaga ulash uchun bir necha savolga javob bering.\n\n"
            "Ismingiz?"
        ),
        Language.RU: (
            "👋 Добро пожаловать в <b>ZAAD</b>!\n\n"
            "Чтобы подключить ваш ресторан, ответьте на несколько вопросов.\n\n"
            "Ваше имя?"
        ),
    },
    "lead_ask_phone": {
        Language.UZ: "Telefon raqamingizni yuboring:",
        Language.RU: "Отправьте ваш номер телефона:",
    },
    "lead_ask_restaurant": {
        Language.UZ: "Restoraningiz nomi qanday?",
        Language.RU: "Как называется ваш ресторан?",
    },
    "lead_summary": {
        Language.UZ: (
            "📋 <b>Ma'lumotlaringiz:</b>\n\n"
            "Ism: {name}\n"
            "Telefon: {phone}\n"
            "Restoran: {restaurant}\n\n"
            "Yuborilsinmi?"
        ),
        Language.RU: (
            "📋 <b>Ваши данные:</b>\n\n"
            "Имя: {name}\n"
            "Телефон: {phone}\n"
            "Ресторан: {restaurant}\n\n"
            "Отправить?"
        ),
    },
    "lead_sent": {
        Language.UZ: (
            "✅ <b>Rahmat!</b>\n\n"
            "Murojaatingiz qabul qilindi. Tez orada siz bilan bog‘lanamiz."
        ),
        Language.RU: (
            "✅ <b>Спасибо!</b>\n\n"
            "Ваша заявка принята. Скоро свяжемся с вами."
        ),
    },
    "lead_cancelled": {
        Language.UZ: "❌ Murojaat bekor qilindi.",
        Language.RU: "❌ Заявка отменена.",
    },
    "lead_invalid_name": {
        Language.UZ: "❌ Iltimos, haqiqiy ismni kiriting.",
        Language.RU: "❌ Введите настоящее имя.",
    },

    # ===== AI Yordamchi =====
    "ai_thinking": {
        Language.UZ: "🤔 O'ylayapman...",
        Language.RU: "🤔 Думаю...",
    },
    "ai_error": {
        Language.UZ: (
            "Kechirasiz, hozir javob bera olmadim. 😔\n"
            "Iltimos, keyinroq urinib ko'ring."
        ),
        Language.RU: (
            "Извините, не смог ответить. 😔\n"
            "Попробуйте позже."
        ),
    },
    "ai_rate_limited": {
        Language.UZ: "⏳ Biroz kutib turing, ko'p so'rov yubordingiz. 1 daqiqadan keyin urinib ko'ring.",
        Language.RU: "⏳ Подождите немного, слишком много запросов. Попробуйте через минуту.",
    },
    "btn_ai_helper": {
        Language.UZ: "🤖 AI Yordamchi",
        Language.RU: "🤖 ИИ Помощник",
    },
    "btn_ai_exit": {
        Language.UZ: "⬅️ Chiqish",
        Language.RU: "⬅️ Выйти",
    },
    "ai_chat_welcome": {
        Language.UZ: (
            "🤖 <b>AI Yordamchi ishga tushdi!</b>\n\n"
            "Menyudagi taomlar, ularning tarkibi, narxi, restoran manzili va ish vaqti haqida istalgan savolingizni berishingiz mumkin.\n\n"
            "Chiqish uchun <b>⬅️ Chiqish</b> tugmasini bosing yoki /cancel deb yozing."
        ),
        Language.RU: (
            "🤖 <b>ИИ Помощник запущен!</b>\n\n"
            "Вы можете задать любой вопрос о меню, ценах, адресе ресторана и часах работы.\n\n"
            "Для выхода нажмите кнопку <b>⬅️ Выйти</b> или напишите /cancel."
        ),
    },
    "ai_chat_exited": {
        Language.UZ: "Asosiy menyuga qaytdingiz.",
        Language.RU: "Вы вернулись в главное меню.",
    },
    
    # ===== Receipt / Chek =====
    "receipt_no_admin": {
        Language.UZ: "❌ Kechirasiz, restoran admini bilan bog'lanib bo'lmadi.",
        Language.RU: "❌ Извините, не удалось связаться с администратором ресторана.",
    },
    "receipt_sent": {
        Language.UZ: "✅ To'lov chekingiz adminga yuborildi! Tasdiqlangach sizga xabar beramiz.",
        Language.RU: "✅ Ваш чек отправлен администратору! Мы сообщим вам после подтверждения.",
    },
    "receipt_error": {
        Language.UZ: "❌ Chekni yuborishda xatolik yuz berdi. Iltimos, keyinroq urinib ko'ring.",
        Language.RU: "❌ Ошибка при отправке чека. Пожалуйста, попробуйте позже.",
    },
}



def t(key: str, lang: Language, **kwargs) -> str:
    template = MESSAGES[key][lang]
    return template.format(**kwargs) if kwargs else template
