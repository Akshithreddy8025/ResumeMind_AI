require('dotenv').config()

const { createApp } = require('./app')
const { verifyFirebaseIdToken } = require('./services/firebaseAdmin')
const { generateResumeFeedback } = require('./services/geminiService')
const { generateOptimizedResume } = require('./services/resumeBuilderService')

const app = createApp({
  verifyIdToken: verifyFirebaseIdToken,
  generateResumeFeedback,
  generateOptimizedResume
})

module.exports = app

const PORT = Number(process.env.PORT) || 5000

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`ResumeMind API listening on port ${PORT}`)
  })
}
