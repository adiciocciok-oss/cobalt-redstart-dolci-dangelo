import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useShop, useText } from '../store/ShopContext';
import { hoursSummary, longDate } from '../utils';
import { openingHoursLabel, specialHours } from '../../lib/opening-hours.js';

const holidayHoursEnd = Date.parse('2026-12-28T00:00:00+01:00');
const christmasDates = Object.keys(specialHours).filter((date) => date.startsWith('2026-12-') && date < '2026-12-28');
const newYearDates = ['2026-12-31', '2027-01-01'];
const holidayHours = [
  ...christmasDates.filter((date) => !specialHours[date].closed).map((date) =>
    [longDate(date).replace(/ 2026$/, ''), openingHoursLabel(specialHours[date])],
  ),
  [`${christmasDates.filter((date) => specialHours[date].closed).map((date) => Number(date.slice(-2))).join(', ').replace(/, (?=[^,]+$)/, ' e ')} dicembre`, 'Chiuso'],
];

export function Footer() {
  const { state } = useShop();
  const t = useText();
  const days = hoursSummary(state.hours);
  const [showHolidayHours, setShowHolidayHours] = useState(() => Date.now() < holidayHoursEnd);
  const [showNewYearHours, setShowNewYearHours] = useState(() => Date.now() < Date.parse('2027-01-02T00:00:00+01:00'));

  useEffect(() => {
    let timer: number;
    const update = () => {
      const now = Date.now();
      const newYearEnd = Date.parse('2027-01-02T00:00:00+01:00');
      setShowHolidayHours(now < holidayHoursEnd);
      setShowNewYearHours(now < newYearEnd);
      const remaining = (now < holidayHoursEnd ? holidayHoursEnd : newYearEnd) - now;
      if (remaining > 0) timer = window.setTimeout(update, Math.min(remaining, 2_147_483_647));
    };
    update();
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <footer className="footer">
      <div className="footer__inner">
        <div className="footer__brand">
          <img src="/images/logo-wordmark.png" alt="Dolci D'Angelo" className="footer__logo" />
          <p>{t('footer.text')}</p>
        </div>

        <div className="footer__col">
          <h3>{t('footer.nav')}</h3>
          <Link to="/">Panettoni</Link>
          <Link to="/pasticceria">La pasticceria</Link>
          <Link to="/checkout">Il tuo carrello</Link>
        </div>

        <div className="footer__col footer__col--hours">
          <h3>{t('footer.hours')}</h3>
          <ul>
            {days.map((day) => (
              <li key={day.day}>
                <span>{day.label}</span>
                <span className={day.closed ? 'is-closed' : ''}>
                  {day.closed
                    ? 'Chiuso'
                    : day.windows.map((w) => `${w.from}–${w.to}`).join(' · ')}
                </span>
              </li>
            ))}
          </ul>
          {showHolidayHours && (
            <section className="footer__holiday" aria-labelledby="footer-holiday-title">
              <h4 id="footer-holiday-title"><span aria-hidden="true">✦</span> Orari speciali di Natale</h4>
              <ul>
                {holidayHours.map(([day, hours]) => (
                  <li key={day}>
                    <span>{day}</span><span>· {hours}</span>
                  </li>
                ))}
              </ul>
              <p>Negli altri giorni restano invariati i consueti orari di apertura.</p>
            </section>
          )}
          {showNewYearHours && (
            <section className="footer__holiday" aria-labelledby="footer-new-year-title">
              <h4 id="footer-new-year-title">Orari di Capodanno</h4>
              <ul>
                {newYearDates.map((date) => {
                  const opening = specialHours[date];
                  return (
                    <li key={date}>
                      <span>{longDate(date)}</span>
                      <span>· {opening.closed ? 'Chiuso' : openingHoursLabel(opening)}</span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>

        <div className="footer__col">
          <h3>{t('footer.contacts')}</h3>
          <a href={`tel:${state.contacts.phone.replace(/\s/g, '')}`}>{state.contacts.phone}</a>
          <span>{state.contacts.address}</span>
          <a href="mailto:ordini.dolcidangelo@gmail.com">ordini.dolcidangelo@gmail.com</a>
        </div>
      </div>

      <div className="footer__bottom">
        <span>© {new Date().getFullYear()} Dolci D'Angelo · Sulmona (AQ)</span>
        <span>{t('footer.bottom')}</span>
      </div>
    </footer>
  );
}
