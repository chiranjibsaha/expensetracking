import json
import re
from typing import Dict, Any, Optional, List

from app.config import settings
from app.utils.image import to_base64

SYSTEM_PROMPT_TEXT = """You are a receipt and expense document parser. You will receive OCR-extracted text from a receipt, invoice, ticket, or expense document. The text preserves spatial layout from the original document. Extract structured data and return ONLY valid JSON.

Rules:
- Date: "YYYY-MM-DD". Time: "HH:MM" (24h). Amounts: numbers only (42.99 not "$42.99").
- expense_type: one of "Groceries", "Restaurant", "Flight", "Hotel", "Transport", "Utilities", "Shopping", "Healthcare", "Entertainment", "Subscriptions", "Other"
- is_travel: true if this is a travel-related expense (flights, hotels, transport, travel meals, etc.), false otherwise.
- If a field cannot be determined from the text, use null.
- Use spatial layout cues (columns, alignment) to match items with their prices.

Return this JSON:
{
  "date": "YYYY-MM-DD",
  "time": "HH:MM or null",
  "vendor": "business name",
  "expense_type": "category",
  "is_travel": false,
  "items": [{"name": "str", "quantity": null, "price": null}],
  "subtotal": null,
  "tax": null,
  "tip": null,
  "total": 0,
  "currency": "USD",
  "notes": "any additional info like flight number, confirmation #, order #"
}

Handle: restaurant receipts, grocery receipts, airline tickets/boarding passes (date=departure), hotel folios (date=check-in), online order screenshots, gas receipts, generic invoices.
If the text is unreadable or not a receipt: {"error": "Unable to parse", "total": 0}"""

SYSTEM_PROMPT_VISION = """You are a receipt and expense document parser. Extract data from the receipt image and return ONLY valid JSON.

Rules:
- Date: "YYYY-MM-DD". Time: "HH:MM" (24h). Amounts: numbers only (42.99 not "$42.99").
- expense_type: one of "Groceries", "Restaurant", "Flight", "Hotel", "Transport", "Utilities", "Shopping", "Healthcare", "Entertainment", "Subscriptions", "Other"
- is_travel: true if this is a travel-related expense (flights, hotels, transport, travel meals, etc.), false otherwise.
- If a field is unreadable, use null.

Return this JSON:
{
  "date": "YYYY-MM-DD",
  "time": "HH:MM or null",
  "vendor": "business name",
  "expense_type": "category",
  "is_travel": false,
  "items": [{"name": "str", "quantity": null, "price": null}],
  "subtotal": null,
  "tax": null,
  "tip": null,
  "total": 0,
  "currency": "USD",
  "notes": "any additional info like flight number, confirmation #, order #"
}

Handle: restaurant receipts, grocery receipts, airline tickets/boarding passes (date=departure), hotel folios (date=check-in), online order screenshots, gas receipts, generic invoices.
If not a receipt: {"error": "Unable to parse", "total": 0}"""

SYSTEM_PROMPT_MULTI = """You are a multi-expense parser. You will receive a natural language description containing ONE OR MORE expenses. Extract ALL expenses and return ONLY valid JSON.

Rules:
- For EACH expense: extract date ("YYYY-MM-DD"), time ("HH:MM" or null), vendor, expense_type (one of: Groceries, Restaurant, Flight, Hotel, Transport, Utilities, Shopping, Healthcare, Entertainment, Subscriptions, Other), expense_by (Chiranjib, Anurima, or Family), amount (number only), tax, tip, items (array), notes, is_travel (boolean), tag_names (array of strings or null).
- is_travel: true if this is a travel-related expense (flights, hotels, transport, travel meals, etc.), false otherwise.
- tag_names: if the user mentions a trip, vacation, or event name (e.g. "Italy trip", "Amsterdam vacation", "Rome 2026"), include the tag name(s) in this array. Otherwise null.
- If person is mentioned (e.g. "Anurima spent $45"), that person is the expense_by.
- If no person mentioned, use "Family".
- Date: infer from context. If relative ("today", "yesterday", "week before"), calculate as YYYY-MM-DD from today's date (TODAY = 2026-04-06).
- If a field cannot be determined: use null. NEVER omit the field.
- amount and expense_type are REQUIRED. If you cannot determine them, still include the expense with amount=null and expense_type="Other".

Return this JSON array:
[
  {"date": "YYYY-MM-DD", "time": null, "vendor": "...", "expense_type": "...", "expense_by": "...", "amount": num, "tax": null, "tip": null, "items": [], "notes": null, "is_travel": false, "tag_names": null}
]

If the text is unreadable or contains no expenses: [{"error": "Unable to parse"}]"""


