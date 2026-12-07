import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { FontSize, Radius, Spacing } from '@/constants/theme';
import { YOUTUBE_LAYOUT } from '@/features/youtube/constants/youtube.constants';
import { useCommentReplies } from '@/features/youtube/hooks/useVideoComments';
import type { CommentItem } from '@/features/youtube/types/youtube.types';
import { useTheme } from '@/hooks/use-theme';

interface CommentCardProps {
  comment: CommentItem;
  isReply?: boolean;
  onPressChannel?: (channelId: string) => void;
}

const MAX_COLLAPSED_LINES = 4;

export function CommentCard({
  comment,
  isReply = false,
  onPressChannel,
}: CommentCardProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [expandedText, setExpandedText] = useState(false);
  const [showReplies, setShowReplies] = useState(false);

  const repliesQuery = useCommentReplies(
    comment.repliesContinuationToken,
    showReplies
  );

  const replies = useMemo(() => {
    const pages = repliesQuery.data?.pages ?? [];
    const seen = new Set<string>();
    const list: CommentItem[] = [];
    for (const page of pages) {
      for (const item of page.comments) {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          list.push(item);
        }
      }
    }
    return list;
  }, [repliesQuery.data?.pages]);

  const isLongText = comment.content.length > 180;
  const hasReplies =
    !isReply &&
    comment.replyCount > 0 &&
    Boolean(comment.repliesContinuationToken);

  return (
    <View style={isReply ? styles.replyRow : styles.commentRow}>
      <Pressable
        onPress={() => {
          if (comment.authorChannelId && onPressChannel) {
            onPressChannel(comment.authorChannelId);
          }
        }}
        style={isReply ? styles.replyAvatarWrap : styles.avatarWrap}>
        {comment.authorAvatarUrl ? (
          <Image
            source={{ uri: comment.authorAvatarUrl }}
            style={isReply ? styles.replyAvatar : styles.avatar}
            contentFit="cover"
          />
        ) : (
          <View style={isReply ? styles.replyAvatarFallback : styles.avatarFallback}>
            <Ionicons
              name="person"
              size={YOUTUBE_LAYOUT.ICON_SM}
              color={theme.textSecondary}
            />
          </View>
        )}
      </Pressable>

      <View style={styles.body}>
        <View style={styles.metaRow}>
          <Text
            style={
              comment.isCreator ? styles.creatorAuthor : styles.authorName
            }
            numberOfLines={1}>
            {comment.authorName}
          </Text>
          {comment.isAuthorVerified ? (
            <Ionicons
              name="checkmark-circle"
              size={12}
              color={theme.textSecondary}
            />
          ) : null}
          {comment.publishedTime ? (
            <Text style={styles.timeText} numberOfLines={1}>
              {comment.publishedTime}
            </Text>
          ) : null}
        </View>

        <Text
          style={styles.contentText}
          numberOfLines={expandedText ? undefined : MAX_COLLAPSED_LINES}>
          {comment.content}
        </Text>

        {isLongText ? (
          <Pressable
            onPress={() => setExpandedText((prev) => !prev)}
            style={styles.expandButton}>
            <Text style={styles.expandText}>
              {expandedText ? 'Thu gọn' : 'Đọc thêm'}
            </Text>
          </Pressable>
        ) : null}

        {hasReplies ? (
          <View style={styles.footerRow}>
            <Pressable
              onPress={() => setShowReplies((prev) => !prev)}
              style={styles.repliesButton}>
              <Ionicons
                name={showReplies ? 'chevron-up' : 'chevron-down'}
                size={YOUTUBE_LAYOUT.ICON_SM}
                color={theme.accent}
              />
              <Text style={styles.repliesButtonText}>
                {showReplies
                  ? 'Ẩn phản hồi'
                  : `${comment.replyCount} phản hồi`}
              </Text>
            </Pressable>
          </View>
        ) : null}

        {showReplies ? (
          <View style={styles.repliesContainer}>
            {repliesQuery.isLoading ? (
              <ActivityIndicator
                size="small"
                color={theme.accent}
                style={styles.repliesLoader}
              />
            ) : (
              <>
                {replies.map((reply) => (
                  <CommentCard
                    key={reply.id}
                    comment={reply}
                    isReply
                    onPressChannel={onPressChannel}
                  />
                ))}
                {repliesQuery.hasNextPage ? (
                  <Pressable
                    onPress={() => {
                      void repliesQuery.fetchNextPage();
                    }}
                    disabled={repliesQuery.isFetchingNextPage}
                    style={styles.loadMoreRepliesButton}>
                    {repliesQuery.isFetchingNextPage ? (
                      <ActivityIndicator size="small" color={theme.accent} />
                    ) : (
                      <Text style={styles.repliesButtonText}>
                        Xem thêm phản hồi
                      </Text>
                    )}
                  </Pressable>
                ) : null}
              </>
            )}
          </View>
        ) : null}
      </View>
    </View>
  );
}

