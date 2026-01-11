import { avatarContract } from "./features/avatar/avatar.contract"
import { chatContract } from "./features/chat/chat.contract"
import { healthContract } from "./features/health/health.contract"
import { messageFeedbackContract } from "./features/message/message-feedback.contract"

export const contract = {
  health: healthContract,
  chat: chatContract,
  avatar: avatarContract,
  messageFeedback: messageFeedbackContract,
}
