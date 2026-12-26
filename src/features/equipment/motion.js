// Shared motion for the equipment market (FE-8.1, plan §3.8 / decision UI15): the active
// category pill and the view-toggle thumb slide between positions with the same gentle spring
// as the produce market. The page wraps this content in <MotionConfig reducedMotion="user">,
// so with reduced motion they jump.
export const PILL_SPRING = { type: "spring", stiffness: 500, damping: 35 };
