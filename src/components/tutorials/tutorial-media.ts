import type { TutorialMedia, TutorialTopic } from './tutorial-catalog'

import actionsVideo from '@/assets/videos/page-tutorials/actions-tutorial.mp4.asset.json'
import actionsPoster from '@/assets/videos/page-tutorials/actions-poster.jpg.asset.json'
import actionsCaptions from '@/assets/videos/page-tutorials/actions-captions.vtt.asset.json'
import dashboardVideo from '@/assets/videos/page-tutorials/dashboard-tutorial.mp4.asset.json'
import dashboardPoster from '@/assets/videos/page-tutorials/dashboard-poster.jpg.asset.json'
import dashboardCaptions from '@/assets/videos/page-tutorials/dashboard-captions.vtt.asset.json'
import familyDocumentsVideo from '@/assets/videos/page-tutorials/family-documents-tutorial.mp4.asset.json'
import familyDocumentsPoster from '@/assets/videos/page-tutorials/family-documents-poster.jpg.asset.json'
import familyDocumentsCaptions from '@/assets/videos/page-tutorials/family-documents-captions.vtt.asset.json'
import familyEstateVideo from '@/assets/videos/page-tutorials/family-estate-tutorial.mp4.asset.json'
import familyEstatePoster from '@/assets/videos/page-tutorials/family-estate-poster.jpg.asset.json'
import familyEstateCaptions from '@/assets/videos/page-tutorials/family-estate-captions.vtt.asset.json'
import givingBudgetVideo from '@/assets/videos/page-tutorials/giving-budget-tutorial.mp4.asset.json'
import givingBudgetPoster from '@/assets/videos/page-tutorials/giving-budget-poster.jpg.asset.json'
import givingBudgetCaptions from '@/assets/videos/page-tutorials/giving-budget-captions.vtt.asset.json'
import governanceVideo from '@/assets/videos/page-tutorials/governance-tutorial.mp4.asset.json'
import governancePoster from '@/assets/videos/page-tutorials/governance-poster.jpg.asset.json'
import governanceCaptions from '@/assets/videos/page-tutorials/governance-captions.vtt.asset.json'
import markusAiVideo from '@/assets/videos/page-tutorials/markus-ai-tutorial.mp4.asset.json'
import markusAiPoster from '@/assets/videos/page-tutorials/markus-ai-poster.jpg.asset.json'
import markusAiCaptions from '@/assets/videos/page-tutorials/markus-ai-captions.vtt.asset.json'
import reportsVideo from '@/assets/videos/page-tutorials/reports-tutorial.mp4.asset.json'
import reportsPoster from '@/assets/videos/page-tutorials/reports-poster.jpg.asset.json'
import reportsCaptions from '@/assets/videos/page-tutorials/reports-captions.vtt.asset.json'
import rulesActivityVideo from '@/assets/videos/page-tutorials/rules-activity-tutorial.mp4.asset.json'
import rulesActivityPoster from '@/assets/videos/page-tutorials/rules-activity-poster.jpg.asset.json'
import rulesActivityCaptions from '@/assets/videos/page-tutorials/rules-activity-captions.vtt.asset.json'
import successionPlanningVideo from '@/assets/videos/page-tutorials/succession-planning-tutorial.mp4.asset.json'
import successionPlanningPoster from '@/assets/videos/page-tutorials/succession-planning-poster.jpg.asset.json'
import successionPlanningCaptions from '@/assets/videos/page-tutorials/succession-planning-captions.vtt.asset.json'
import taxesVideo from '@/assets/videos/page-tutorials/taxes-tutorial.mp4.asset.json'
import taxesPoster from '@/assets/videos/page-tutorials/taxes-poster.jpg.asset.json'
import taxesCaptions from '@/assets/videos/page-tutorials/taxes-captions.vtt.asset.json'
import trustCreationVideo from '@/assets/videos/page-tutorials/trust-creation-tutorial.mp4.asset.json'
import trustCreationPoster from '@/assets/videos/page-tutorials/trust-creation-poster.jpg.asset.json'
import trustCreationCaptions from '@/assets/videos/page-tutorials/trust-creation-captions.vtt.asset.json'

export const tutorialMedia: Record<TutorialTopic, TutorialMedia> = {
  actions: { video: actionsVideo.url, poster: actionsPoster.url, captions: actionsCaptions.url },
  dashboard: { video: dashboardVideo.url, poster: dashboardPoster.url, captions: dashboardCaptions.url },
  'family-documents': { video: familyDocumentsVideo.url, poster: familyDocumentsPoster.url, captions: familyDocumentsCaptions.url },
  'family-estate': { video: familyEstateVideo.url, poster: familyEstatePoster.url, captions: familyEstateCaptions.url },
  'giving-budget': { video: givingBudgetVideo.url, poster: givingBudgetPoster.url, captions: givingBudgetCaptions.url },
  governance: { video: governanceVideo.url, poster: governancePoster.url, captions: governanceCaptions.url },
  'markus-ai': { video: markusAiVideo.url, poster: markusAiPoster.url, captions: markusAiCaptions.url },
  reports: { video: reportsVideo.url, poster: reportsPoster.url, captions: reportsCaptions.url },
  'rules-activity': { video: rulesActivityVideo.url, poster: rulesActivityPoster.url, captions: rulesActivityCaptions.url },
  'succession-planning': { video: successionPlanningVideo.url, poster: successionPlanningPoster.url, captions: successionPlanningCaptions.url },
  taxes: { video: taxesVideo.url, poster: taxesPoster.url, captions: taxesCaptions.url },
  'trust-creation': { video: trustCreationVideo.url, poster: trustCreationPoster.url, captions: trustCreationCaptions.url },
}
