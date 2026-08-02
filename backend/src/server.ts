import { createApp } from './app'
import { env } from './config/env'

const app = createApp()

app.listen(env.PORT, () => {
  console.log(`SENTINEL API running on http://localhost:${env.PORT}`)
  console.log(`  Environment: ${env.NODE_ENV}`)
  console.log(`  NVD API key: ${env.NVD_API_KEY ? 'configured' : 'not set (using demo data)'}`)
})
