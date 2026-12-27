import { Outlet } from 'react-router'
import { GraduationCap, MessageCircleQuestionMark, Scale, Swords } from 'lucide-react'
import { useI18n } from '../../i18n/I18nContext.jsx'
import NeonTabs from '../../components/NeonTabs.jsx'
import './guides.css'

export { default as PlanPage } from './PlanPage.jsx'
export { default as AskPage } from './AskPage.jsx'
export { default as AiMetaPage } from './AiMetaPage.jsx'
export { default as AiModelPage } from './AiModelPage.jsx'

export function GuidesLayout() {
  const { t } = useI18n()
  const tabs = [
    { to: '/guides/plan', label: t('guides.tab.plan'), icon: Swords },
    { to: '/guides/ask', label: t('guides.tab.ask'), icon: MessageCircleQuestionMark },
    { to: '/guides/meta', label: t('guides.tab.meta'), icon: Scale },
    { to: '/guides/model', label: t('guides.tab.model'), icon: GraduationCap },
  ]
  return (
    <>
      <NeonTabs items={tabs} label={t('guides.tabsLabel')} />
      <Outlet />
    </>
  )
}
