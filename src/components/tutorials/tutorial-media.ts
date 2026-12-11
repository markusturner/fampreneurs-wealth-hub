import type { TutorialMedia, TutorialTopic } from './tutorial-catalog'

// Filled with completed CDN media only; never show a broken placeholder player.
export const tutorialMedia: Partial<Record<TutorialTopic, TutorialMedia>> = {}
