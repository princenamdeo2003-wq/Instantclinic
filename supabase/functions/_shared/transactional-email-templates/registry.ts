/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'
import { template as tokenHeadsUp } from './token-heads-up.tsx'
import { template as tokenYourTurn } from './token-your-turn.tsx'
import { template as welcomeSignup } from './welcome-signup.tsx'

export interface TemplateEntry {
  component: (props: any) => React.ReactElement
  subject: string | ((data: any) => string)
  displayName?: string
  previewData?: Record<string, any>
  to?: string
}

export const TEMPLATES: Record<string, TemplateEntry> = {
  'token-heads-up': tokenHeadsUp,
  'token-your-turn': tokenYourTurn,
  'welcome-signup': welcomeSignup,
}
