import enum


class RestaurantStatus(str, enum.Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"
    SUSPENDED = "suspended"


class TableStatus(str, enum.Enum):
    AVAILABLE = "available"
    OCCUPIED = "occupied"
    RESERVED = "reserved"
    PENDING_ORDER = "pending_order"
    DIRTY = "dirty"


class OrderStatus(str, enum.Enum):
    PENDING = "pending"
    CONFIRMED = "confirmed"
    COOKING = "cooking"
    READY = "ready"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    SCHEDULED = "scheduled"


class ServiceType(str, enum.Enum):
    WAITER = "waiter"
    SELF_PICKUP = "self_pickup"
    RESERVATION = "reservation"
    DELIVERY = "delivery"


class OperatingMode(str, enum.Enum):
    FULL_ECOSYSTEM = "full_ecosystem"  # POS, KDS, Stollar, QR menyu va Waiter Bot
    STANDALONE_QR = "standalone_qr"    # iiko / R-Keeper plagin rejimi (faqat Smart QR va Telegram Bot)


class DeliveryProvider(str, enum.Enum):
    INTERNAL = "internal"        # Restoranning o'z kuryeri
    UZUM_TEZKOR = "uzum_tezkor"  # Uzum Tezkor agregatori
    YANDEX_EATS = "yandex_eats"  # Yandex Eats agregatori


class AdminRole(str, enum.Enum):
    SUPER_ADMIN = "super_admin"
    RESTAURANT_ADMIN = "restaurant_admin"
    CHEF = "chef"
    CASHIER = "cashier"


class Language(str, enum.Enum):
    UZ = "uz"
    RU = "ru"


class BotCommand(str, enum.Enum):
    ADD_BOT = "add_bot"
    REMOVE_BOT = "remove_bot"
    RELOAD_BOT = "reload_bot"
    ADD_WAITER_BOT = "add_waiter_bot"
    REMOVE_WAITER_BOT = "remove_waiter_bot"
    RELOAD_WAITER_BOT = "reload_waiter_bot"


class ExpenseCategory(str, enum.Enum):
    INGREDIENTS = "ingredients"
    SALARY = "salary"
    RENT = "rent"
    UTILITIES = "utilities"
    EQUIPMENT = "equipment"
    MARKETING = "marketing"
    OTHER = "other"


class PaymentMethod(str, enum.Enum):
    CASH = "cash"
    CARD = "card"
    CLICK = "click"
    PAYME = "payme"
    UZUM = "uzum"
    OTHER = "other"


class ReservationStatus(str, enum.Enum):
    PENDING = "pending"
    CONFIRMED = "confirmed"
    CANCELLED = "cancelled"
    COMPLETED = "completed"


class NotificationType(str, enum.Enum):
    CALL_WAITER = "call_waiter"
    REQUEST_BILL = "request_bill"
    RESERVATION_REQUEST = "reservation_request"
    NEW_ORDER = "new_order"
    ORDER_STATUS_CHANGE = "order_status_change"


class PromoDiscountType(str, enum.Enum):
    PERCENT = "percent"
    FIXED = "fixed"


class LoyaltyReason(str, enum.Enum):
    ORDER_EARN = "order_earn"
    REDEEM = "redeem"
    ADMIN_ADJUST = "admin_adjust"
    REFUND = "refund"
