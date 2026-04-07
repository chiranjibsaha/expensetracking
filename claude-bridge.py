"""
claude-bridge.py — Host-side HTTP bridge that exposes the `claude` CLI to the Dockerized backend.
Listens on 0.0.0.0:5001.
"""

import os
import base64
import tempfile
import subprocess
from flask import Flask, request, jsonify

app = Flask(__name__)

TEXT_PROMPT_TEMPLATE = """\
You are a receipt and expense document parser. You will receive OCR-extracted text from a receipt, invoice, ticket, or expense document. The text preserves spatial layout from the original document. Extract structured data and return ONLY valid JSON.

Rules:
- Date: "YYYY-MM-DD". Time: "HH:MM" (24h). Amounts: numbers only (42.99 not "$42.99").
- expense_type: one of "Groceries", "Restaurant", "Travel/Flight", "Travel/Hotel", "Travel/Transport", "Utilities", "Shopping", "Healthcare", "Entertainment", "Subscriptions", "Other"
- If a field cannot be determined from the text, use null.
- Use spatial layout cues (columns, alignment) to match items with their prices.

Return this JSON:
{{"date": "YYYY-MM-DD", "time": "HH:MM or null", "vendor": "business name", "expense_type": "category", "items": [{{"name": "str", "quantity": null, "price": null}}], "subtotal": null, "tax": null, "tip": null, "total": 0, "currency": "USD", "notes": "..."}}

If the text is unreadable or not a receipt: {{"error": "Unable to parse", "total": 0}}

Parse this receipt text:

{ocr_text}"""

VISION_PROMPT = """\
You are a receipt and expense document parser. Extract data from the receipt image and return ONLY valid JSON.

Rules:
- Date: "YYYY-MM-DD". Time: "HH:MM" (24h). Amounts: numbers only (42.99 not "$42.99").
- expense_type: one of "Groceries", "Restaurant", "Travel/Flight", "Travel/Hotel", "Travel/Transport", "Utilities", "Shopping", "Healthcare", "Entertainment", "Subscriptions", "Other"

Return this JSON:
{"date": "YYYY-MM-DD", "time": "HH:MM or null", "vendor": "business name", "expense_type": "category", "items": [{"name": "str", "quantity": null, "price": null}], "subtotal": null, "tax": null, "tip": null, "total": 0, "currency": "USD", "notes": "..."}

If not a receipt: {"error": "Unable to parse", "total": 0}

Parse this receipt."""

MULTI_TEXT_PROMPT = """\
You are a multi-expense parser. You will receive a natural language description containing ONE OR MORE expenses. Extract ALL expenses and return ONLY valid JSON array.

Rules:
- For EACH expense: extract date ("YYYY-MM-DD"), time ("HH:MM" or null), vendor, expense_type (one of: Groceries, Restaurant, Travel/Flight, Travel/Hotel, Travel/Transport, Utilities, Shopping, Healthcare, Entertainment, Subscriptions, Other), expense_by (Chiranjib, Anurima, or Family), amount (number only), tax, tip, items (array), notes.
- If person is mentioned (e.g. "Anurima spent $45"), that person is the expense_by.
- If no person mentioned, use "Family".
- Date: infer from context. If relative ("today", "yesterday", "week before"), calculate as YYYY-MM-DD from today's date (TODAY = 2026-04-06).
- If a field cannot be determined: use null. NEVER omit the field.
- amount and expense_type are REQUIRED. If you cannot determine them, still include the expense with amount=null and expense_type="Other".

Return this JSON array:
[
  {{"date": "YYYY-MM-DD", "time": null, "vendor": "...", "expense_type": "...", "expense_by": "...", "amount": num, "tax": null, "tip": null, "items": [], "notes": null}},
  {{"date": "YYYY-MM-DD", "time": null, "vendor": "...", "expense_type": "...", "expense_by": "...", "amount": num, "tax": null, "tip": null, "items": [], "notes": null}}
]

If the text is unreadable or contains no expenses: [{{"error": "Unable to parse"}}]

Parse these expenses:

{{text}}"""


def run_claude(cmd_args, timeout=60):
    """Run the claude CLI and return stdout. Raises RuntimeError on failure."""
    try:
        result = subprocess.run(
            cmd_args,
            capture_output=True,
            text=True,
            timeout=timeout,
        )
    except FileNotFoundError:
        raise RuntimeError("claude CLI not found — is it installed and on PATH?")
    except subprocess.TimeoutExpired:
        raise RuntimeError("claude CLI timed out after %ds" % timeout)

    if result.returncode != 0:
        detail = result.stderr.strip() or "non-zero exit code %d" % result.returncode
        raise RuntimeError("claude CLI failed: %s" % detail)

    return result.stdout.strip()


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "provider": "claude-cli"})


@app.route("/parse", methods=["POST"])
def parse():
    body = request.get_json(silent=True)
    if not body:
        return jsonify({"error": "Invalid or missing JSON body"}), 400

    mode = body.get("mode", "text")

    try:
        if mode == "text":
            ocr_text = body.get("text", "")
            if not ocr_text:
                return jsonify({"error": "Missing 'text' field for text mode"}), 400
            prompt = TEXT_PROMPT_TEMPLATE.format(ocr_text=ocr_text)
            output = run_claude(["claude", "-p", prompt])
            return jsonify({"result": output})

        elif mode == "text-multi":
            text = body.get("text", "")
            if not text:
                return jsonify({"error": "Missing 'text' field for text-multi mode"}), 400
            prompt = MULTI_TEXT_PROMPT.format(text=text)
            output = run_claude(["claude", "-p", prompt])
            return jsonify({"result": output})

        elif mode == "vision":
            image_b64 = body.get("image_b64", "")
            media_type = body.get("media_type", "image/jpeg")
            if not image_b64:
                return jsonify({"error": "Missing 'image_b64' field for vision mode"}), 400

            # Pick a sensible extension from the media type
            ext_map = {
                "image/jpeg": ".jpg",
                "image/png": ".png",
                "image/gif": ".gif",
                "image/webp": ".webp",
            }
            ext = ext_map.get(media_type, ".jpg")

            with tempfile.NamedTemporaryFile(suffix=ext, delete=False) as tmp:
                tmp.write(base64.b64decode(image_b64))
                tmp_path = tmp.name

            try:
                output = run_claude(["claude", "-p", VISION_PROMPT, tmp_path])
            finally:
                try:
                    os.unlink(tmp_path)
                except OSError:
                    pass

            return jsonify({"result": output})

        else:
            return jsonify({"error": "Unknown mode '%s'. Use 'text', 'text-multi', or 'vision'." % mode}), 400

    except RuntimeError as exc:
        return jsonify({"error": str(exc)}), 503


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5001, debug=False)
