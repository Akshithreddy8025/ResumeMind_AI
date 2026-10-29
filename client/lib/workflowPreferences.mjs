export const DEFAULT_WORKFLOW_PREFERENCES = Object.freeze({
  showAiSuggestions: true,
  includeSkillRoadmap: true,
  resumeTone: 'Professional',
  analysisDepth: 'Detailed'
})

export const RESUME_TONES = Object.freeze([
  'Professional', 'Concise', 'Technical', 'Leadership', 'Student Friendly'
])

export const ANALYSIS_DEPTHS = Object.freeze(['Quick', 'Detailed', 'Expert'])

export function normalizeWorkflowPreferences(value) {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  return {
    showAiSuggestions: typeof source.showAiSuggestions === 'boolean'
      ? source.showAiSuggestions
      : DEFAULT_WORKFLOW_PREFERENCES.showAiSuggestions,
    includeSkillRoadmap: typeof source.includeSkillRoadmap === 'boolean'
      ? source.includeSkillRoadmap
      : DEFAULT_WORKFLOW_PREFERENCES.includeSkillRoadmap,
    resumeTone: RESUME_TONES.includes(source.resumeTone)
      ? source.resumeTone
      : DEFAULT_WORKFLOW_PREFERENCES.resumeTone,
    analysisDepth: ANALYSIS_DEPTHS.includes(source.analysisDepth)
      ? source.analysisDepth
      : DEFAULT_WORKFLOW_PREFERENCES.analysisDepth
  }
}
