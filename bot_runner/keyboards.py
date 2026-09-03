from datetime import date, timedelta

from aiogram.types import (
    InlineKeyboardButton,
    InlineKeyboardMarkup,
    KeyboardButton,
    ReplyKeyboardMarkup,
    WebAppInfo,
)

from bot_runner.i18n import t
from shared.enums import Language


def main_menu_kb(lang: Language, webapp_url: str | None = None) -> ReplyKeyboardMarkup:
    """Bot asosiy menyusi: Menyu & buyurtma + Bron + Ballar + Til."""
    menu_btn = (
        KeyboardButton(text=t("btn_menu_webapp", lang), web_app=WebAppInfo(url=webapp_url))
        if webapp_url and webapp_url.startswith("https://")
        else KeyboardButton(text=t("btn_menu_webapp", lang))
    )
    reserve_btn = (
        KeyboardButton(text=t("btn_reserve", lang), web_app=WebAppInfo(url=f"{webapp_url}/book"))
        if webapp_url and webapp_url.startswith("https://")
        else KeyboardButton(text=t("btn_reserve", lang))
    )
    rows: list[list[KeyboardButton]] = [
        [menu_btn],
        [reserve_btn],
        [
            KeyboardButton(text=t("btn_loyalty", lang)),
            KeyboardButton(text=t("btn_ai_helper", lang)),
        ],
        [
            KeyboardButton(text=t("btn_lead", lang)),
            KeyboardButton(text=t("btn_language", lang)),
        ],
    ]
    return ReplyKeyboardMarkup(keyboard=rows, resize_keyboard=True)


def start_webapp_inline_kb(webapp_url: str, lang: Language) -> InlineKeyboardMarkup:
    if webapp_url.startswith("https://"):
        btn = InlineKeyboardButton(
            text=t("btn_open_menu_inline", lang),
            web_app=WebAppInfo(url=webapp_url),
        )
    else:
        btn = InlineKeyboardButton(
            text=t("btn_open_menu_inline", lang),
            url=webapp_url,
        )
    return InlineKeyboardMarkup(inline_keyboard=[[btn]])


def ai_exit_kb(lang: Language) -> ReplyKeyboardMarkup:
    return ReplyKeyboardMarkup(
        keyboard=[[KeyboardButton(text=t("btn_ai_exit", lang))]],
        resize_keyboard=True,
    )



def language_kb() -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(
        inline_keyboard=[
            [
                InlineKeyboardButton(text="🇺🇿 O'zbek", callback_data="lang:uz"),
                InlineKeyboardButton(text="🇷🇺 Русский", callback_data="lang:ru"),
            ]
        ]
    )


def phone_request_kb(lang: Language) -> ReplyKeyboardMarkup:
    return ReplyKeyboardMarkup(
        keyboard=[
            [KeyboardButton(text=t("btn_send_phone", lang), request_contact=True)],
            [KeyboardButton(text=t("btn_skip", lang))],
        ],
        resize_keyboard=True,
        one_time_keyboard=True,
    )


def skip_kb(lang: Language) -> ReplyKeyboardMarkup:
    return ReplyKeyboardMarkup(
        keyboard=[[KeyboardButton(text=t("btn_skip", lang))]],
        resize_keyboard=True,
        one_time_keyboard=True,
    )


def reservation_date_kb(lang: Language) -> InlineKeyboardMarkup:
    today = date.today()
    return InlineKeyboardMarkup(
        inline_keyboard=[
            [
                InlineKeyboardButton(
                    text=t("btn_today", lang), callback_data=f"resv_date:{today.isoformat()}"
                ),
                InlineKeyboardButton(
                    text=t("btn_tomorrow", lang),
                    callback_data=f"resv_date:{(today + timedelta(days=1)).isoformat()}",
                ),
            ],
            [InlineKeyboardButton(text=t("btn_cancel", lang), callback_data="resv:cancel")],
        ]
    )


def reservation_time_kb(
    lang: Language, slots: list[str], chosen_date: str
) -> InlineKeyboardMarkup:
    rows: list[list[InlineKeyboardButton]] = []
    row: list[InlineKeyboardButton] = []
    for i, slot in enumerate(slots, 1):
        row.append(
            InlineKeyboardButton(text=slot, callback_data=f"resv_time:{chosen_date}:{slot}")
        )
        if i % 4 == 0:
            rows.append(row)
            row = []
    if row:
        rows.append(row)
    rows.append([InlineKeyboardButton(text=t("btn_cancel", lang), callback_data="resv:cancel")])
    return InlineKeyboardMarkup(inline_keyboard=rows)


def reservation_confirm_kb(lang: Language) -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(
        inline_keyboard=[
            [
                InlineKeyboardButton(text=t("btn_confirm", lang), callback_data="resv:confirm"),
                InlineKeyboardButton(text=t("btn_cancel", lang), callback_data="resv:cancel"),
            ]
        ]
    )
