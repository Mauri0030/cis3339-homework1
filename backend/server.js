import express from 'express'
import { MongoClient, MongoNetworkError, MongoServerSelectionError } from 'mongodb'
import { loadEnvFile } from 'node:process'
import { fileURLToPath } from 'node:url'
import { createApi } from './api.js'
import { HttpError, initializeDatabase } from './database.js'

const rootFile = (path) => fileURLToPath(new URL(path, import.meta.url))
const dist = rootFile('../frontend/dist/')

async function start() {
  loadEnvFile(rootFile('../.env'))
  const { MONGODB_URI, PORT = '3000' } = process.env
  if (!MONGODB_URI) throw new Error('Set MONGODB_URI in the root .env file.')
  const port = Number(PORT)
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be a number from 1 through 65535.')
  }

  const client = new MongoClient(MONGODB_URI, { serverSelectionTimeoutMS: 4000 })
  try {
    await client.connect()
    const collections = await initializeDatabase(client.db())
    const app = express()
    app.disable('x-powered-by')
    app.use('/api', express.json({ limit: '16kb' }), createApi(collections))
    app.use('/api', (req, res) => res.status(404).json({ error: 'API endpoint not found.' }))
    app.use(express.static(dist))
    app.get(['/', '/students', '/courses', '/enrollments'], (req, res) => {
      res.sendFile('index.html', { root: dist })
    })
    app.use((error, req, res, next) => {
      if (res.headersSent) return next(error)
      if (error instanceof HttpError) return res.status(error.status).json({ error: error.message })
      if (error.type === 'entity.parse.failed') {
        return res.status(400).json({ error: 'Request body must contain valid JSON.' })
      }
      if (error.type === 'entity.too.large') {
        return res.status(413).json({ error: 'Request body is too large.' })
      }
      if (error instanceof URIError) return res.status(400).json({ error: 'Invalid URL encoding.' })
      if (error.code === 121) return res.status(400).json({ error: 'Record failed database validation.' })
      if (error instanceof MongoNetworkError || error instanceof MongoServerSelectionError) {
        return res.status(503).json({ error: 'The database is temporarily unavailable. Try again shortly.' })
      }
      if (error.code === 'ENOENT') {
        return res.status(503).send('Build the Vue application with npm run build, then reload.')
      }
      console.error(error)
      res.status(500).json({ error: 'An unexpected server error occurred.' })
    })

    const server = await new Promise((resolve, reject) => {
      const listener = app.listen(port, 'localhost', () => resolve(listener))
      listener.once('error', reject)
    })
    console.log(`Student Management is running at http://localhost:${port}`)

    function shutdown() {
      server.close(async () => {
        await client.close()
      })
    }
    process.once('SIGINT', shutdown)
    process.once('SIGTERM', shutdown)
  } catch (error) {
    await client.close()
    throw error
  }
}

start().catch((error) => {
  console.error(`Unable to start Student Management. Check your local MongoDB service and port. ${error.message}`)
  process.exitCode = 1
})
