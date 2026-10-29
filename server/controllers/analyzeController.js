const pdfParse = require('pdf-parse')

const { generateResumeFeedback } = require('../services/geminiService')

exports.analyzeResume = async (req, res) => {
  let parsed
  try {
    parsed = await pdfParse(req.file.buffer)
  } catch {
    return res.status(400).json({
      success: false,
      message: 'The uploaded PDF could not be read.'
    })
  }

  const resumeText = String(parsed?.text || '').trim()
  if (!resumeText) {
    return res.status(422).json({
      success: false,
      message: 'No readable text was found in the uploaded PDF.'
    })
  }

  try {
    const result = await generateResumeFeedback({
      resumeText: resumeText.slice(0, 7000),
      ...req.analysisInput
    })
    return res.json({ success: true, result })
  } catch {
    return res.status(502).json({
      success: false,
      message: 'Resume analysis is temporarily unavailable. Please try again later.'
    })
  }
}