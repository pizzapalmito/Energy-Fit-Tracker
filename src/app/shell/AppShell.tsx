import { Suspense, useEffect, useRef } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useI18n } from '../../i18n/I18nContext'
import { ImageDevelopmentNotice } from '../../catalog/ImageDevelopmentNotice'
import { PwaStatus } from './PwaStatus'
import styles from './AppShell.module.css'

const routes = ['today', 'workout', 'exercises', 'progress', 'settings'] as const
const icons = ['calendar-days', 'bolt', 'squares-2x2', 'chart-bar', 'adjustments-horizontal']

export function AppShell() {
  const { t } = useI18n()
  const { pathname } = useLocation()
  const route = routes.find(key => pathname.split('/')[1] === key) ?? 'today'
  const previousPath = useRef(pathname)
  const main = useRef<HTMLElement>(null)
  useEffect(() => {
    if (previousPath.current === pathname) return
    previousPath.current = pathname
    window.scrollTo(0, 0)
    main.current?.focus({ preventScroll: true })
  }, [pathname])

  return (
    <div className={styles.shell}>
      <button className={styles.skip} onClick={() => main.current?.focus()}>{t('journal.skip')}</button>
      <header className={styles.identity}>
        <span className={styles.watermark} aria-hidden="true" />
        <strong className={styles.brand} aria-label={t('app.name')}>Energy Fit <i>Tracker</i></strong>
        <span className={styles.tagline}>{t('app.tagline')}</span>
      </header>
      <nav className={styles.nav} aria-label={t('nav.primary')}>
        <div className={styles.groupLabel} aria-hidden="true">{t('journal.navigation')}</div>
        {routes.map((key, index) => (
          <NavLink key={key} to={`/${key}`} className={({ isActive }) => isActive ? styles.active : undefined}>
            <span className={styles.icon} aria-hidden="true" style={{ maskImage: `url(${import.meta.env.BASE_URL}icons/ui-${icons[index]}.svg)` }} />
            <span className={styles.label}>{t(`nav.${key}`)}</span>
            <span className={styles.navIndex} aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
          </NavLink>
        ))}
        <div className={styles.device} aria-hidden="true">
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="5.5" y="2.5" width="9" height="15" rx="2.3" /><path d="M8.6 14.8h2.8" /></svg>
          <span>{t('journal.device')}</span>
        </div>
      </nav>
      <div className={styles.workspace}>
        <div className={styles.breadcrumb} aria-hidden="true">
          <span>{t('journal.name')}</span><span className={styles.separator}>/</span><b>{t(`nav.${route}`)}</b>
        </div>
        <PwaStatus />
        <main ref={main} tabIndex={-1} className={styles.main}>
          <Suspense fallback={<p className={styles.loading} role="status">{t('app.loading')}</p>}><Outlet /></Suspense>
        </main>
        {route !== 'exercises' && <div className={styles.imageNotice}><ImageDevelopmentNotice /></div>}
      </div>
    </div>
  )
}
