'use client';

import { useEffect, useState, use } from 'react';
import { Box, Text, VStack, HStack, Input, Flex } from '@chakra-ui/react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { api } from '@/lib/api';
import dynamic from 'next/dynamic';

const RichTextEditor = dynamic(
  () => import('@/components/RichTextEditor').then((m) => m.RichTextEditor),
  { ssr: false }
);

export default function TemplateEditorPage({
  params,
}: {
  params: Promise<{ templateId: string }>;
}) {
  const { templateId } = use(params);
  const router = useRouter();
  const [template, setTemplate] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [companyAddress, setCompanyAddress] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#111');
  const [footerText, setFooterText] = useState('');

  useEffect(() => {
    api
      .getTemplate(templateId)
      .then((tpl) => {
        setTemplate(tpl);
        setName(tpl.name || '');
        setCompanyName(tpl.renderModel?.branding?.companyName || '');
        setCompanyAddress(tpl.renderModel?.branding?.companyAddress || '');
        setLogoUrl(tpl.renderModel?.branding?.logoUrl || '');
        setPrimaryColor(tpl.renderModel?.branding?.primaryColor || '#111');
        setFooterText(tpl.renderModel?.branding?.footerText || '');
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [templateId]);

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    try {
      const updated = await api.updateTemplate(templateId, {
        name,
        renderModel: {
          ...template.renderModel,
          branding: {
            ...template.renderModel.branding,
            companyName,
            companyAddress,
            logoUrl: logoUrl || undefined,
            primaryColor,
            footerText,
          },
        },
      });
      setTemplate(updated);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      console.error('Failed to save:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleSetDefault = async () => {
    try {
      await api.updateTemplate(templateId, { isDefault: true });
      setTemplate((prev: any) => ({ ...prev, isDefault: true }));
    } catch (err) {
      console.error('Failed to set default:', err);
    }
  };

  if (loading) {
    return (
      <AppShell>
        <Text fontSize="13px" color="#999">Loading...</Text>
      </AppShell>
    );
  }

  if (!template) {
    return (
      <AppShell>
        <Text fontSize="13px" color="#dc2626">Template not found</Text>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <Flex justifyContent="space-between" alignItems="center" mb={6}>
        <HStack gap={4}>
          <Box
            as="button"
            onClick={() => router.push('/templates')}
            fontSize="12px"
            color="#999"
            cursor="pointer"
            bg="transparent"
            border="none"
            _hover={{ color: '#111' }}
            transition="color 0.15s"
            p={0}
          >
            &larr; Back
          </Box>
          <Text fontSize="18px" fontWeight="600" letterSpacing="-0.02em">
            {name || 'Template'}
          </Text>
          {template.isDefault && (
            <Text fontSize="10px" fontWeight="500" color="#7c3aed" bg="#f3f0ff" px={1.5} py="1px" borderRadius="3px">
              default
            </Text>
          )}
        </HStack>
        <HStack gap={2}>
          {!template.isDefault && (
            <Box
              as="button"
              onClick={handleSetDefault}
              fontSize="12px"
              color="#999"
              bg="transparent"
              border="1px solid #e5e5e5"
              borderRadius="6px"
              px={3}
              py="5px"
              cursor="pointer"
              _hover={{ borderColor: '#ccc', color: '#555' }}
              transition="all 0.15s"
            >
              Set as default
            </Box>
          )}
          <Box
            as="button"
            onClick={handleSave}
            bg="#111"
            color="white"
            px={4}
            py="7px"
            borderRadius="6px"
            fontSize="13px"
            fontWeight="500"
            cursor={saving ? 'wait' : 'pointer'}
            _hover={{ bg: '#333' }}
            transition="background 0.15s"
            border="none"
          >
            {saving ? 'Saving...' : saved ? 'Saved' : 'Save'}
          </Box>
        </HStack>
      </Flex>

      <Flex gap={5}>
        {/* Editor */}
        <Box flex="1" bg="white" borderRadius="10px" border="1px solid #eee" p={5}>
          <VStack gap={5} align="stretch">
            <Field label="Template name">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                fontSize="13px"
                border="1px solid #e5e5e5"
                borderRadius="6px"
                h="34px"
                px={3}
                _focus={{ borderColor: '#7c3aed', boxShadow: '0 0 0 1px rgba(124,58,237,0.15)', outline: 'none' }}
              />
            </Field>

            <Field label="Company name">
              <Input
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                fontSize="13px"
                border="1px solid #e5e5e5"
                borderRadius="6px"
                h="34px"
                px={3}
                _focus={{ borderColor: '#7c3aed', boxShadow: '0 0 0 1px rgba(124,58,237,0.15)', outline: 'none' }}
              />
            </Field>

            <Field label="Company address">
              <Input
                value={companyAddress}
                onChange={(e) => setCompanyAddress(e.target.value)}
                fontSize="13px"
                border="1px solid #e5e5e5"
                borderRadius="6px"
                h="34px"
                px={3}
                _focus={{ borderColor: '#7c3aed', boxShadow: '0 0 0 1px rgba(124,58,237,0.15)', outline: 'none' }}
              />
            </Field>

            <Field label="Logo URL">
              <Input
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://..."
                fontSize="13px"
                border="1px solid #e5e5e5"
                borderRadius="6px"
                h="34px"
                px={3}
                _placeholder={{ color: '#ccc' }}
                _focus={{ borderColor: '#7c3aed', boxShadow: '0 0 0 1px rgba(124,58,237,0.15)', outline: 'none' }}
              />
            </Field>

            <Field label="Accent color">
              <HStack gap={2}>
                <Input
                  type="color"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  w="34px"
                  h="34px"
                  p={0}
                  border="1px solid #e5e5e5"
                  borderRadius="6px"
                  cursor="pointer"
                  overflow="hidden"
                />
                <Input
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  fontSize="13px"
                  border="1px solid #e5e5e5"
                  borderRadius="6px"
                  h="34px"
                  px={3}
                  w="100px"
                  fontFeatureSettings="'tnum'"
                  _focus={{ borderColor: '#7c3aed', boxShadow: '0 0 0 1px rgba(124,58,237,0.15)', outline: 'none' }}
                />
              </HStack>
            </Field>

            <Field label="Footer text">
              <RichTextEditor
                value={footerText}
                onChange={setFooterText}
                placeholder="Enter footer text..."
              />
            </Field>
          </VStack>
        </Box>

        {/* Blocks */}
        <Box w="240px" flexShrink={0}>
          <Text fontSize="11px" fontWeight="500" color="#999" textTransform="uppercase" letterSpacing="0.05em" mb={3}>
            Blocks
          </Text>
          <VStack gap={1} align="stretch">
            {(template.renderModel?.blocks || []).map((block: any) => (
              <Flex
                key={block.id}
                px={3}
                py={2}
                bg="white"
                borderRadius="6px"
                border="1px solid #eee"
                fontSize="12px"
                color="#555"
                alignItems="center"
                gap={2}
              >
                <Box w="3px" h="3px" borderRadius="full" bg="#7c3aed" flexShrink={0} />
                {block.type}
              </Flex>
            ))}
          </VStack>
          <Text fontSize="11px" color="#ccc" mt={3}>
            Block order is fixed.
          </Text>
        </Box>
      </Flex>
    </AppShell>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Box>
      <Text fontSize="11px" fontWeight="500" color="#999" mb={1.5}>
        {label}
      </Text>
      {children}
    </Box>
  );
}
