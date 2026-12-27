import { Suspense, useEffect, useRef } from 'react'
import { LazyMotion, domLayout, MotionConfig, m } from 'motion/react'
import { CalendarDays, Dumbbell, BookOpen, ChartNoAxesColumn, Settings2 } from 'lucide'
import { MorphIcon } from 'morphicons/react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useI18n } from '../../i18n/I18nContext'
import { ImageDevelopmentNotice } from '../../catalog/ImageDevelopmentNotice'
import { PwaStatus } from './PwaStatus'
import styles from './AppShell.module.css'

const routes = ['today', 'workout', 'exercises', 'progress', 'settings'] as const
const icons = {
  today: CalendarDays,
  workout: Dumbbell,
  exercises: BookOpen,
  progress: ChartNoAxesColumn,
  settings: Settings2,
}

export function AppShell() {
  return (
    <LazyMotion features={domLayout}>
      <MotionConfig reducedMotion="user" transition={{ duration: 0.28, ease: [0.2, 0.78, 0.22, 1] }}>
        <Workspace />
      </MotionConfig>
    </LazyMotion>
  )
}

function Workspace() {
  const { t } = useI18n()
  const { pathname } = useLocation()
  const route = routes.find((key) => pathname.split('/')[1] === key) ?? 'today'
  const previousPath = useRef(pathname)
  const main = useRef<HTMLElement>(null)
  useEffect(() => {
    if (previousPath.current === pathname) return
    previousPath.current = pathname
    window.scrollTo(0, 0)
    main.current?.focus({ preventScroll: true })
  }, [pathname])

  return (
    <div className={styles.shell} data-route={route}>
      <button className={styles.skip} onClick={() => main.current?.focus()}>
        {t('journal.skip')}
      </button>
      <header className={styles.identity}>
        <strong className={styles.brand} aria-label={t('app.name')}>
          <i aria-hidden="true" />
          Energy Fit
        </strong>
      </header>
      <m.nav layoutRoot className={styles.nav} aria-label={t('nav.primary')}>
        {routes.map((key) => (
          <NavLink key={key} to={`/${key}`} className={({ isActive }) => (isActive ? styles.active : undefined)}>
            {key === route && <m.span aria-hidden="true" className={styles.marker} layoutId="selected-tab" />}
            <span className={styles.icon} aria-hidden="true">
              <MorphIcon icon={icons[key]} reducedMotion="user" strokeWidth={route === key ? 2.3 : 1.8} size={22} />
            </span>
            <span className={styles.label}>{t(`nav.${key}`)}</span>
          </NavLink>
        ))}
        <div className={styles.device} aria-hidden="true">
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="5.5" y="2.5" width="9" height="15" rx="2.3" />
            <path d="M8.6 14.8h2.8" />
          </svg>
          <span>{t('journal.device')}</span>
        </div>
      </m.nav>
      <div className={styles.workspace}>
        <PwaStatus workoutPage={route === 'workout'} />
        <main ref={main} tabIndex={-1} className={styles.main}>
          <Suspense
            fallback={
              <p className={styles.loading} role="status">
                {t('app.loading')}
              </p>
            }
          >
            <Outlet />
          </Suspense>
        </main>
        {route !== 'exercises' && (
          <div className={styles.imageNotice}>
            <ImageDevelopmentNotice />
          </div>
        )}
      </div>
    </div>
  )
}
