"""CSV downloads for staff. Cells that a spreadsheet could run as a formula are neutralised,
because applicants type most of these values themselves."""
import csv
import re

from django.http import HttpResponse
from rest_framework.exceptions import ValidationError

_FORMULA_START = ('=', '+', '-', '@', '\t', '\r')
# Phone numbers start with "+" or a digit and hold nothing a spreadsheet can run.
_PLAIN_NUMBER = re.compile(r'^\+?[0-9][0-9 ()\-]*$')


def safe_cell(value):
    text = '' if value is None else str(value)
    if text.startswith(_FORMULA_START) and not _PLAIN_NUMBER.match(text):
        return "'" + text
    return text


def requested_status(request, choices, default):
    """The ?status= filter, checked against the model's choices, or "all". Defaults to `default`."""
    value = request.query_params.get('status', default)
    if value != 'all' and value not in dict(choices):
        raise ValidationError({'status': ['Unknown status.']})
    return value


def csv_response(filename, header, rows):
    response = HttpResponse(content_type='text/csv; charset=utf-8')
    response['Content-Disposition'] = f'attachment; filename="{filename}"'
    response['Cache-Control'] = 'no-store'
    response.write('\ufeff')  # lets Excel read names with accents
    writer = csv.writer(response)
    writer.writerow(header)
    for row in rows:
        writer.writerow([safe_cell(cell) for cell in row])
    return response
