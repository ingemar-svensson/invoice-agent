'use client';

import { useState } from 'react';
import { Flex, Textarea } from '@chakra-ui/react';

interface ChatInputProps {
  onSend: (message: string) => void;
  disabled?: boolean;
}

export function ChatInput({ onSend, disabled }: ChatInputProps) {
  const [value, setValue] = useState('');

  const handleSend = () => {
    const trimmed = value.trim();
    if (!trimmed) return;
    onSend(trimmed);
    setValue('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <Flex
      px={4}
      py={3}
      borderTopWidth="1px"
      borderColor="#eee"
      gap={2}
      alignItems="flex-end"
    >
      <Textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Describe your invoice..."
        disabled={disabled}
        rows={1}
        resize="none"
        fontSize="13px"
        border="1px solid #e5e5e5"
        borderRadius="8px"
        px={3}
        py={2}
        _focus={{
          borderColor: '#7c3aed',
          boxShadow: '0 0 0 1px rgba(124,58,237,0.15)',
          outline: 'none',
        }}
        _placeholder={{ color: '#ccc' }}
        flex="1"
      />
      <Flex
        as="button"
        onClick={handleSend}
        w="32px"
        h="32px"
        borderRadius="8px"
        bg={disabled || !value.trim() ? '#e5e5e5' : '#111'}
        color={disabled || !value.trim() ? '#999' : 'white'}
        alignItems="center"
        justifyContent="center"
        cursor={disabled || !value.trim() ? 'not-allowed' : 'pointer'}
        flexShrink={0}
        transition="background 0.15s"
        _hover={
          disabled || !value.trim() ? {} : { bg: '#333' }
        }
        border="none"
      >
        <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
          <path d="M1.5 1.5L14.5 8L1.5 14.5V9.5L10.5 8L1.5 6.5V1.5Z" />
        </svg>
      </Flex>
    </Flex>
  );
}
