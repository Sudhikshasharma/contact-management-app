from pydantic import BaseModel, EmailStr, field_validator
import re


class ContactBase(BaseModel):
    first_name: str
    last_name: str
    address: str
    email: EmailStr
    phone: str

    @field_validator("first_name", "last_name", "address")
    @classmethod
    def must_not_be_blank(cls, v: str, info) -> str:
        v = v.strip()
        if not v:
            raise ValueError(f"{info.field_name.replace('_', ' ').title()} cannot be blank.")
        return v

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        v = v.strip()
        digits = re.sub(r"[\s\-\(\)\+]", "", v)
        if not digits.isdigit() or not (7 <= len(digits) <= 15):
            raise ValueError("Phone must be 7–15 digits. Spaces, dashes, and + are allowed.")
        return v


class ContactCreate(ContactBase):
    pass


class ContactUpdate(ContactBase):
    pass


class ContactOut(ContactBase):
    id: int
    created_at: str

    model_config = {"from_attributes": True}
