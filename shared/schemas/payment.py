from typing import Any
from pydantic import BaseModel, Field


class PaymeSettings(BaseModel):
    is_active: bool = False
    is_test: bool = True
    merchant_id: str = ""
    secret_key: str = ""


class ClickSettings(BaseModel):
    is_active: bool = False
    is_test: bool = True
    service_id: str = ""
    merchant_id: str = ""
    secret_key: str = ""


class UzumSettings(BaseModel):
    is_active: bool = False
    is_test: bool = True
    terminal_id: str = ""
    api_key: str = ""


class CashSettings(BaseModel):
    is_active: bool = True


class CardTerminalSettings(BaseModel):
    is_active: bool = True


class RestaurantPaymentSettings(BaseModel):
    payme: PaymeSettings = Field(default_factory=PaymeSettings)
    click: ClickSettings = Field(default_factory=ClickSettings)
    uzum: UzumSettings = Field(default_factory=UzumSettings)
    cash: CashSettings = Field(default_factory=CashSettings)
    card_terminal: CardTerminalSettings = Field(default_factory=CardTerminalSettings)


class PaymentLinkOut(BaseModel):
    payment_method: str
    pay_url: str
    deep_link: str | None = None
    order_id: str
    order_number: int
    amount: float
    is_test: bool = False