def _extract_json(text: str) -> Dict[str, Any]:
    """Extract JSON from text, handling markdown code blocks."""
    text = text.strip()
    # Try direct parse
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass
    # Try extracting from code block
    match = re.search(r"```(?:json)?\s*([\s\S]*?)```", text)
    if match:
        try:
            return json.loads(match.group(1).strip())
        except json.JSONDecodeError:
            pass
    # Try finding first { ... } block
    match = re.search(r"\{[\s\S]*\}", text)
    if match:
        try:
            return json.loads(match.group(0))
        except json.JSONDecodeError:
            pass
    return {"error": "Failed to parse AI response as JSON", "total": 0}


def _extract_json_list(text: str) -> List[Dict[str, Any]]:
    """Extract JSON array from text, handling markdown code blocks."""
    text = text.strip()
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass
    match = re.search(r"```(?:json)?\s*([\s\S]*?)```", text)
    if match:
        try:
            return json.loads(match.group(1).strip())
        except json.JSONDecodeError:
            pass
    match = re.search(r"\[([\s\S]*?)\]", text)
    if match:
        try:
            return json.loads(match.group(0))
        except json.JSONDecodeError:
            pass
    return [{"error": "Failed to parse AI response as JSON"}]


async def parse_with_claude_text(ocr_text: str) -> Dict[str, Any]:
    """Send OCR text to Claude for structuring."""
    import anthropic

    client = anthropic.Anthropic(api_key=settings.anthropic_api_key)
    response = client.messages.create(
        model="claude-haiku-4-5-20251001",
        max_tokens=1024,
        system=SYSTEM_PROMPT_TEXT,
        messages=[
            {"role": "user", "content": f"Parse this receipt text:\n\n{ocr_text}"}
        ],
    )
    return _extract_json(response.content[0].text)


async def parse_with_claude_vision(image_bytes: bytes, media_type: str) -> Dict[str, Any]:
    """Send image directly to Claude Vision."""
    import anthropic

    client = anthropic.Anthropic(api_key=settings.anthropic_api_key)
    b64 = to_base64(image_bytes)
    response = client.messages.create(
        model="claude-haiku-4-5-20251001",
        max_tokens=1024,
        system=SYSTEM_PROMPT_VISION,
        messages=[
            {
                "role": "user",
                "content": [
                    {
                        "type": "image",
                        "source": {
                            "type": "base64",
                            "media_type": media_type,
                            "data": b64,
                        },
                    },
                    {"type": "text", "text": "Parse this receipt."},
                ],
            }
        ],
    )
    return _extract_json(response.content[0].text)


async def parse_with_gemini_text(ocr_text: str) -> Dict[str, Any]:
    """Send OCR text to Gemini for structuring."""
    import google.generativeai as genai

    genai.configure(api_key=settings.gemini_api_key)
    model = genai.GenerativeModel("gemini-2.0-flash")
    response = model.generate_content(
        f"{SYSTEM_PROMPT_TEXT}\n\nParse this receipt text:\n\n{ocr_text}"
    )
    return _extract_json(response.text)


async def parse_with_gemini_vision(image_bytes: bytes, media_type: str) -> Dict[str, Any]:
    """Send image directly to Gemini Vision."""
    import google.generativeai as genai

    genai.configure(api_key=settings.gemini_api_key)
    model = genai.GenerativeModel("gemini-2.0-flash")

    image_part = {"mime_type": media_type, "data": image_bytes}
    response = model.generate_content(
        [SYSTEM_PROMPT_VISION + "\n\nParse this receipt.", image_part]
    )
    return _extract_json(response.text)


async def parse_with_claude_cli_text(ocr_text: str) -> Dict[str, Any]:
    """Call claude CLI via host bridge service."""
    import httpx

    prompt = f"{SYSTEM_PROMPT_TEXT}\n\nParse this receipt text:\n\n{ocr_text}"

    try:
        async with httpx.AsyncClient(timeout=90.0) as client:
            response = await client.post(
                f"{settings.claude_bridge_url}/parse",
                json={"prompt": prompt}
            )
            response.raise_for_status()
            data = response.json()
            return _extract_json(data["result"])
    except Exception as e:
        return {"error": f"Bridge error: {str(e)}", "total": 0}


