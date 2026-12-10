/**
 * A card that was just dragged sideways owns its gesture.
 *
 * The deck listens for swipes on `window`, and a finger that pulls the polaroid
 * sideways also emits the touch events the deck reads. A drag that drifts a
 * little vertically would otherwise turn the page at the same time as the card
 * flips. The card stamps this clock when it commits to a drag; the deck ignores
 * a swipe that ends right after that stamp.
 */
let draggedAt = 0

export function notePolaroidDrag() {
  draggedAt = Date.now()
}

export function polaroidDragRecent(withinMs = 350) {
  return Date.now() - draggedAt < withinMs
}
