import type { SupportedLocale } from '../../i18n/locale'

interface JournalCopy {
  session: string
  manualTitle: string
  manualDescription: string
  resumeDescription: string
  rename: string
  progress: string
  completed: string
}

export const journalCopy: Record<SupportedLocale, JournalCopy> = {
  en: { session: 'Session log', manualTitle: 'New workout', manualDescription: 'Choose your exercises and log each set as you go.', resumeDescription: 'Pick up where you left off. Your logged sets are saved.', rename: 'Name your workout', progress: 'View progress', completed: 'Completed' },
  es: { session: 'Diario de sesiones', manualTitle: 'Nuevo entrenamiento', manualDescription: 'Elige tus ejercicios y registra cada serie al terminarla.', resumeDescription: 'Continúa donde lo dejaste. Tus series están guardadas.', rename: 'Nombrar la sesión', progress: 'Ver progreso', completed: 'Completado' },
  fr: { session: 'Carnet de séances', manualTitle: 'Nouvelle séance', manualDescription: 'Choisissez vos exercices et notez chaque série au fil de la séance.', resumeDescription: 'Reprenez votre séance. Vos séries ont été enregistrées.', rename: 'Nommer la séance', progress: 'Voir les progrès', completed: 'Terminé' },
  'pt-BR': { session: 'Diário de treino', manualTitle: 'Novo treino', manualDescription: 'Escolha seus exercícios e registre cada série ao terminar.', resumeDescription: 'Continue de onde parou. Suas séries estão salvas.', rename: 'Nomear o treino', progress: 'Ver progresso', completed: 'Concluído' },
}
