'use client';

import { Box, Text, VStack, Flex } from '@chakra-ui/react';

const fieldLabels: Record<string, string> = {
  'customer.name': 'Customer name',
  'customer.email': 'Customer email',
  lineItems: 'Line items',
  currency: 'Currency',
  dueDate: 'Due date',
  templateId: 'Template',
  paymentPreference: 'Payment method',
};

interface ReviewPanelProps {
  missing: string[];
  onSend: () => void;
  sending?: boolean;
}

export function ReviewPanel({ missing, onSend, sending }: ReviewPanelProps) {
  const canSend = missing.length === 0;

  return (
    <Box>
      <Text fontSize="11px" fontWeight="500" color="#999" textTransform="uppercase" letterSpacing="0.05em" mb={3}>
        Review
      </Text>

      {missing.length > 0 ? (
        <VStack gap={1.5} align="stretch" mb={4}>
          {missing.map((field) => (
            <Flex key={field} alignItems="center" gap={2}>
              <Box w="4px" h="4px" borderRadius="full" bg="#e5e5e5" flexShrink={0} />
              <Text fontSize="12px" color="#999">
                {fieldLabels[field] || field}
              </Text>
            </Flex>
          ))}
        </VStack>
      ) : (
        <Flex alignItems="center" gap={2} mb={4}>
          <Box w="6px" h="6px" borderRadius="full" bg="#7c3aed" flexShrink={0} />
          <Text fontSize="12px" color="#555">
            Ready to send
          </Text>
        </Flex>
      )}

      <Box
        as="button"
        onClick={canSend && !sending ? onSend : undefined}
        w="100%"
        py="8px"
        borderRadius="6px"
        fontSize="13px"
        fontWeight="500"
        border="none"
        cursor={canSend && !sending ? 'pointer' : 'not-allowed'}
        bg={canSend ? '#111' : '#f0f0f0'}
        color={canSend ? 'white' : '#bbb'}
        transition="background 0.15s"
        _hover={canSend && !sending ? { bg: '#333' } : {}}
      >
        {sending ? 'Sending...' : 'Send Invoice'}
      </Box>
    </Box>
  );
}
