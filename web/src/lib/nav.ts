/* Set when a gig is opened from the wall. Module state, so it is false after a cold load of a
   shared link — exactly when there is no history entry to go back to. */
let internal = false;

export function markInternalNav() {
  internal = true;
}

export function cameFromWall() {
  return internal;
}
