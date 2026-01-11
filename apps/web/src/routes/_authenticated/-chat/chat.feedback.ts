import type { FeedbackMap } from "@cutsheet/core/features/message/message-feedback.schema"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { client, orpc } from "#lib/api-client"

export function feedbackQueryOptions(chatId: string) {
  return orpc.messageFeedback.getByChat.queryOptions({
    input: { chatId },
  })
}

export function useMessageFeedback(chatId: string) {
  const queryClient = useQueryClient()

  const { data: feedbackMap = {} } = useQuery(feedbackQueryOptions(chatId))

  const setMutation = useMutation({
    mutationFn: (input: {
      chatId: string
      messageId: string
      isPositive: boolean
    }) => client.messageFeedback.set(input),
    onMutate: async ({ messageId, isPositive }) => {
      const queryKey = feedbackQueryOptions(chatId).queryKey
      await queryClient.cancelQueries({ queryKey })
      const previous = queryClient.getQueryData(queryKey)
      queryClient.setQueryData(
        queryKey,
        (old: FeedbackMap | undefined): FeedbackMap => ({
          ...old,
          [messageId]: isPositive,
        })
      )
      return { previous }
    },
    onError: (_err, _vars, context) => {
      if (context?.previous !== undefined) {
        const queryKey = feedbackQueryOptions(chatId).queryKey
        queryClient.setQueryData(queryKey, context.previous)
      }
      toast.error("Failed to save feedback")
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: feedbackQueryOptions(chatId).queryKey,
      })
    },
  })

  const removeMutation = useMutation({
    mutationFn: (input: { chatId: string; messageId: string }) =>
      client.messageFeedback.remove(input),
    onMutate: async ({ messageId }) => {
      const queryKey = feedbackQueryOptions(chatId).queryKey
      await queryClient.cancelQueries({ queryKey })
      const previous = queryClient.getQueryData(queryKey)
      queryClient.setQueryData(
        queryKey,
        (old: FeedbackMap | undefined): FeedbackMap => {
          if (!old) {
            return {}
          }
          const { [messageId]: _, ...rest } = old
          return rest
        }
      )
      return { previous }
    },
    onError: (_err, _vars, context) => {
      if (context?.previous !== undefined) {
        const queryKey = feedbackQueryOptions(chatId).queryKey
        queryClient.setQueryData(queryKey, context.previous)
      }
      toast.error("Failed to save feedback")
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: feedbackQueryOptions(chatId).queryKey,
      })
    },
  })

  const toggleFeedback = (messageId: string, isPositive: boolean) => {
    const current = feedbackMap[messageId]
    if (current === isPositive) {
      removeMutation.mutate({ chatId, messageId })
    } else {
      setMutation.mutate({ chatId, messageId, isPositive })
    }
  }

  return { feedbackMap, toggleFeedback }
}
