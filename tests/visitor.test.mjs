import test from 'node:test'
import assert from 'node:assert/strict'
import handler from '../api/visitor.ts'

test('returns a helpful error when Telegram env vars are missing', async () => {
  delete process.env.TELEGRAM_BOT_TOKEN
  delete process.env.TELEGRAM_CHAT_ID

  let response
  const res = {
    status(code) {
      return {
        json(data) {
          response = { code, data }
          return data
        },
      }
    },
  }

  await handler({ method: 'POST' }, res)

  assert.equal(response.code, 500)
  assert.match(response.data.message, /TELEGRAM_BOT_TOKEN|TELEGRAM_CHAT_ID/i)
})

test('shows LinkedIn source when the visitor comes from the LinkedIn app without a referrer', async () => {
  process.env.TELEGRAM_BOT_TOKEN = 'test-bot-token'
  process.env.TELEGRAM_CHAT_ID = '123456'

  const originalFetch = global.fetch
  global.fetch = async (_url, init) => {
    const payload = JSON.parse(init.body)

    assert.match(payload.text, /LinkedIn App/i)

    return {
      ok: true,
      text: async () => 'ok',
    }
  }

  try {
    let response
    const res = {
      status(code) {
        return {
          json(data) {
            response = { code, data }
            return data
          },
        }
      },
    }

    await handler(
      {
        method: 'POST',
        headers: {
          'user-agent': 'Mozilla/5.0 (Linux; Android 15; Pixel 8) LinkedInApp/1.0',
        },
        body: JSON.stringify({
          userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 8) LinkedInApp/1.0',
        }),
      },
      res,
    )

    assert.equal(response.code, 200)
    assert.equal(response.data.success, true)
  } finally {
    global.fetch = originalFetch
  }
})

test('includes the LinkedIn profile slug in the Telegram message when the referrer is LinkedIn', async () => {
  process.env.TELEGRAM_BOT_TOKEN = 'test-bot-token'
  process.env.TELEGRAM_CHAT_ID = '123456'

  const originalFetch = global.fetch
  global.fetch = async (_url, init) => {
    const payload = JSON.parse(init.body)

    assert.match(payload.text, /linkedin\.com\/in\/amine-mouhssine/i)

    return {
      ok: true,
      text: async () => 'ok',
    }
  }

  try {
    let response
    const res = {
      status(code) {
        return {
          json(data) {
            response = { code, data }
            return data
          },
        }
      },
    }

    await handler(
      {
        method: 'POST',
        headers: {
          referer: 'https://www.linkedin.com/in/amine-mouhssine/?originalSubdomain=ma',
          'user-agent': 'Mozilla/5.0',
        },
      },
      res,
    )

    assert.equal(response.code, 200)
    assert.equal(response.data.success, true)
  } finally {
    global.fetch = originalFetch
  }
})

test('rejects requests that are not POST', async () => {
  let response

  const res = {
    status(code) {
      return {
        json(data) {
          response = { code, data }
          return data
        },
      }
    },
  }

  await handler({ method: 'GET' }, res)

  assert.equal(response.code, 405)
  assert.equal(response.data.message, 'Method not allowed')
})
