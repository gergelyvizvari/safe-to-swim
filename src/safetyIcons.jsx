import { AlertTriangle, Check, CircleHelp, ShieldAlert } from 'lucide-react'

// shared/safety.js names its status icon with a platform-neutral key; the web maps it to a Lucide component.
const SAFETY_ICONS = {
  'alert-triangle': AlertTriangle,
  check: Check,
  'circle-help': CircleHelp,
  'shield-alert': ShieldAlert,
}

export function SafetyIcon({ name, ...props }) {
  const Icon = SAFETY_ICONS[name] ?? CircleHelp
  return <Icon {...props} />
}
