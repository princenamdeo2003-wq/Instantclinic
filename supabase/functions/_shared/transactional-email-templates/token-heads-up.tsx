/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'
import { Body, Container, Head, Heading, Html, Preview, Section, Text } from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

interface Props {
  patientName?: string
  doctorName?: string
  yourToken?: number
  currentToken?: number
  clinicName?: string
}

const Email = ({ patientName, doctorName, yourToken, currentToken, clinicName }: Props) => (
  <Html lang="en">
    <Head />
    <Preview>You're up soon — 2 patients ahead of you</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>You're up soon</Heading>
        <Text style={text}>Hi {patientName || 'there'},</Text>
        <Text style={text}>
          Just a heads-up — there are only <strong>2 patients ahead of you</strong> for your
          appointment with <strong>Dr. {doctorName || 'your doctor'}</strong>{clinicName ? ` at ${clinicName}` : ''}.
        </Text>
        <Section style={tokenBox}>
          <Text style={tokenLabel}>Your token</Text>
          <Text style={tokenNum}>{yourToken ?? '—'}</Text>
          <Text style={tokenSub}>Now serving: {currentToken ?? '—'}</Text>
        </Section>
        <Text style={text}>Please start heading to the clinic if you haven't already.</Text>
        <Text style={muted}>You'll get another email the moment it's your turn.</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: Email,
  subject: (d: Props) => `You're 2 tokens away — Dr. ${d.doctorName ?? 'your appointment'}`,
  displayName: 'Token heads-up (2 ahead)',
  previewData: { patientName: 'Priya', doctorName: 'Sharma', yourToken: 7, currentToken: 5, clinicName: 'InstantClinic' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif' }
const container = { padding: '32px 24px', maxWidth: '520px', margin: '0 auto' }
const h1 = { color: '#0f172a', fontSize: '24px', fontWeight: 600, margin: '0 0 16px' }
const text = { color: '#334155', fontSize: '15px', lineHeight: '24px', margin: '0 0 12px' }
const muted = { color: '#64748b', fontSize: '13px', margin: '20px 0 0' }
const tokenBox = { backgroundColor: '#f1f5f9', borderRadius: '12px', padding: '20px', textAlign: 'center' as const, margin: '20px 0' }
const tokenLabel = { color: '#64748b', fontSize: '12px', textTransform: 'uppercase' as const, letterSpacing: '0.05em', margin: 0 }
const tokenNum = { color: '#0f172a', fontSize: '48px', fontWeight: 700, lineHeight: 1, margin: '8px 0' }
const tokenSub = { color: '#475569', fontSize: '13px', margin: 0 }
