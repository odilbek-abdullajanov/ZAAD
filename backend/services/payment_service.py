import base64
from decimal import Decimal
from typing import Any
from uuid import UUID


def generate_payme_link(
    merchant_id: str,
    order_id: str | UUID,
    amount: Decimal | float,
    is_test: bool = False,
) -> str:
    """Payme Checkout uchun Base64 shifrlangan to'lov havolasini generatsiya qiladi."""
    if not merchant_id:
        merchant_id = "test_merchant"

    amount_tiyin = int(Decimal(str(amount)) * 100)
    params = f"m={merchant_id};ac.order_id={str(order_id)};a={amount_tiyin}"
    encoded = base64.b64encode(params.encode("utf-8")).decode("utf-8")

    base = "https://test.paycom.uz" if is_test else "https://checkout.paycom.uz"
    return f"{base}/{encoded}"


def generate_click_link(
    service_id: str,
    merchant_id: str,
    order_id: str | UUID,
    amount: Decimal | float,
    return_url: str = "",
) -> str:
    """Click to'lov havolasi."""
    if not service_id:
        service_id = "test_service"
    if not merchant_id:
        merchant_id = "test_merchant"

    amt = f"{float(amount):.2f}"
    url = (
        f"https://my.click.uz/services/pay"
        f"?service_id={service_id}&merchant_id={merchant_id}&amount={amt}&transaction_param={str(order_id)}"
    )
    if return_url:
        url += f"&return_url={return_url}"
    return url


def generate_uzum_link(
    terminal_id: str,
    order_id: str | UUID,
    amount: Decimal | float,
) -> str:
    """Uzum Pay to'lov havolasi."""
    if not terminal_id:
        terminal_id = "test_terminal"
    return f"https://www.uzumbank.uz/pay?terminal_id={terminal_id}&order_id={str(order_id)}&amount={float(amount):.2f}"


def get_order_payment_link(
    payment_method: str,
    payment_settings: dict | None,
    order_id: str | UUID,
    amount: Decimal | float,
    return_url: str = "",
) -> dict[str, Any]:
    """Tanlangan to'lov turiga qarab havola va ma'lumotlarni qaytaradi."""
    settings = payment_settings or {}
    pm = (payment_method or "").lower()

    if pm == "payme":
        p_conf = settings.get("payme", {})
        m_id = p_conf.get("merchant_id", "")
        is_test = p_conf.get("is_test", True)
        url = generate_payme_link(m_id, order_id, amount, is_test=is_test)
        return {
            "payment_method": "payme",
            "pay_url": url,
            "deep_link": url.replace("https://checkout.paycom.uz", "payme://checkout"),
            "is_test": is_test,
        }

    elif pm == "click":
        c_conf = settings.get("click", {})
        s_id = c_conf.get("service_id", "")
        m_id = c_conf.get("merchant_id", "")
        is_test = c_conf.get("is_test", True)
        url = generate_click_link(s_id, m_id, order_id, amount, return_url)
        return {
            "payment_method": "click",
            "pay_url": url,
            "deep_link": url.replace("https://my.click.uz", "click://pay"),
            "is_test": is_test,
        }

    elif pm == "uzum":
        u_conf = settings.get("uzum", {})
        t_id = u_conf.get("terminal_id", "")
        is_test = u_conf.get("is_test", True)
        url = generate_uzum_link(t_id, order_id, amount)
        return {
            "payment_method": "uzum",
            "pay_url": url,
            "deep_link": url.replace("https://www.uzumbank.uz", "uzumpay://pay"),
            "is_test": is_test,
        }

    return {
        "payment_method": pm,
        "pay_url": "",
        "deep_link": None,
        "is_test": False,
    }
