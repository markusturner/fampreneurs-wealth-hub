export const TUTORIAL_PLAYBACK_RATE = 0.8

/** Preserve the cloned voice's pitch while slowing both speech and visuals. */
export function applyTutorialPace(video: HTMLVideoElement, rate = TUTORIAL_PLAYBACK_RATE) {
  video.dataset.tutorialSpeed = String(rate)
  video.defaultPlaybackRate = rate
  video.playbackRate = rate
  video.preservesPitch = true
}
