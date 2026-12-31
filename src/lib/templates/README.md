# Templates Directory

Place your `.docx` template files here.

## Certificación de Ingresos Template

The template `certificacion-ingresos.docx` should contain the following placeholders:

### Client placeholders:
- `{client_name}` — Full name
- `{client_document}` — Document ID (Cédula/RIF)
- `{client_nationality}` — Nationality
- `{client_profession}` — Profession
- `{client_role}` — Role/Position
- `{client_company}` — Company name
- `{client_address}` — Address
- `{client_phone}` — Phone

### Report placeholders:
- `{period_start}` — Period start date
- `{period_end}` — Period end date
- `{target_entity}` — Target entity
- `{issue_city}` — City of issuance
- `{issue_date}` — Date of issuance
- `{bcv_rate}` — BCV exchange rate

### Income items (loop):
```
{#income_items}
{index}. {description} — Bs. {amount_bs} (USD {amount_usd})
{/income_items}
```

### Totals:
- `{total_bs}` — Total in Bolívares
- `{total_usd}` — Total in USD

### Accountant:
- `{accountant_name}` — Accountant name
- `{accountant_cpc}` — CPC number
- `{accountant_address}` — Address
- `{accountant_phone}` — Phone
- `{accountant_email}` — Email