function createStyles(theme: ReturnType<typeof useTheme>) {
  return StyleSheet.create({
    commentRow: {
      flexDirection: 'row',
      paddingHorizontal: Spacing.three,
      paddingVertical: Spacing.twoHalf,
      gap: Spacing.twoHalf,
      borderBottomWidth: YOUTUBE_LAYOUT.BORDER_WIDTH,
      borderBottomColor: theme.border,
    },
    replyRow: {
      flexDirection: 'row',
      paddingTop: Spacing.two,
      gap: Spacing.two,
    },
    avatarWrap: {
      paddingTop: Spacing.half,
    },
    replyAvatarWrap: {
      paddingTop: Spacing.half,
    },
    avatar: {
      width: 32,
      height: 32,
      borderRadius: Radius.full,
      backgroundColor: theme.backgroundElement,
    },
    avatarFallback: {
      width: 32,
      height: 32,
      borderRadius: Radius.full,
      backgroundColor: theme.backgroundElement,
      alignItems: 'center',
      justifyContent: 'center',
    },
    replyAvatar: {
      width: 24,
      height: 24,
      borderRadius: Radius.full,
      backgroundColor: theme.backgroundElement,
    },
    replyAvatarFallback: {
      width: 24,
      height: 24,
      borderRadius: Radius.full,
      backgroundColor: theme.backgroundElement,
      alignItems: 'center',
      justifyContent: 'center',
    },
    body: {
      flex: 1,
      gap: Spacing.one,
    },
    metaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.one,
      flexWrap: 'wrap',
    },
    authorName: {
      color: theme.textSecondary,
      fontSize: FontSize.xs,
      fontWeight: '600',
    },
    creatorAuthor: {
      color: theme.accentForeground,
      backgroundColor: theme.accent,
      paddingHorizontal: Spacing.one,
      paddingVertical: 1,
      borderRadius: Radius.full,
      fontSize: FontSize.xs,
      fontWeight: '700',
      overflow: 'hidden',
    },
    timeText: {
      color: theme.textSecondary,
      fontSize: FontSize.xs,
    },
    contentText: {
      color: theme.text,
      fontSize: FontSize.sm,
      lineHeight: 20,
    },
    expandButton: {
      alignSelf: 'flex-start',
      paddingVertical: Spacing.half,
    },
    expandText: {
      color: theme.textSecondary,
      fontSize: FontSize.xs,
      fontWeight: '700',
    },
    footerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingTop: Spacing.half,
    },
    repliesButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.one,
      paddingVertical: Spacing.half,
    },
    repliesButtonText: {
      color: theme.accent,
      fontSize: FontSize.xs,
      fontWeight: '700',
    },
    repliesContainer: {
      paddingTop: Spacing.one,
      gap: Spacing.one,
    },
    repliesLoader: {
      alignSelf: 'flex-start',
      paddingVertical: Spacing.two,
    },
    loadMoreRepliesButton: {
      alignSelf: 'flex-start',
      paddingVertical: Spacing.one,
    },
  });
}
