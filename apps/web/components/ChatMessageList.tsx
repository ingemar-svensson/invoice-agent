'use client';

import { Box, Text, VStack } from '@chakra-ui/react';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface ChatMessageListProps {
  messages: ChatMessage[];
}

export function ChatMessageList({ messages }: ChatMessageListProps) {
  if (messages.length === 0) {
    return (
      <Box px={5} py={10} textAlign="center">
        <Text fontSize="12px" color="#bbb">
          Describe your invoice to get started
        </Text>
      </Box>
    );
  }

  return (
    <VStack gap={3} align="stretch" px={5} py={4}>
      {messages.map((msg, i) => (
        <Box
          key={i}
          alignSelf={msg.role === 'user' ? 'flex-end' : 'flex-start'}
          maxW="85%"
        >
          <Box
            bg={msg.role === 'user' ? '#111' : '#f5f5f5'}
            color={msg.role === 'user' ? 'white' : '#333'}
            px={3}
            py={2}
            borderRadius={
              msg.role === 'user'
                ? '12px 12px 2px 12px'
                : '12px 12px 12px 2px'
            }
            fontSize="13px"
            lineHeight="1.5"
          >
            <Text whiteSpace="pre-wrap">{msg.content}</Text>
          </Box>
        </Box>
      ))}
    </VStack>
  );
}
