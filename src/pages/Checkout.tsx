import { Fragment, useMemo, useState, type FormEvent } from 'react';
import { openingHoursFor, openingHoursLabel } from '../../lib/opening-hours.js';
import { Link, useNavigate } from 'react-router-dom';
import { useShop, useCartLines, useText } from '../store/ShopContext';
import type { Fulfillment } from '../types';
import { packagingName } from '../data/packaging';
import { CartQuantity } from '../components/CartQuantity';
import {
  addDays,
  closureFor,
  longDate,
  money,
  toISODate,
  WEEKDAYS_SHORT,
  MONTHS,
} from '../utils';

export function Checkout() {
  const { state, createReservation, removeFromCart, setQty } = useShop();
  const t = useText();
  const lines = useCartLines();
  const navigate = useNavigate();

  const [date, setDate] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [fulfillment, setFulfillment] = useState<Fulfillment>('pickup');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // La consegna compare solo se il titolare l'ha accesa dalla dashboard.
  const delivery = state.options.homeDelivery;
  const mode: Fulfillment = delivery ? fulfillment : 'pickup';

  const days = useMemo(
    () =>
      Array.from({ length: 21 }, (_, index) => {
        const current = addDays(new Date(), index);
        const iso = toISODate(current);
        const closure = closureFor(iso, state.closures);
        const opening = openingHoursFor(iso, state.hours, state.closures);
        return {
          iso,
          day: current.getDate(),
          weekday: WEEKDAYS_SHORT[current.getDay()],
          month: `${MONTHS[current.getMonth()]} ${current.getFullYear()}`,
          closed: opening.closed,
          windows: opening.windows,
          closureLabel: closure?.label ?? null,
        };
      }),
    [state.hours, state.closures],
  );

  const subtotal = lines.reduce((sum, line) => sum + line.unitPrice * line.qty, 0);
  const deliveryFee = mode === 'delivery' ? state.options.deliveryFee : 0;
  const total = subtotal + deliveryFee;
  const selectedDay = days.find((day) => day.iso === date && !day.closed);

  // Il ritiro non chiede l'ora: si passa in giornata.
  const emailLooksRight = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
  const addressLooksRight = mode === 'pickup' || address.trim().length >= 5;
  const issues = {
    date: selectedDay ? '' : 'Scegli un giorno disponibile nel calendario.',
    name: name.trim().length > 1 ? '' : 'Inserisci nome e cognome, ad esempio Marta Caruso.',
    phone: phone.replace(/\D/g, '').length >= 6 ? '' : 'Inserisci un numero di telefono con almeno 6 cifre.',
    email: emailLooksRight ? '' : 'Inserisci un indirizzo email valido, ad esempio nome@esempio.it.',
    address: addressLooksRight ? '' : 'Inserisci la via e il numero civico, ad esempio Via Roma 12.',
  };
  const firstIssue = Object.entries(issues).find(([, message]) => message)?.[0];
  const fieldError = (field: keyof typeof issues) => submitted ? issues[field] : '';

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitted(true);
    if (firstIssue || !selectedDay) {
      setError('');
      const field = event.currentTarget.querySelector<HTMLElement>(`#checkout-${firstIssue}`);
      window.requestAnimationFrame(() => field?.focus());
      return;
    }

    setSubmitting(true);
    const reservation = await createReservation({
      name,
      phone,
      email,
      date: selectedDay.iso,
      fulfillment: mode,
      address:
        mode === 'delivery'
          ? [address.trim(), city.trim()].filter(Boolean).join(', ')
          : '',
    });
    setSubmitting(false);
    if (!reservation) {
      setError('Il giorno scelto non è più disponibile. Scegli un altro giorno.');
      return;
    }
    navigate(`/prenotazione/${reservation.id}`);
  };

  if (lines.length === 0) {
    return (
      <section className="checkout checkout--empty">
        <div className="empty-card">
          <span className="empty-card__icon" aria-hidden="true">
            🧺
          </span>
          <p className="kicker">Checkout</p>
          <h1>Il carrello è vuoto</h1>
          <p>Aggiungi qualche dolce dal catalogo per poter prenotare il tuo ordine.</p>
          <div className="empty-card__actions">
            <Link className="btn btn--primary" to="/">
              Sfoglia la vetrina
            </Link>
            <Link className="btn btn--ghost btn--ghost-dark" to="/bancone">
              Apri il bancone
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="checkout">
      <header className="checkout__head">
        <Link to="/" className="back">
          ← Torna alla home
        </Link>
        <p className="kicker">Ultimo passo</p>
        <h1 className="checkout__title">
          {delivery ? t('checkout.titleDelivery') : t('checkout.title')}
        </h1>
        <p className="checkout__lede">
          {delivery ? t('checkout.ledeDelivery') : t('checkout.lede')}
        </p>
      </header>

      <form className="checkout__grid" onSubmit={submit} noValidate>
        <div className="checkout__col">
          <section className="panel">
            <header className="panel__head">
              <span className="panel__step">01</span>
              <div>
                <h2>{mode === 'delivery' ? t('checkout.dayDelivery') : t('checkout.day')} <span className="field-required" aria-hidden="true">*</span></h2>
                <p>I giorni contrassegnati con «Chiuso» e un asterisco non sono prenotabili.</p>
              </div>
            </header>

            {delivery && (
              <div className="modes" role="radiogroup" aria-label="Come ricevi l’ordine">
                <button
                  type="button"
                  role="radio"
                  aria-checked={mode === 'pickup'}
                  className={`mode ${mode === 'pickup' ? 'is-selected' : ''}`}
                  onClick={() => {
                    setFulfillment('pickup');
                    setError('');
                  }}
                >
                  <strong>Ritiro in pasticceria</strong>
                  <span>Nessun costo · paghi al ritiro</span>
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={mode === 'delivery'}
                  className={`mode ${mode === 'delivery' ? 'is-selected' : ''}`}
                  onClick={() => {
                    setFulfillment('delivery');
                    setError('');
                  }}
                >
                  <strong>Consegna a casa</strong>
                  <span>
                    {state.options.deliveryFee > 0
                      ? `+ ${money(state.options.deliveryFee)} di spedizione`
                      : 'Spedizione gratuita'}
                  </span>
                </button>
              </div>
            )}

            <div
              id="checkout-date"
              className="days"
              role="group"
              tabIndex={-1}
              aria-label="Giorno della prenotazione, obbligatorio"
              aria-invalid={Boolean(fieldError('date'))}
              aria-describedby={fieldError('date') ? 'checkout-date-error' : undefined}
            >
              {days.map((day, index) => (
                <Fragment key={day.iso}>
                  {(index === 0 || day.month !== days[index - 1].month) && (
                    <h3 className="days__month">{day.month}</h3>
                  )}
                <button
                  type="button"
                  className={`day ${!day.closed && date === day.iso ? 'is-selected' : ''} ${
                    day.closed ? 'is-disabled' : ''
                  }`}
                  disabled={day.closed}
                  aria-pressed={!day.closed && date === day.iso}
                  aria-label={`${longDate(day.iso)}: ${day.closed ? 'Chiuso' : openingHoursLabel(day)}`}
                  onClick={() => {
                    setDate(day.iso);
                    setError('');
                  }}
                  title={day.closed ? (day.closureLabel ?? 'Chiuso') : longDate(day.iso)}
                >
                  <span className="day__weekday">{day.weekday}</span>
                  <span className="day__num">{day.day}</span>
                  <span className="day__hours">
                    {day.closed ? <span>Chiuso <span className="field-required" aria-hidden="true">*</span></span> : day.windows.map(({ from, to }) => (
                      <span key={`${from}-${to}`}>{from}–{to}</span>
                    ))}
                  </span>
                </button>
                </Fragment>
              ))}
            </div>
            {fieldError('date') && <p className="checkout__field-error" id="checkout-date-error">{issues.date}</p>}

            {mode === 'delivery' && (
              <div className="field-row modes__address">
                <label className="field">
                  <span>Indirizzo di consegna</span>
                  <input
                    type="text"
                    id="checkout-address"
                    aria-invalid={Boolean(fieldError('address'))}
                    aria-describedby={fieldError('address') ? 'checkout-address-error' : undefined}
                    value={address}
                    onChange={(event) => {
                      setAddress(event.target.value);
                      setError('');
                    }}
                    placeholder="Es. Via Roma 12"
                    autoComplete="street-address"
                  />
                  {fieldError('address') && <small className="checkout__field-error" id="checkout-address-error">{issues.address}</small>}
                </label>
                <label className="field">
                  <span>Città e CAP</span>
                  <input
                    type="text"
                    value={city}
                    onChange={(event) => {
                      setCity(event.target.value);
                      setError('');
                    }}
                    placeholder="Es. Sulmona 67039"
                    autoComplete="address-level2"
                  />
                </label>
              </div>
            )}
          </section>

          <section className="panel">
            <header className="panel__head">
              <span className="panel__step">02</span>
              <div>
                <h2>{t('checkout.data')}</h2>
                <p>Servono in pasticceria per riconoscere il tuo ordine.</p>
              </div>
            </header>
            <div className="field-row">
              <label className="field">
                <span>Nome e cognome <span className="field-required" aria-hidden="true">*</span></span>
                <input
                  type="text"
                  id="checkout-name"
                  aria-invalid={Boolean(fieldError('name'))}
                  aria-describedby={fieldError('name') ? 'checkout-name-error' : undefined}
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    setError('');
                  }}
                  placeholder="Es. Marta Caruso"
                  autoComplete="name"
                  required
                />
                {fieldError('name') && <small className="checkout__field-error" id="checkout-name-error">{issues.name}</small>}
              </label>
              <label className="field">
                <span>Telefono <span className="field-required" aria-hidden="true">*</span></span>
                <input
                  type="tel"
                  id="checkout-phone"
                  aria-invalid={Boolean(fieldError('phone'))}
                  aria-describedby={fieldError('phone') ? 'checkout-phone-error' : undefined}
                  value={phone}
                  onChange={(event) => {
                    setPhone(event.target.value);
                    setError('');
                  }}
                  placeholder="Es. 333 1234567"
                  autoComplete="tel"
                  required
                />
                {fieldError('phone') && <small className="checkout__field-error" id="checkout-phone-error">{issues.phone}</small>}
              </label>
            </div>

            <label className="field">
              <span>Email (obbligatoria) <span className="field-required" aria-hidden="true">*</span></span>
              <input
                type="email"
                id="checkout-email"
                aria-invalid={Boolean(fieldError('email'))}
                aria-describedby={fieldError('email') ? 'checkout-email-error checkout-email-note' : 'checkout-email-note'}
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError('');
                }}
                placeholder="Es. marta@email.it"
                autoComplete="email"
                required
              />
              {fieldError('email') && <small className="checkout__field-error" id="checkout-email-error">{issues.email}</small>}
              <em className="field-note" id="checkout-email-note">
                Riceverai a questo indirizzo la conferma del tuo ordine.
              </em>
            </label>
          </section>
        </div>

        <aside className="summary">
          <h2>{t('checkout.summary')}</h2>
          <ul className="summary__items">
            {lines.map(({ id, product, qty, packagingId, unitPrice }) => {
              const pack =
                product.location === 'vetrina'
                  ? packagingName(state.packaging, packagingId)
                  : undefined;
              const packPrice = unitPrice - product.price;
              return (
                <li key={id}>
                  <span className="summary__name">
                    {product.name}
                    <em>{product.unit}</em>
                    {pack && (
                      <span className="summary__pack">
                        Confezione: {pack}
                        {packPrice > 0 ? ` · +${money(packPrice)}` : ''}
                      </span>
                    )}
                  </span>
                  <strong>{money(unitPrice * qty)}</strong>
                  <div className="summary__line-actions">
                    <CartQuantity
                      label={pack ? `${product.name}, ${pack}` : product.name}
                      quantity={qty}
                      onChange={(quantity) => setQty(id, quantity)}
                    />
                    <button
                      type="button"
                      className="cart-line__remove"
                      aria-label={`Rimuovi ${product.name}${pack ? `, ${pack}` : ''} dal carrello`}
                      onClick={() => removeFromCart(id)}
                    >
                      Rimuovi
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          <Link to="/#panettoni" className="btn btn--ghost btn--ghost-dark btn--block summary__back">
            Aggiungi altri panettoni
          </Link>

          <div className="summary__rows">
            <div>
              <span>Subtotale</span>
              <span>{money(subtotal)}</span>
            </div>
            {deliveryFee > 0 && (
              <div>
                <span>Spedizione</span>
                <span>{money(deliveryFee)}</span>
              </div>
            )}
          </div>

          <div className="summary__total">
            <span>Totale</span>
            <strong>{money(total)}</strong>
          </div>

          <div className={selectedDay ? 'summary__pickup is-selected' : 'summary__pickup'} aria-live="polite">
            <span className="summary__pickup-label">
              {mode === 'delivery' ? 'Consegna' : 'Ritiro'}
            </span>
            <strong>{selectedDay ? longDate(selectedDay.iso) : 'Giorno da scegliere'}</strong>
            {mode === 'pickup' && selectedDay && <span>{openingHoursLabel(selectedDay)}</span>}
            {mode === 'delivery' && address.trim() && (
              <span>{[address.trim(), city.trim()].filter(Boolean).join(', ')}</span>
            )}
          </div>

          <div className="pay">
            <p className="pay__title">Come paghi</p>
            <div className="pay__card">
              <span className="pay__icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <rect
                    x="3"
                    y="6"
                    width="18"
                    height="12"
                    rx="2.5"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  <path d="M3 10.5h18" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M6.5 15h3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </span>
              <span className="pay__body">
                <strong>{mode === 'delivery' ? 'Paghi alla consegna' : 'Paghi al ritiro'}</strong>
                <em>
                  {mode === 'delivery'
                    ? 'In contanti o con carta, quando arriva l’ordine'
                    : 'In contanti o con carta, in cassa'}
                </em>
              </span>
            </div>
          </div>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          {submitted && firstIssue && (
            <p className="form-error" role="alert">Controlla i campi evidenziati e correggili per confermare l’ordine.</p>
          )}

          <button type="submit" className="btn btn--primary btn--block" disabled={submitting}>
            {t('checkout.submit')}
          </button>
          <p className="summary__note">{t('checkout.note')}</p>
        </aside>
      </form>
    </section>
  );
}
