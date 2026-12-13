// The reasons a person can give for an answer marked «to improve».

/** Why an answer was not good. ! Stored on disk and sent over the network: the names do not change. */
export type FeedbackReason = 'wrong' | 'invented' | 'long' | 'noTools'

/** The reasons, in the order the chips show them. */
export const FEEDBACK_REASONS: FeedbackReason[] = ['wrong', 'invented', 'long', 'noTools']
