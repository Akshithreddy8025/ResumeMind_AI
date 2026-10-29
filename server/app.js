const express = require('express')
const cors = require('cors')
const multer = require('multer')
const pdfParseModule = require('pdf-parse')

const pdfParse = pdfParseModule.default || pdfParseModule
const { createFirebaseAuthMiddleware } = require('./middleware/firebaseAuth')
const { createAiRateLimiters } = require('./middleware/rateLimit')

const MAX_PDF_SIZE = 5 * 1024 * 1024
const MAX_JOB_DESCRIPTION_LENGTH = 20_000
const MAX_TEXT_LENGTH = 30_000
const MAX_USER_ANSWERS_BYTES = 50 * 1024

function configuredOrigins(env) {
  const configured = env.CLIENT_ORIGINS
    ? env.CLIENT_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean)
    : [
        'http://localhost:3000',
        'https://resume-mind-ai-plum.vercel.app',
        'https://resumemind-ai.vercel.app'
      ]

  return new Set(configured)
}

function requireContentType(type) {
  return (req, res, next) => {
    if (!req.is(type)) {
      return res.status(415).json({
        success: false,
        message: `Content-Type must be ${type}.`
      })
    }
    return next()
  }
}

function validateTextField(value, name, maximum, { optional = true } = {}) {
  if (value === undefined && optional) return ''
  if (typeof value !== 'string') {
    throw Object.assign(new Error(`${name} must be a string.`), { status: 400 })
  }
  if (value.length > maximum) {
    throw Object.assign(new Error(`${name} exceeds the maximum length.`), { status: 400 })
  }
  return value.trim()
}

const ALLOWED_RESUME_TONES = new Set(['Professional', 'Concise', 'Technical', 'Leadership', 'Student Friendly'])
const ALLOWED_ANALYSIS_DEPTHS = new Set(['Quick', 'Detailed', 'Expert'])

function validateChoice(value, allowed, fallback, name) {
  if (value === undefined || value === null || value === '') return fallback
  if (typeof value !== 'string' || !allowed.has(value)) {
    throw Object.assign(new Error(`Invalid ${name}.`), { status: 400 })
  }
  return value
}

function validateAnalyzeFields(req, res, next) {
  try {
    req.analysisInput = {
      company: validateTextField(req.body?.company, 'Company', 120),
      role: validateTextField(req.body?.role, 'Role', 160),
      analysisDepth: validateChoice(req.body?.analysisDepth, ALLOWED_ANALYSIS_DEPTHS, 'Detailed', 'analysis depth'),
      jobDescription: validateTextField(
        req.body?.jobDescription,
        'Job description',
        MAX_JOB_DESCRIPTION_LENGTH
      )
    }
    return next()
  } catch (error) {
    return res.status(error.status || 400).json({
      success: false,
      message: error.message
    })
  }
}

function validateOptimizedResumeBody(req, res, next) {
  const body = req.body
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({
      success: false,
      message: 'A JSON request body is required.'
    })
  }

  if (!body.userAnswers || typeof body.userAnswers !== 'object' || Array.isArray(body.userAnswers)) {
    return res.status(400).json({
      success: false,
      message: 'User answers are required.'
    })
  }

  try {
    const serializedAnswers = JSON.stringify(body.userAnswers)
    if (Buffer.byteLength(serializedAnswers, 'utf8') > MAX_USER_ANSWERS_BYTES) {
      throw Object.assign(new Error('User answers exceed the maximum size.'), { status: 400 })
    }
    validateJsonValues(body.userAnswers, 'User answers', 5_000)

    req.optimizedResumeInput = {
      oldResumeText: validateTextField(body.oldResumeText, 'Resume text', MAX_TEXT_LENGTH),
      targetRole: validateTextField(body.targetRole, 'Target role', 160),
      targetCompany: validateTextField(body.targetCompany, 'Target company', 120),
      jobDescription: validateTextField(
        body.jobDescription,
        'Job description',
        MAX_JOB_DESCRIPTION_LENGTH
      ),
      resumeTone: validateChoice(body.resumeTone, ALLOWED_RESUME_TONES, 'Professional', 'resume tone'),
      analysis: body.analysis === undefined ? {} : body.analysis,
      userAnswers: body.userAnswers
    }

    if (
      !req.optimizedResumeInput.analysis ||
      typeof req.optimizedResumeInput.analysis !== 'object' ||
      Array.isArray(req.optimizedResumeInput.analysis)
    ) {
      throw Object.assign(new Error('Analysis must be an object.'), { status: 400 })
    }
    validateJsonValues(req.optimizedResumeInput.analysis, 'Analysis', MAX_TEXT_LENGTH)

    return next()
  } catch (error) {
    return res.status(error.status || 400).json({
      success: false,
      message: error.message
    })
  }
}

function validateJsonValues(value, fieldName, maxStringLength, depth = 0) {
  if (depth > 6) {
    throw Object.assign(new Error(`${fieldName} is nested too deeply.`), { status: 400 })
  }
  if (typeof value === 'string') {
    if (value.length > maxStringLength) {
      throw Object.assign(new Error(`${fieldName} contains a string that is too long.`), { status: 400 })
    }
    return
  }
  if (
    value === null ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  ) return
  if (Array.isArray(value)) {
    if (value.length > 50) {
      throw Object.assign(new Error(`${fieldName} contains too many items.`), { status: 400 })
    }
    value.forEach((item) => validateJsonValues(item, fieldName, maxStringLength, depth + 1))
    return
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value)
    if (entries.length > 100) {
      throw Object.assign(new Error(`${fieldName} contains too many fields.`), { status: 400 })
    }
    entries.forEach(([key, item]) => {
      if (key.length > 100) {
        throw Object.assign(new Error(`${fieldName} contains an invalid field name.`), { status: 400 })
      }
      validateJsonValues(item, fieldName, maxStringLength, depth + 1)
    })
    return
  }
  throw Object.assign(new Error(`${fieldName} contains an unsupported value.`), { status: 400 })
}

