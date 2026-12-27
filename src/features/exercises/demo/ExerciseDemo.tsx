import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useReducedMotion } from 'motion/react'
import type { Exercise } from '../../../domain/models'
import { isExerciseSelectable } from '../../../catalog/selectionPolicy'
import { PRIMARY_WEIGHT_THRESHOLD } from '../../../engines/shared/muscleContribution'
import { useI18n } from '../../../i18n/I18nContext'
import { muscleLabel } from '../../../i18n/enumLabels'
import type { AnatomyBody } from '../../progress/muscleMapData'
import type { mountDemo, Playback } from './scene'
import styles from './ExerciseDemo.module.css'

function preferredBody(): AnatomyBody {
  try { if (sessionStorage.getItem('velocity.map.body') === 'female') return 'female' } catch { /* private browsing */ }
  return 'male'
}

export function ExerciseDemo({exercise,children}:{exercise:Exercise,children:ReactNode}) {
  const {t} = useI18n()
  const reduced = useReducedMotion()
  const [enabled,setEnabled] = useState(true)
  const [failed,setFailed] = useState(false)
  const [ready,setReady] = useState(false)
  const [state,setState] = useState<Playback>(()=>({body:preferredBody(),xray:false,playing:!reduced,slow:false}))
  const scene = useRef<ReturnType<typeof mountDemo> | null>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const timeline = useRef<HTMLInputElement>(null)
  const latest = useRef(state)
  const supported = exercise.source === 'catalog' && isExerciseSelectable(exercise)
  const active = enabled && supported && !failed && typeof WebGL2RenderingContext !== 'undefined'

  useEffect(() => {
    if (reduced) setState(value=>({...value,playing:false}))
  },[reduced])
  useEffect(() => {
    latest.current = state
    scene.current?.set(state)
  },[state])
  useEffect(() => {
    if (!active) return
    let closed = false
    const fallback = () => { if (!closed) setFailed(true) }
    void import('./scene').then(({mountDemo}) => {
      if (closed || !canvas.current || !timeline.current) return
      scene.current = mountDemo(canvas.current,timeline.current,exercise,latest.current,fallback)
      setReady(true)
    }).catch(fallback)
    return () => {
      closed = true
      scene.current?.dispose()
      scene.current = null
    }
  },[active,exercise])

  if (!supported) return children
  const unavailable = failed || typeof WebGL2RenderingContext === 'undefined'
  const {body,xray,playing,slow} = state
  return (
    <div className={styles.wrap}>
      <div className={styles.tabs} role="group" aria-label={t('exerciseDetail.frameGroupAriaLabel')}>
        <button type="button" disabled={unavailable} aria-pressed={active} onClick={()=>setEnabled(true)}>
          {t('exerciseDetail.demo')}
        </button>
        <button type="button" aria-pressed={!active} onClick={()=>{ setEnabled(false); setReady(false) }}>
          {t('exerciseDetail.illustration')}
        </button>
      </div>
      {unavailable && <p role="status" className={styles.hint}>{t('exerciseDetail.noDemo')}</p>}
      {!active ? children : <>
        <div className={styles.viewer} data-body={body} data-xray={xray}>
          <div className={styles.options}>
            <div role="group" aria-label={t('muscleMap.bodyLabel')}>
              {(['male','female'] as const).map(value => (
                <button key={value} type="button" aria-pressed={value===body} onClick={()=>{
                  setState({...state,body:value})
                  try { sessionStorage.setItem('velocity.map.body',value) } catch { /* optional */ }
                }}>{t(value==='male'?'muscleMap.maleHalf':'muscleMap.femaleHalf')}</button>
              ))}
            </div>
            <button type="button" aria-pressed={xray} onClick={()=>setState({...state,xray:!xray})}>{t('muscleMap.xray')}</button>
          </div>
          <canvas ref={canvas} tabIndex={0} aria-label={t('exerciseDetail.orbit',{name:exercise.name})} />
          {!ready && <span className={styles.loading} role="status">{t('muscleMap.loading')}</span>}
          <span className={styles.rotate} aria-hidden="true">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.65"><path d="M7 15C-1 13 1 7 12 7s13 7 2 9m3-4-4 4 4 3"/></svg>
            {t('exerciseDetail.rotate')}
          </span>
          <div className={styles.transport}>
            <button type="button" aria-label={t(playing?'exerciseDetail.pause':'exerciseDetail.play')} disabled={!ready}
              onClick={()=>setState({...state,playing:!playing})}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d={playing?'M5 3h5v18H5zM14 3h5v18h-5z':'M6 2l16 10L6 22z'}/>
              </svg>
            </button>
            <button type="button" aria-label={t('exerciseDetail.replay')} disabled={!ready} onClick={()=>{
              scene.current?.seek(0)
              setState({...state,playing:true})
            }}>
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>
              </svg>
            </button>
            <input ref={timeline} type="range" min="0" max="1000" defaultValue="0" aria-label={t('exerciseDetail.timeline')}
              disabled={!ready} onInput={event=>{
                setState({...state,playing:false})
                scene.current?.seek(event.currentTarget.valueAsNumber/1000)
              }}/>
            <button type="button" aria-label={t('exerciseDetail.slow')} aria-pressed={slow}
              onClick={()=>setState({...state,slow:!slow})}>{slow?'0.5×':'1×'}</button>
          </div>
        </div>
        <div className={styles.legend}>
          {[true,false].map(primary=>{
            const targets = exercise.muscles.filter(m=>(m.weight>=PRIMARY_WEIGHT_THRESHOLD)===primary)
            return targets.length>0 && <div key={String(primary)} data-primary={primary}>
              <strong>{t(primary?'exerciseDetail.mainMuscle':'exerciseDetail.assistMuscle')}</strong>
              <span>{targets.map(m=>muscleLabel(t,m.muscleId)).join(', ')}</span>
            </div>
          })}
        </div>
      </>}
    </div>
  )
}
