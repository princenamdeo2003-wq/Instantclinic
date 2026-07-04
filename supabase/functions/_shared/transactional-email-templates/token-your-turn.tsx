/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'
import { Body, Container, Head, Heading, Html, Preview, Section, Text } from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

interface Props {
  patientName?: string
  doctorName?: string
  yourToken?: number
  clinicName?: string
}

const Email = ({ patientName, doctorName, yourToken, clinicName }: Props) => (
  <Html lang="en">
    <Head />
    <Preview>It's your turn — please head in now</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>It's your turn!</Heading>
        <Text style={text}>Hi {patientName || 'there'},</Text>
        <Text style={text}>
          <strong>Dr. {doctorName || 'your doctor'}</strong> is ready to see you now{clinicName ? ` at ${clinicName}` : ''}.
          Please head to the consultation room.
        </Text>
        <Section style={tokenBox}>
          <Text style={tokenLabel}>Now serving</Text>
          <Text style={tokenNum}>{yourToken ?? '—'}</Text>
          <Text style={tokenSub}>That's you</Text>
        </Section>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: Email,
  subject: (d: Props) => `It's your turn — Dr. ${d.doctorName ?? 'your doctor'} is ready`,
  displayName: "Token — it's your turn",
  previewData: { patientName: 'Priya', doctorName: 'Sharma', yourToken: 5, clinicName: 'InstantClinic' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif' }
const container = { padding: '32px 24px', maxWidth: '520px', margin: '0 auto' }
const h1 = { color: '#0f172a', fontSize: '24px', fontWeight: 600, margin: '0 0 16px' }
const text = { color: '#334155', fontSize: '15px', lineHeight: '24px', margin: '0 0 12px' }
const tokenBox = { backgroundColor: '#0f172a', color: '#ffffff', borderRadius: '12px', padding: '20px', textAlign: 'center' as const, margin: '20px 0' }
const tokenLabel = { color: '#94a3b8', fontSize: '12px', textTransform: 'uppercase' as const, letterSpacing: '0.05em', margin: 0 }
const tokenNum = { color: '#ffffff', fontSize: '48px', fontWeight: 700, lineHeight: 1, margin: '8px 0' }
const tokenSub = { color: '#cbd5e1', fontSize: '13px', margin: 0 }
