const express = require('express')
const { verifyFirebaseIdToken } = require('../services/firebaseAdmin')
const { createFirebaseAuthMiddleware } = require('../middleware/firebaseAuth')
const { createAiRateLimiters } = require('../middleware/rateLimit')
const {
  createUploadMiddleware,
  hasPdfSignature,
  requireContentType,
  validateAnalyzeFields
} = require('../app')
const { analyzeResume } = require('../controllers/analyzeController')

const router = express.Router()
const authenticate = createFirebaseAuthMiddleware(verifyFirebaseIdToken)
const limits = createAiRateLimiters()
const upload = createUploadMiddleware()

function requirePdfSignature(req, res, next) {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'Resume file missing.' })
  }
  if (!hasPdfSignature(req.file.buffer)) {
    return res.status(400).json({ success: false, message: 'The uploaded file is not a valid PDF.' })
  }
  return next()
}

router.post(
'/analyze',
authenticate,
limits.analyze,
requireContentType('multipart/form-data'),
upload.single('resume'),
validateAnalyzeFields,
requirePdfSignature,
analyzeResume
)

module.exports = router