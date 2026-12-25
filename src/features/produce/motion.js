// Shared motion for the produce market (FE-7.5, decision UI6): the active category pill and
// the view-toggle thumb slide between positions with the same gentle spring. The page wraps
// this content in <MotionConfig reducedMotion="user">, so with reduced motion they jump.
export const PILL_SPRING = { type: "spring", stiffness: 500, damping: 35 };
