'use client'


import { accountStorage as localStorage } from '../lib/accountStorage.js'
import { useEffect, useState } from 'react'
import OptimizedResumePreview from './OptimizedResumePreview'
import { API_BASE_URL, getFirebaseAuthorizationHeader } from '../lib/api'
import { auth } from '../lib/firebase'
import { normalizeWorkflowPreferences } from '../lib/workflowPreferences.mjs'

const ResumeBuilderWizard = ({
  analysis,
  oldResumeText,
  targetRole,
  targetCompany,
  jobDescription
}) => {
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [optimizedResume, setOptimizedResume] = useState(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [saveMessage, setSaveMessage] = useState('')

  const [formData, setFormData] = useState({
    selectedSkills: [],
    projects: [
      {
        name: '',
        techStack: '',
        problemSolved: '',
        userRole: '',
        features: '',
        datasetOrApi: '',
        deploymentLink: '',
        githubLink: '',
        impact: ''
      }
    ],
    achievements: '',
    education: {
      college: '',
      degree: '',
      branch: '',
      cgpa: '',
      graduationYear: '',
      coursework: ''
    },
    experience: [
      {
        company: '',
        role: '',
        duration: '',
        responsibilities: '',
        achievements: '',
        techUsed: ''
      }
    ],
    certifications: '',
    template: 'ATS Classic'
  })

  useEffect(() => {
    try {
      const selected = JSON.parse(localStorage.getItem('resumemind_selected_template') || 'null')
      const templateName = selected?.builderName || selected?.name
      if (typeof templateName === 'string' && templateName.trim()) {
        setFormData((previous) => ({ ...previous, template: templateName }))
      }
    } catch (error) {
      console.error('Unable to load the selected resume template:', error)
    }
  }, [])

  const missingSkills = Array.isArray(analysis?.missingSkills) ? analysis.missingSkills : []

  const steps = [
    'Skills',
    'Projects',
    'Experience',
    'Achievements',
    'Education',
    'Template'
  ]

  const getSelectedTemplateName = () => {
    return typeof formData.template === 'string'
      ? formData.template
      : formData.template?.name || 'ATS Classic'
  }

  const saveCreatedResume = (resumeData) => {
    const storedResumes = localStorage.getItem('resumemind_created_resumes')
    let oldResumes = []
    if (storedResumes) {
      try {
        oldResumes = JSON.parse(storedResumes)
      } catch {
        throw new Error('Saved resume data could not be read. The generated resume was not saved.')
      }
      if (!Array.isArray(oldResumes) || oldResumes.some((item) => !item || typeof item !== 'object')) {
        throw new Error('Saved resume data is invalid. The generated resume was not saved.')
      }
    }

    const resumeTitle =
      resumeData?.name ||
      resumeData?.title ||
      `${targetRole || 'Improved'} Resume`

    const newResume = {
      id: `resume_${Date.now()}`,
      title: resumeTitle,
      targetRole: targetRole || '',
      targetCompany: targetCompany || '',
      template: getSelectedTemplateName(),
      createdAt: new Date().toISOString(),
      data: resumeData,
      analysisSummary: {
        atsScore: analysis?.atsScore ?? null,
        companyMatch: analysis?.companyMatch ?? null,
        projectStrength: analysis?.projectStrength ?? null,
        hiringProbability: analysis?.hiringProbability ?? null
      }
    }

    const updatedResumes = [
      newResume,
      ...oldResumes
    ].slice(0, 20)

    localStorage.setItem(
      'resumemind_created_resumes',
      JSON.stringify(updatedResumes)
    )

    window.dispatchEvent(new Event('resumemind:workspace-updated'))
    return newResume
  }

  const toggleSkill = (skill) => {
    setFormData((prev) => {
      const exists = prev.selectedSkills.includes(skill)

      return {
        ...prev,
        selectedSkills: exists
          ? prev.selectedSkills.filter((item) => item !== skill)
          : [...prev.selectedSkills, skill]
      }
    })
  }

  const updateProject = (index, field, value) => {
    const updatedProjects = [...formData.projects]
    updatedProjects[index][field] = value

    setFormData((prev) => ({
      ...prev,
      projects: updatedProjects
    }))
  }

  const updateExperience = (index, field, value) => {
    setFormData((previous) => ({
      ...previous,
      experience: previous.experience.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item
      )
    }))
  }

  const addExperience = () => {
    setFormData((previous) => ({
      ...previous,
      experience: [
        ...previous.experience,
        {
          company: '',
          role: '',
          duration: '',
          responsibilities: '',
          achievements: '',
          techUsed: ''
        }
      ]
    }))
  }

  const addProject = () => {
    setFormData((prev) => ({
      ...prev,
      projects: [
        ...prev.projects,
        {
          name: '',
          techStack: '',
          problemSolved: '',
          userRole: '',
          features: '',
          datasetOrApi: '',
          deploymentLink: '',
          githubLink: '',
          impact: ''
        }
      ]
    }))
  }

  const updateEducation = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      education: {
        ...prev.education,
        [field]: value
      }
    }))
  }

  const generateResume = async () => {
    const sourceResumeText = typeof oldResumeText === 'string' ? oldResumeText : ''
    const hasConfirmedContent = formData.selectedSkills.length > 0 ||
      formData.projects.some((project) => Object.values(project).some((value) => String(value || '').trim())) ||
      Boolean(formData.achievements.trim()) ||
      Boolean(formData.certifications.trim()) ||
      Object.values(formData.education).some((value) => String(value || '').trim()) ||
      formData.experience.some((item) => Object.values(item).some((value) => String(value || '').trim()))

    if (!sourceResumeText.trim() && !hasConfirmedContent) {
      setErrorMessage('Add at least one confirmed skill, project, achievement, education detail, experience item, or certification before generating a resume.')
      setStep(1)
      return
    }

    const ownerUid = auth.currentUser?.uid
    if (!ownerUid) {
      setErrorMessage('Your session has expired. Please sign in again before generating a resume.')
      return
    }

    try {
      setErrorMessage('')
      setSaveMessage('')
      setLoading(true)

      const userAnswers = {
        ...formData,
        projects: formData.projects.map((project) => ({
          ...project,
          techStack: project.techStack
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean)
        })),
        experience: formData.experience.map((item) => ({
          ...item,
          bullets: [item.responsibilities, item.achievements]
            .flatMap((value) => value.split('\n'))
            .map((value) => value.trim())
            .filter(Boolean),
          techUsed: item.techUsed
            .split(',')
            .map((value) => value.trim())
            .filter(Boolean)
        })),
        achievements: formData.achievements
          .split('\n')
          .map((item) => item.trim())
          .filter(Boolean),
        certifications: formData.certifications
          .split('\n')
          .map((item) => item.trim())
          .filter(Boolean),
        education: {
          ...formData.education,
          coursework: formData.education.coursework
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean)
        }
      }

      let resumeTone = normalizeWorkflowPreferences(null).resumeTone
      try {
        resumeTone = normalizeWorkflowPreferences(
          JSON.parse(localStorage.getItem('resumemind_settings') || '{}')
        ).resumeTone
      } catch {
        resumeTone = normalizeWorkflowPreferences(null).resumeTone
      }
      if (auth.currentUser?.uid !== ownerUid) {
        throw new Error('Your account changed during resume generation. Please try again.')
      }

      const response = await fetch(
        `${API_BASE_URL}/api/resume/generate-optimized`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...await getFirebaseAuthorizationHeader()
          },
          body: JSON.stringify({
            oldResumeText: sourceResumeText,
            analysis,
            userAnswers,
            targetRole,
            targetCompany,
            jobDescription,
            resumeTone
          })
        }
      )

      if (auth.currentUser?.uid !== ownerUid) {
        throw new Error('Your account changed during resume generation. The result was not saved.')
      }

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.message || 'Failed to generate optimized resume')
      }

      if (!result.data || typeof result.data !== 'object' || Array.isArray(result.data)) {
        throw new Error('The resume service returned an invalid response. Please try again later.')
      }

      setOptimizedResume(result.data)
      try {
        const savedResume = saveCreatedResume(result.data)
        setOptimizedResume({ ...result.data, savedResumeId: savedResume.id })
        setSaveMessage('Generated resume saved in this browser workspace.')
      } catch (saveError) {
        console.error('Unable to save generated resume:', saveError)
        setSaveMessage('The resume was generated but could not be saved in this browser. You can still preview or download it, or retry saving.')
      }

      setStep(7)
    } catch (error) {
      console.error('Generate optimized resume error:', error)
      setErrorMessage(error.message || 'Failed to generate optimized resume. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const retrySaveResume = () => {
    if (!optimizedResume) return
    try {
      const savedResume = saveCreatedResume(optimizedResume)
      setOptimizedResume({ ...optimizedResume, savedResumeId: savedResume.id })
      setSaveMessage('Generated resume saved in this browser workspace.')
    } catch (error) {
      console.error('Unable to save generated resume:', error)
      setSaveMessage(error.message || 'Unable to save the generated resume. Check browser storage and try again.')
    }
  }

  if (optimizedResume && step === 7) {
    return (
      <OptimizedResumePreview
        resume={optimizedResume}
        selectedTemplate={getSelectedTemplateName()}
        onBack={() => setStep(6)}
        onSave={retrySaveResume}
        saveMessage={saveMessage}
      />
    )
  }

  return (
    <div className="resume-builder">
      <div className="resume-builder-header">
        <p className="resume-builder-eyebrow">
          AI Resume Rebuilder
        </p>

        <h2>
          Create an Improved Resume
        </h2>

        <p>
          Answer a few questions and ResumeMind AI will generate a cleaner,
          ATS-friendly resume tailored to your target role.
        </p>
      </div>

      {errorMessage ? <p className="resume-builder-error" role="alert">{errorMessage}</p> : null}

      <div className="builder-progress" aria-label="Resume creation progress">
        {steps.map((label, index) => {
          const stepNumber = index + 1

          return (
            <div
              key={label}
              className={`builder-step ${
                step === stepNumber ? 'active' : ''
              } ${step > stepNumber ? 'completed' : ''}`}
              aria-current={step === stepNumber ? 'step' : undefined}
            >
              <span className="builder-step-number">
                {stepNumber}
              </span>

              <span>
                {label}
              </span>

              {stepNumber !== steps.length && (
                <span className="builder-step-line"></span>
              )}
            </div>
          )
        })}
      </div>

      <div className="builder-panel">
        {step === 1 && (
          <div>
            <h3>
              Confirm Missing Skills
            </h3>

            <p>
              Select only the skills you actually know or have used.
            </p>

            <div className="builder-chip-grid">
              {missingSkills.length > 0 ? (
                missingSkills.map((skill) => (
                  <button
                    key={skill}
                    type="button"
                    aria-pressed={formData.selectedSkills.includes(skill)}
                    onClick={() => toggleSkill(skill)}
                    className={`builder-chip ${
                      formData.selectedSkills.includes(skill)
                        ? 'selected'
                        : ''
                    }`}
                  >
                    {skill}
                  </button>
                ))
              ) : (
                <p className="muted-text">
                  No missing skills found from analysis.
                </p>
              )}
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <h3>
              Add Your Projects
            </h3>

            <p>
              Add your strongest projects with problem statement, tech stack,
              impact, GitHub link, and deployment link.
            </p>

            <div className="builder-project-list">
              {formData.projects.map((project, index) => (
                <div
                  key={index}
                  className="builder-project-card"
                >
                  <h4>
                    Project {index + 1}
                  </h4>

                  <div className="builder-form-grid">
                    <div className="builder-field">
                      <label htmlFor={`builder-project-${index}-name`}>Project Name</label>
                      <input
                        id={`builder-project-${index}-name`}
                        placeholder="ResumeMind AI"
                        value={project.name}
                        onChange={(e) =>
                          updateProject(index, 'name', e.target.value)
                        }
                      />
                    </div>

                    <div className="builder-field">
                      <label htmlFor={`builder-project-${index}-tech`}>Tech Stack</label>
                      <input
                        id={`builder-project-${index}-tech`}
                        placeholder="React, Node.js, MongoDB, Gemini API"
                        value={project.techStack}
                        onChange={(e) =>
                          updateProject(index, 'techStack', e.target.value)
                        }
                      />
                    </div>

                    <div className="builder-field">
                      <label htmlFor={`builder-project-${index}-problem`}>Problem Solved</label>
                      <input
                        id={`builder-project-${index}-problem`}
                        placeholder="Helps students improve resumes for ATS"
                        value={project.problemSolved}
                        onChange={(e) =>
                          updateProject(index, 'problemSolved', e.target.value)
                        }
                      />
                    </div>

                    <div className="builder-field">
                      <label htmlFor={`builder-project-${index}-role`}>Your Role</label>
                      <input
                        id={`builder-project-${index}-role`}
                        placeholder="Full Stack Developer"
                        value={project.userRole}
                        onChange={(e) =>
                          updateProject(index, 'userRole', e.target.value)
                        }
                      />
                    </div>

                    <div className="builder-field full">
                      <label htmlFor={`builder-project-${index}-features`}>Key Features</label>
                      <textarea
                        id={`builder-project-${index}-features`}
                        placeholder="ATS score, skill gap detection, AI suggestions, resume builder..."
                        value={project.features}
                        onChange={(e) =>
                          updateProject(index, 'features', e.target.value)
                        }
                      />
                    </div>

                    <div className="builder-field">
                      <label htmlFor={`builder-project-${index}-api`}>Dataset / API Used</label>
                      <input
                        id={`builder-project-${index}-api`}
                        placeholder="Gemini API, resume parser, PDF parser"
                        value={project.datasetOrApi}
                        onChange={(e) =>
                          updateProject(index, 'datasetOrApi', e.target.value)
                        }
                      />
                    </div>

                    <div className="builder-field">
                      <label htmlFor={`builder-project-${index}-impact`}>Impact / Result</label>
                      <input
                        id={`builder-project-${index}-impact`}
                        placeholder="Improved resume score by 40%"
                        value={project.impact}
                        onChange={(e) =>
                          updateProject(index, 'impact', e.target.value)
                        }
                      />
                    </div>

                    <div className="builder-field">
                      <label htmlFor={`builder-project-${index}-github`}>GitHub Link</label>
                      <input
                        id={`builder-project-${index}-github`}
                        placeholder="https://github.com/..."
                        value={project.githubLink}
                        onChange={(e) =>
                          updateProject(index, 'githubLink', e.target.value)
                        }
                      />
                    </div>

                    <div className="builder-field">
                      <label htmlFor={`builder-project-${index}-deployment`}>Deployment Link</label>
                      <input
                        id={`builder-project-${index}-deployment`}
                        placeholder="https://..."
                        value={project.deploymentLink}
                        onChange={(e) =>
                          updateProject(index, 'deploymentLink', e.target.value)
                        }
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={addProject}
              className="builder-secondary-btn"
              style={{ marginTop: '18px' }}
            >
              + Add Another Project
            </button>
          </div>
        )}

        {step === 3 && (
          <div>
            <h3>Add Experience</h3>
            <p>Add work or internship details you can verify. Leave fields blank when they do not apply.</p>
            <div className="builder-project-list">
              {formData.experience.map((item, index) => (
                <div key={index} className="builder-project-card">
                  <h4>Experience {index + 1}</h4>
                  <div className="builder-form-grid">
                    <div className="builder-field">
                      <label htmlFor={`builder-experience-${index}-company`}>Company</label>
                      <input
                        id={`builder-experience-${index}-company`}
                        value={item.company}
                        onChange={(event) => updateExperience(index, 'company', event.target.value)}
                      />
                    </div>
                    <div className="builder-field">
                      <label htmlFor={`builder-experience-${index}-role`}>Role</label>
                      <input
                        id={`builder-experience-${index}-role`}
                        value={item.role}
                        onChange={(event) => updateExperience(index, 'role', event.target.value)}
                      />
                    </div>
                    <div className="builder-field">
                      <label htmlFor={`builder-experience-${index}-duration`}>Duration</label>
                      <input
                        id={`builder-experience-${index}-duration`}
                        value={item.duration}
                        onChange={(event) => updateExperience(index, 'duration', event.target.value)}
                      />
                    </div>
                    <div className="builder-field">
                      <label htmlFor={`builder-experience-${index}-tech`}>Technologies used</label>
                      <input
                        id={`builder-experience-${index}-tech`}
                        value={item.techUsed}
                        onChange={(event) => updateExperience(index, 'techUsed', event.target.value)}
                      />
                    </div>
                    <div className="builder-field full">
                      <label htmlFor={`builder-experience-${index}-responsibilities`}>Responsibilities</label>
                      <textarea
                        id={`builder-experience-${index}-responsibilities`}
                        rows="3"
                        value={item.responsibilities}
                        onChange={(event) => updateExperience(index, 'responsibilities', event.target.value)}
                      />
                    </div>
                    <div className="builder-field full">
                      <label htmlFor={`builder-experience-${index}-achievements`}>Achievements</label>
                      <textarea
                        id={`builder-experience-${index}-achievements`}
                        rows="3"
                        value={item.achievements}
                        onChange={(event) => updateExperience(index, 'achievements', event.target.value)}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <button type="button" onClick={addExperience} className="builder-secondary-btn" style={{ marginTop: '18px' }}>
              + Add Another Experience
            </button>
          </div>
        )}

        {step === 4 && (
          <div>
            <h3>
              Add Achievements & Certifications
            </h3>

            <p>
              Add each achievement or certification on a new line.
            </p>

            <div className="builder-form-grid">
              <div className="builder-field full">
                <label htmlFor="builder-achievements">Achievements</label>
                <textarea
                  id="builder-achievements"
                  placeholder="Built 5+ full-stack projects&#10;Solved 150+ coding problems&#10;Participated in hackathons"
                  value={formData.achievements}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      achievements: e.target.value
                    }))
                  }
                />
              </div>

              <div className="builder-field full">
                <label htmlFor="builder-certifications">Certifications</label>
                <textarea
                  id="builder-certifications"
                  placeholder="Machine Learning Certification&#10;Python for Data Science&#10;Google Cloud Fundamentals"
                  value={formData.certifications}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      certifications: e.target.value
                    }))
                  }
                />
              </div>
            </div>
          </div>
        )}

        {step === 5 && (
          <div>
            <h3>
              Education Details
            </h3>

            <p>
              Add your academic details for the education section.
            </p>

            <div className="builder-form-grid">
              <div className="builder-field">
                <label htmlFor="builder-college">College</label>
                <input
                  id="builder-college"
                  placeholder="Your college name"
                  value={formData.education.college}
                  onChange={(e) => updateEducation('college', e.target.value)}
                />
              </div>

              <div className="builder-field">
                <label htmlFor="builder-degree">Degree</label>
                <input
                  id="builder-degree"
                  placeholder="B.Tech / B.E / MCA / B.Sc"
                  value={formData.education.degree}
                  onChange={(e) => updateEducation('degree', e.target.value)}
                />
              </div>

              <div className="builder-field">
                <label htmlFor="builder-branch">Branch</label>
                <input
                  id="builder-branch"
                  placeholder="CSE / AIML / IT"
                  value={formData.education.branch}
                  onChange={(e) => updateEducation('branch', e.target.value)}
                />
              </div>

              <div className="builder-field">
                <label htmlFor="builder-cgpa">CGPA</label>
                <input
                  id="builder-cgpa"
                  placeholder="8.5"
                  value={formData.education.cgpa}
                  onChange={(e) => updateEducation('cgpa', e.target.value)}
                />
              </div>

              <div className="builder-field">
                <label htmlFor="builder-graduation-year">Graduation Year</label>
                <input
                  id="builder-graduation-year"
                  placeholder="2026"
                  value={formData.education.graduationYear}
                  onChange={(e) =>
                    updateEducation('graduationYear', e.target.value)
                  }
                />
              </div>

              <div className="builder-field">
                <label htmlFor="builder-coursework">Coursework</label>
                <input
                  id="builder-coursework"
                  placeholder="Machine Learning, DBMS, DSA"
                  value={formData.education.coursework}
                  onChange={(e) => updateEducation('coursework', e.target.value)}
                />
              </div>
            </div>
          </div>
        )}

        {step === 6 && (
          <div>
            <h3>
              Choose Template
            </h3>

            <p>
              Select the resume style you want ResumeMind AI to generate.
            </p>

            <div className="template-grid">
              {[
                'ATS Classic',
                'Modern Tech',
                'AI Engineer',
                'Fresher Student',
                'Minimal One Page'
              ].map((template) => (
                <button
                  key={template}
                  type="button"
                  aria-pressed={formData.template === template}
                  onClick={() =>
                    setFormData((prev) => ({
                      ...prev,
                      template
                    }))
                  }
                  className={`template-card ${
                    formData.template === template ? 'selected' : ''
                  }`}
                >
                  <h4>
                    {template}
                  </h4>

                  <p>
                    Clean, readable, and ATS-friendly layout.
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="builder-actions">
        <button
          type="button"
          disabled={step === 1}
          onClick={() => setStep((prev) => Math.max(1, prev - 1))}
          className="builder-secondary-btn"
        >
          Back
        </button>

        <div className="builder-actions-right">
          {step < 6 ? (
            <button
              type="button"
              onClick={() => setStep((prev) => prev + 1)}
              className="builder-primary-btn"
            >
              Next
            </button>
          ) : (
            <button
              type="button"
              onClick={generateResume}
              disabled={loading}
              className="builder-primary-btn"
            >
              {loading ? 'Generating...' : 'Generate Improved Resume'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default ResumeBuilderWizard