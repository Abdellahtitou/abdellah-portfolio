type ApiRequest = {
  method?: string
  body?: unknown
  headers?: Record<string, string | string[] | undefined>
}

type ApiResponse = {
  status(code: number): ApiResponse
  json(data: unknown): ApiResponse
}

function parseLinkedInProfile(referrer: unknown): string | null {
  if (typeof referrer !== 'string') {
    return null
  }

  const trimmedReferrer = referrer.trim()

  if (!trimmedReferrer) {
    return null
  }

  const candidate = /^https?:\/\//i.test(trimmedReferrer)
    ? trimmedReferrer
    : `https://${trimmedReferrer.replace(/^\/+/, '')}`

  try {
    const url = new URL(candidate)
    const hostname = url.hostname.toLowerCase().replace(/^www\./, '')

    if (hostname !== 'linkedin.com' && !hostname.endsWith('.linkedin.com')) {
      return null
    }

    const segments = url.pathname.split('/').filter(Boolean)
    const slug =
      segments[0] === 'in' || segments[0] === 'company'
        ? segments[1]
        : null

    if (!slug) {
      return null
    }

    return `linkedin.com/${segments[0]}/${slug}`
  } catch {
    const match = trimmedReferrer.match(
      /linkedin\.com\/(?:in|company)\/[^/?#]+/i,
    )

    if (!match) {
      return null
    }

    return match[0].replace(/^https?:\/\//i, '').replace(/\/+$/, '')
  }
}

function detectLinkedInSource(userAgent: unknown): string | null {
  if (typeof userAgent !== 'string') {
    return null
  }

  const agent = userAgent.toLowerCase()

  if (agent.includes('linkedinapp')) {
    return 'LinkedIn App'
  }

  if (agent.includes('linkedin')) {
    return 'LinkedIn'
  }

  return null
}

type VisitorRequestBody = {
  userAgent?: string
  user_agent?: string
  referrer?: string
  source?: string
  linkedinProfile?: string
  page?: string
}

function getRequestBody(req: ApiRequest): VisitorRequestBody {
  if (!req.body) {
    return {}
  }

  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body) as VisitorRequestBody
    } catch {
      return {}
    }
  }

  return req.body as VisitorRequestBody
}

export default async function handler(
  req: ApiRequest,
  res: ApiResponse,
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' })
  }

  try {
    const botToken = process.env.TELEGRAM_BOT_TOKEN
    const chatId = process.env.TELEGRAM_CHAT_ID
    const requestBody = getRequestBody(req)

    const userAgent =
      req.headers?.['user-agent'] ||
      requestBody.userAgent ||
      requestBody.user_agent ||
      ''

    const referrer =
      req.headers?.referer ||
      requestBody.referrer ||
      requestBody.source ||
      requestBody.linkedinProfile ||
      null

    const linkedinProfile =
      parseLinkedInProfile(referrer) || detectLinkedInSource(userAgent)

    if (!botToken || !chatId) {
      return res.status(500).json({
        message:
          'Telegram variables are missing: TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID',
      })
    }

    const message = `🚀 Nouvelle visite sur ton portfolio !

${linkedinProfile ? `LinkedIn: ${linkedinProfile}\n` : ''}${
      referrer && !linkedinProfile ? `🌐 Référent: ${referrer}\n` : ''
    }📄 Page: ${requestBody.page || '/'}
📱 User-Agent: ${userAgent || 'Inconnu'}
🕐 Date: ${new Date().toLocaleString('fr-FR', {
      timeZone: 'Africa/Casablanca',
    })}`

    const telegramResponse = await fetch(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chat_id: chatId,
          text: message,
        }),
      },
    )

    if (!telegramResponse.ok) {
      const telegramData = await telegramResponse.text()

      console.error('Telegram error:', telegramData)

      return res.status(500).json({
        message: 'Telegram notification failed',
      })
    }

    return res.status(200).json({
      success: true,
    })
  } catch (error) {
    console.error('API ERROR:', error)

    return res.status(500).json({
      message: 'Server error',
    })
  }
}
