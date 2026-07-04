import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors })

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
  const authHeader = req.headers.get('Authorization') ?? ''

  // Verify caller (doctor)
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  })
  const { data: userData } = await userClient.auth.getUser()
  if (!userData?.user) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: { ...cors, 'Content-Type': 'application/json' } })
  }

  const admin = createClient(supabaseUrl, serviceKey)

  // Load doctor row for caller
  const { data: doctor } = await admin
    .from('doctors')
    .select('id, user_id, current_serving_token, queue_date')
    .eq('user_id', userData.user.id)
    .maybeSingle()

  if (!doctor) {
    return new Response(JSON.stringify({ error: 'Not a doctor' }), { status: 403, headers: { ...cors, 'Content-Type': 'application/json' } })
  }

  const current = doctor.current_serving_token ?? 0
  const queueDate = doctor.queue_date as string | null
  if (!queueDate || current <= 0) {
    return new Response(JSON.stringify({ ok: true, sent: 0 }), { headers: { ...cors, 'Content-Type': 'application/json' } })
  }

  // Doctor display name + clinic
  const { data: docProf } = await admin.from('profiles').select('full_name').eq('user_id', doctor.user_id).maybeSingle()
  const doctorName = docProf?.full_name ?? 'your doctor'

  const start = `${queueDate}T00:00:00+05:30`
  const end = `${queueDate}T23:59:59+05:30`

  // Targets: current (your turn) and current+2 (heads-up)
  const targetTokens = [current, current + 2]
  const { data: appts } = await admin
    .from('appointments')
    .select('id, token_number, patient_id')
    .eq('doctor_id', doctor.id)
    .eq('visit_type', 'clinic')
    .eq('status', 'confirmed')
    .in('token_number', targetTokens)
    .gte('scheduled_at', start)
    .lte('scheduled_at', end)

  if (!appts?.length) {
    return new Response(JSON.stringify({ ok: true, sent: 0 }), { headers: { ...cors, 'Content-Type': 'application/json' } })
  }

  const patientIds = appts.map((a) => a.patient_id)
  const { data: patients } = await admin.from('patients').select('id, user_id').in('id', patientIds)
  const userIds = (patients ?? []).map((p) => p.user_id)
  const { data: profs } = await admin
    .from('profiles')
    .select('user_id, full_name, email')
    .in('user_id', userIds)

  const profByUser = new Map((profs ?? []).map((p) => [p.user_id, p]))
  const userByPatient = new Map((patients ?? []).map((p) => [p.id, p.user_id]))

  let sent = 0
  for (const a of appts) {
    const uid = userByPatient.get(a.patient_id)
    if (!uid) continue
    const prof = profByUser.get(uid)
    if (!prof?.email) continue

    const isYourTurn = a.token_number === current
    const templateName = isYourTurn ? 'token-your-turn' : 'token-heads-up'
    const templateData: Record<string, unknown> = {
      patientName: prof.full_name ?? undefined,
      doctorName,
      yourToken: a.token_number,
      clinicName: 'InstantClinic',
    }
    if (!isYourTurn) templateData.currentToken = current

    const idempotencyKey = `token-${doctor.id}-${queueDate}-${a.token_number}-${isYourTurn ? 'turn' : 'ahead2'}`

    const res = await fetch(`${supabaseUrl}/functions/v1/send-transactional-email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${serviceKey}`,
      },
      body: JSON.stringify({
        templateName,
        recipientEmail: prof.email,
        idempotencyKey,
        templateData,
      }),
    })
    if (res.ok) sent++
    else console.warn('send failed', await res.text())
  }

  return new Response(JSON.stringify({ ok: true, sent }), { headers: { ...cors, 'Content-Type': 'application/json' } })
})