function createUploadMiddleware() {
  return multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: MAX_PDF_SIZE,
      files: 1,
      fields: 3,
      parts: 5,
      fieldSize: 22 * 1024
    },
    fileFilter: (req, file, callback) => {
      if (
        file.mimetype !== 'application/pdf' ||
        !/\.pdf$/i.test(file.originalname || '')
      ) {
        const error = new Error('Only PDF files are supported.')
        error.code = 'UNSUPPORTED_FILE_TYPE'
        return callback(error)
      }
      return callback(null, true)
    }
  })
}

function hasPdfSignature(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 5) return false
  return buffer.subarray(0, Math.min(buffer.length, 1024)).includes(Buffer.from('%PDF-'))
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error)

  if (error?.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      message: 'Request body exceeds the allowed size.'
    })
  }

  if (error instanceof multer.MulterError) {
    console.warn('Upload request rejected:', error.code)
    const tooLarge = error.code === 'LIMIT_FILE_SIZE' || error.code === 'LIMIT_FIELD_VALUE'
    return res.status(tooLarge ? 413 : 400).json({
      success: false,
      message: tooLarge
        ? 'Uploaded file or form field exceeds the allowed size.'
        : 'The uploaded file or form data is invalid.'
    })
  }

  if (error?.code === 'UNSUPPORTED_FILE_TYPE') {
    return res.status(415).json({ success: false, message: error.message })
  }

  if (error?.status === 403) {
    return res.status(403).json({ success: false, message: 'Origin is not allowed.' })
  }

  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    return res.status(400).json({ success: false, message: 'Malformed JSON request body.' })
  }

  console.error('Unhandled API request error')
  return res.status(500).json({
    success: false,
    message: 'The request could not be completed.'
  })
}

function createApp({
  verifyIdToken,
  generateResumeFeedback,
  generateOptimizedResume,
  parsePdf = pdfParse,
  env = process.env
} = {}) {
  if (!verifyIdToken || !generateResumeFeedback || !generateOptimizedResume) {
    throw new TypeError('API handlers and Firebase token verification must be configured')
  }

  const app = express()
  const trustedOrigins = configuredOrigins(env)
  const authenticate = createFirebaseAuthMiddleware(verifyIdToken)
  const limiters = createAiRateLimiters(env)
  const upload = createUploadMiddleware()

  app.use(cors({
    origin(origin, callback) {
      if (!origin || trustedOrigins.has(origin)) return callback(null, true)
      return callback(Object.assign(new Error('Origin is not allowed.'), { status: 403 }))
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
  }))
  app.use(express.json({ limit: '256kb', strict: true }))

  app.get('/', (req, res) => {
    res.json({ success: true, message: 'ResumeMind AI Backend Running' })
  })

  app.get('/api/health', (req, res) => {
    res.json({ success: true, message: 'Backend health check passed' })
  })

  app.post(
    '/api/analyze',
    authenticate,
    limiters.analyze,
    requireContentType('multipart/form-data'),
    upload.single('resume'),
    validateAnalyzeFields,
    async (req, res, next) => {
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'Resume file missing.' })
      }

      if (!hasPdfSignature(req.file.buffer)) {
        return res.status(400).json({
          success: false,
          message: 'The uploaded file is not a valid PDF.'
        })
      }

      let resumeText
      try {
        const parsed = await parsePdf(req.file.buffer)
        resumeText = String(parsed?.text || '').trim()
      } catch {
        return res.status(400).json({
          success: false,
          message: 'The uploaded PDF could not be read.'
        })
      }

      if (!resumeText) {
        return res.status(422).json({
          success: false,
          message: 'No readable text was found in the uploaded PDF.'
        })
      }

      try {
        const analysis = await generateResumeFeedback({
          resumeText: resumeText.slice(0, 7000),
          ...req.analysisInput
        })
        return res.json({ success: true, analysis })
      } catch {
        return res.status(502).json({
          success: false,
          message: 'Resume analysis is temporarily unavailable. Please try again later.'
        })
      }
    }
  )

  app.post(
    '/api/resume/generate-optimized',
    authenticate,
    limiters.generateOptimized,
    requireContentType('application/json'),
    validateOptimizedResumeBody,
    async (req, res) => {
      try {
        const optimizedResume = await generateOptimizedResume(req.optimizedResumeInput)
        return res.status(200).json({ success: true, data: optimizedResume })
      } catch {
        return res.status(502).json({
          success: false,
          message: 'Resume generation is temporarily unavailable. Please try again later.'
        })
      }
    }
  )

  app.use(errorHandler)
  return app
}

module.exports = {
  createApp,
  hasPdfSignature,
  requireContentType,
  validateAnalyzeFields,
  createUploadMiddleware,
  validateOptimizedResumeBody,
  MAX_PDF_SIZE
}
