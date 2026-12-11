import { describe, expect, test } from 'bun:test'
import { applyTutorialPace } from '../src/lib/tutorial-playback'

const media = () => ({ dataset: {}, playbackRate: 1, defaultPlaybackRate: 1, preservesPitch: false }) as unknown as HTMLVideoElement

describe('relaxed member tutorials', () => {
  test('slows existing speech and visuals to 0.8x without lowering voice pitch', () => {
    const video = media()
    applyTutorialPace(video)
    expect(video.playbackRate).toBe(0.8)
    expect(video.defaultPlaybackRate).toBe(0.8)
    expect(video.preservesPitch).toBe(true)
  })
  test('keeps the extra-slow choice when media loads again', () => {
    const video = media()
    applyTutorialPace(video, 0.65)
    applyTutorialPace(video, Number(video.dataset.tutorialSpeed))
    expect(video.playbackRate).toBe(0.65)
    expect(video.defaultPlaybackRate).toBe(0.65)
    expect(video.preservesPitch).toBe(true)
  })
})
