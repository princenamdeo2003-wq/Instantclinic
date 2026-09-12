/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

interface Props {
  name?: string
}

const SITE_URL = 'https://www.instantclinic.online'

const Email = ({ name }: Props) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>Welcome to InstantClinic — book verified doctors online, 24/7</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>Welcome to InstantClinic</Heading>
        <Text style={text}>{name ? `Hi ${name},` : 'Hi there,'}</Text>
        <Text style={text}>
          Thanks for creating your account. You can now consult verified doctors
          online, book offline appointments with live token tracking, and manage
          your prescriptions — all in one place.
        </Text>
        <Section style={{ textAlign: 'center' as const, margin: '28px 0' }}>
          <Button style={button} href={`${SITE_URL}/doctors`}>
            Find a doctor
          </Button>
        </Section>
        <Text style={text}>
          Need a clinic visit instead?{' '}
          <Link href={`${SITE_URL}/book-offline`} style={link}>
            Book an offline appointment
          </Link>{' '}
          and track your token number in real time.
        </Text>
        <Text style={footer}>
          You received this email because you created an InstantClinic account.
        </Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: Email,
  subject: 'Welcome to InstantClinic',
  displayName: 'Welcome on signup',
  previewData: { name: 'Priya' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: "'Segoe UI', Helvetica, Arial, sans-serif" }
const container = { padding: '20px 25px' }
const h1 = { fontSize: '22px', fontWeight: 'bold' as const, color: 'hsl(195, 35%, 12%)', margin: '0 0 20px' }
const text = { fontSize: '14px', color: 'hsl(195, 18%, 28%)', lineHeight: '1.6', margin: '0 0 20px' }
const link = { color: 'hsl(178, 58%, 28%)', textDecoration: 'underline' }
const button = {
  backgroundColor: 'hsl(178, 58%, 28%)',
  color: '#ffffff',
  fontSize: '14px',
  borderRadius: '12px',
  padding: '12px 24px',
  textDecoration: 'none',
}
const footer = { fontSize: '12px', color: '#999999', margin: '30px 0 0' }
