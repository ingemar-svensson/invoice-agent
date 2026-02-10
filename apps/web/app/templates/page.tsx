'use client';

import { useEffect, useState } from 'react';
import { Box, Text, VStack, HStack, Flex } from '@chakra-ui/react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { api } from '@/lib/api';

export default function TemplatesPage() {
  const router = useRouter();
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTemplates = () => {
    api
      .getTemplates()
      .then(setTemplates)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  const handleCreate = async () => {
    try {
      const newTemplate = await api.createTemplate({
        name: 'Untitled Template',
        renderModel: {
          branding: {
            companyName: 'Your Company',
            companyAddress: '',
            primaryColor: '#111',
            fontFamily: "'Inter', sans-serif",
            footerText: '',
          },
          blocks: [
            { id: 'header', type: 'header' },
            { id: 'customer', type: 'customer' },
            { id: 'invoiceMeta', type: 'invoiceMeta' },
            { id: 'lineItemsTable', type: 'lineItemsTable' },
            { id: 'totals', type: 'totals' },
            { id: 'payment', type: 'payment' },
            { id: 'footer', type: 'footer' },
          ],
        },
      });
      router.push(`/templates/${newTemplate._id}`);
    } catch (err) {
      console.error('Failed to create template:', err);
    }
  };

  const handleDuplicate = async (template: any) => {
    try {
      await api.createTemplate({
        name: `${template.name} (Copy)`,
        renderModel: template.renderModel,
        locale: template.locale,
      });
      fetchTemplates();
    } catch (err) {
      console.error('Failed to duplicate:', err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this template?')) return;
    try {
      await api.deleteTemplate(id);
      fetchTemplates();
    } catch (err) {
      console.error('Failed to delete:', err);
    }
  };

  return (
    <AppShell>
      <Flex justifyContent="space-between" alignItems="center" mb={8}>
        <Text fontSize="18px" fontWeight="600" letterSpacing="-0.02em">
          Templates
        </Text>
        <Box
          as="button"
          onClick={handleCreate}
          bg="#111"
          color="white"
          px={4}
          py="7px"
          borderRadius="6px"
          fontSize="13px"
          fontWeight="500"
          cursor="pointer"
          _hover={{ bg: '#333' }}
          transition="background 0.15s"
          border="none"
        >
          New Template
        </Box>
      </Flex>

      {loading ? (
        <Text fontSize="13px" color="#999">Loading...</Text>
      ) : templates.length === 0 ? (
        <Box py={16} textAlign="center">
          <Text fontSize="13px" color="#999">No templates yet</Text>
        </Box>
      ) : (
        <VStack gap={0} align="stretch">
          {templates.map((tpl) => (
            <Flex
              key={tpl._id}
              px={4}
              py={3}
              alignItems="center"
              justifyContent="space-between"
              borderRadius="8px"
              _hover={{ bg: 'white' }}
              transition="background 0.1s"
            >
              <HStack gap={3}>
                <Text
                  fontSize="13px"
                  fontWeight="500"
                  cursor="pointer"
                  _hover={{ color: '#7c3aed' }}
                  transition="color 0.15s"
                  onClick={() => router.push(`/templates/${tpl._id}`)}
                >
                  {tpl.name}
                </Text>
                {tpl.isDefault && (
                  <Text fontSize="10px" fontWeight="500" color="#7c3aed" bg="#f3f0ff" px={1.5} py="1px" borderRadius="3px">
                    default
                  </Text>
                )}
              </HStack>
              <HStack gap={1}>
                <ActionBtn label="Edit" onClick={() => router.push(`/templates/${tpl._id}`)} />
                <ActionBtn label="Duplicate" onClick={() => handleDuplicate(tpl)} />
                <ActionBtn label="Delete" onClick={() => handleDelete(tpl._id)} danger />
              </HStack>
            </Flex>
          ))}
        </VStack>
      )}
    </AppShell>
  );
}

function ActionBtn({
  label,
  onClick,
  danger,
}: {
  label: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <Box
      as="button"
      onClick={onClick}
      fontSize="11px"
      color={danger ? '#dc2626' : '#999'}
      bg="transparent"
      border="none"
      cursor="pointer"
      px={2}
      py={1}
      borderRadius="4px"
      _hover={{ bg: danger ? '#fef2f2' : '#f5f5f5', color: danger ? '#dc2626' : '#555' }}
      transition="all 0.15s"
    >
      {label}
    </Box>
  );
}
