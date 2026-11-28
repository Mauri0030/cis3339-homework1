export async function request(path, { method = 'GET', body } = {}) {
  let response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error('Could not reach the server. Check your connection and try again.')
  }

  const result = await response.json().catch(() => null)
  if (!response.ok || result === null) {
    throw new Error(result?.error || 'The server could not complete this request. Try again.')
  }
  return result
}
