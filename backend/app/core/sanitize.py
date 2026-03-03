import bleach

ALLOWED_TAGS = ["p", "br", "strong", "em", "u", "a", "ul", "ol", "li", "code", "pre"]
ALLOWED_ATTRS = {"a": ["href", "title"]}


def sanitize_html(text: str) -> str:
    if not text:
        return ""
    return bleach.clean(text, tags=ALLOWED_TAGS, attributes=ALLOWED_ATTRS, strip=True)
