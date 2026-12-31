"""Phone numbers that survive spreadsheets.

Excel turns a long number into "2.33241E+11", drops a leading 0 and may add ".0". Numbers without a
country code are taken to be Ghanaian, where the event is."""
import re
from decimal import Decimal

DEFAULT_COUNTRY = '233'
_SCIENTIFIC = re.compile(r'^(\d)(?:[.,](\d+))?[eE]\+?(\d{1,2})$')


def normalise_phone(value):
    """Returns (number, readable). A good number comes back as "+<country><number>".

    readable is False when the digits cannot be trusted; the number is then empty rather than wrong."""
    text = str(value or '').strip().lstrip("'").strip()
    if not text:
        return '', True
    scientific = _SCIENTIFIC.match(text)
    if scientific:
        whole, fraction, exponent = scientific.group(1), scientific.group(2) or '', int(scientific.group(3))
        if len(fraction) < exponent:  # Excel rounded it: the last digits are gone for good
            return '', False
        text = str(int(Decimal(f'{whole}.{fraction}E{exponent}')))
    text = re.sub(r'[.,]0+$', '', text)
    if not re.fullmatch(r'\+?[\d\s\-().]+', text):
        return '', False
    international = text.startswith('+')
    digits = re.sub(r'\D', '', text.replace('(0)', ''))
    if not international:
        if digits.startswith('00'):
            digits = digits[2:]
        elif digits.startswith('0') and len(digits) == 10:
            digits = DEFAULT_COUNTRY + digits[1:]
        elif len(digits) == 9:  # the leading 0 was dropped
            digits = DEFAULT_COUNTRY + digits
    if digits.startswith(DEFAULT_COUNTRY + '0') and len(digits) == 13:  # "+233 024 ..."
        digits = DEFAULT_COUNTRY + digits[4:]
    if not 8 <= len(digits) <= 15 or digits.startswith('0'):
        return '', False
    return f'+{digits}', True


def spreadsheet_phone(value):
    """For CSV downloads: the spaces make Excel keep it as text, "+" and every digit included.
    A value that cannot be read is shown as it was typed."""
    number, readable = normalise_phone(value)
    if not number or not readable:
        return str(value or '')
    digits = number[1:]
    if digits.startswith(DEFAULT_COUNTRY) and len(digits) == 12:
        return f'+{digits[:3]} {digits[3:5]} {digits[5:8]} {digits[8:]}'
    return f'+{digits[:3]} {digits[3:]}'