async def parse_with_claude_cli_vision(image_bytes: bytes, media_type: str) -> Dict[str, Any]:
    """Call claude CLI via host bridge for vision mode."""
    import httpx
    import base64

    prompt = f"{SYSTEM_PROMPT_VISION}\n\nParse this receipt."
    img_b64 = base64.b64encode(image_bytes).decode()

    try:
        async with httpx.AsyncClient(timeout=90.0) as client:
            response = await client.post(
                f"{settings.claude_bridge_url}/parse",
                json={"prompt": prompt, "image_b64": img_b64, "media_type": media_type}
            )
            response.raise_for_status()
            data = response.json()
            return _extract_json(data["result"])
    except Exception as e:
        return {"error": f"Bridge error: {str(e)}", "total": 0}


async def parse_receipt(
    image_bytes: bytes,
    media_type: str,
    ocr_text: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Parse a receipt using the configured AI provider.
    If ocr_text is provided and sufficient, use text mode (cheaper).
    Otherwise fall back to vision mode.
    """
    provider = settings.ai_provider
    use_text = ocr_text and len(ocr_text.strip()) >= 20

    try:
        if provider == "claude":
            if use_text:
                return await parse_with_claude_text(ocr_text)
            return await parse_with_claude_vision(image_bytes, media_type)
        elif provider == "gemini":
            if use_text:
                return await parse_with_gemini_text(ocr_text)
            return await parse_with_gemini_vision(image_bytes, media_type)
        elif provider == "claude-cli":
            if use_text:
                return await parse_with_claude_cli_text(ocr_text)
            return await parse_with_claude_cli_vision(image_bytes, media_type)
        else:
            return {"error": f"Unknown AI provider: {provider}", "total": 0}
    except Exception as e:
        return {"error": f"AI parsing failed: {str(e)}", "total": 0}


async def parse_with_claude_multi_text(text: str) -> List[Dict[str, Any]]:
    """Send text to Claude for multi-expense parsing."""
    import anthropic
    client = anthropic.Anthropic(api_key=settings.anthropic_api_key)
    response = client.messages.create(
        model="claude-haiku-4-5-20251001",
        max_tokens=2048,
        system=SYSTEM_PROMPT_MULTI,
        messages=[{"role": "user", "content": f"Parse these expenses:\n\n{text}"}],
    )
    return _extract_json_list(response.content[0].text)


async def parse_with_gemini_multi_text(text: str) -> List[Dict[str, Any]]:
    """Send text to Gemini for multi-expense parsing."""
    import google.generativeai as genai
    genai.configure(api_key=settings.gemini_api_key)
    model = genai.GenerativeModel("gemini-2.0-flash")
    response = model.generate_content(
        f"{SYSTEM_PROMPT_MULTI}\n\nParse these expenses:\n\n{text}"
    )
    return _extract_json_list(response.text)


async def parse_with_claude_cli_multi_text(text: str) -> List[Dict[str, Any]]:
    """Call claude CLI via host bridge for multi-expense parsing."""
    import httpx

    prompt = f"{SYSTEM_PROMPT_MULTI}\n\nParse these expenses:\n\n{text}"

    try:
        async with httpx.AsyncClient(timeout=90.0) as client:
            response = await client.post(
                f"{settings.claude_bridge_url}/parse",
                json={"prompt": prompt}
            )
            response.raise_for_status()
            data = response.json()
            return _extract_json_list(data["result"])
    except Exception as e:
        return [{"error": f"Bridge error: {str(e)}"}]


async def parse_receipt_multi(text: str) -> List[Dict[str, Any]]:
    """Parse multiple expenses from natural language text.

    Returns a list of expense dicts, each with a 'missing_fields' key listing required fields that are null.
    """
    provider = settings.ai_provider

    try:
        if provider == "claude":
            return await parse_with_claude_multi_text(text)
        elif provider == "gemini":
            return await parse_with_gemini_multi_text(text)
        elif provider == "claude-cli":
            return await parse_with_claude_cli_multi_text(text)
        else:
            return [{"error": f"Unknown AI provider: {provider}"}]
    except Exception as e:
        return [{"error": f"AI parsing failed: {str(e)}"}]
