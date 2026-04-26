import { net } from 'electron'

/**
 * HTTP POST using Electron's built-in net module.
 * More reliable than Node.js fetch inside Electron's main process.
 */
export function httpPost(
  url: string,
  body: object,
  timeoutMs = 10000,
): Promise<{ status: number; data: any }> {
  return new Promise((resolve, reject) => {
    const request = net.request({
      method: 'POST',
      url,
    })

    request.setHeader('Content-Type', 'application/json')
    request.setHeader('Accept', 'application/json')
    request.setHeader('User-Agent', 'ClinicManagement/1.0')

    let responseData = ''
    let settled = false

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true
        request.abort()
        reject(new Error(`Request timed out after ${timeoutMs}ms`))
      }
    }, timeoutMs)

    request.on('response', (response) => {
      response.on('data', (chunk) => {
        responseData += chunk.toString()
      })
      response.on('end', () => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        try {
          resolve({ status: response.statusCode, data: JSON.parse(responseData) })
        } catch {
          resolve({ status: response.statusCode, data: responseData })
        }
      })
      response.on('error', (err: Error) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        reject(err)
      })
    })

    request.on('error', (err) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      reject(new Error(`Network error: ${err.message}`))
    })

    request.write(JSON.stringify(body))
    request.end()
  })
}
