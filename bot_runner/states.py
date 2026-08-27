from aiogram.fsm.state import State, StatesGroup


class ReservationFSM(StatesGroup):
    choosing_date = State()
    choosing_time = State()
    asking_people = State()
    asking_name = State()
    asking_phone = State()
    asking_note = State()
    confirming = State()


class LeadFSM(StatesGroup):
    asking_name = State()
    asking_phone = State()
    asking_restaurant = State()
    confirming = State()


class AiChatFSM(StatesGroup):
    chatting = State()

