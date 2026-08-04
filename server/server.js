import { createApplication } from './app.js'

const application = createApplication()

application.server.on('error', (error) => {
  console.error('Não foi possível iniciar o Todovist:', error.message)
  process.exitCode = 1
})

application.server.listen(application.config.port, application.config.host, () => {
  console.log(`Todovist disponível em ${application.config.appUrl.origin}`)
})

let stopping = false
async function shutdown(signal) {
  if (stopping) return
  stopping = true
  console.log(`${signal} recebido; encerrando o Todovist`)
  try {
    await application.close()
  } catch (error) {
    console.error('Falha durante o encerramento:', error.message)
    process.exitCode = 1
  }
}

process.once('SIGINT', () => shutdown('SIGINT'))
process.once('SIGTERM', () => shutdown('SIGTERM'))
