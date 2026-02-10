import { Router } from 'express';
import { TemplateModel } from '../db';

const ORG_ID = process.env.ORG_ID_DEFAULT || 'demo-org';

export const templatesRouter = Router();

// GET /templates – list non-deleted templates
templatesRouter.get('/', async (_req, res) => {
  try {
    const templates = await TemplateModel.find({
      orgId: ORG_ID,
      deletedAt: { $exists: false },
    }).sort({ createdAt: -1 });
    res.json(templates);
  } catch (err) {
    res.status(500).json({ error: 'Failed to list templates' });
  }
});

// POST /templates – create template
templatesRouter.post('/', async (req, res) => {
  try {
    const { name, renderModel, lexicalState, locale, isDefault } = req.body;

    if (isDefault) {
      await TemplateModel.updateMany(
        { orgId: ORG_ID },
        { $set: { isDefault: false } }
      );
    }

    const template = await TemplateModel.create({
      orgId: ORG_ID,
      name,
      renderModel,
      lexicalState,
      locale,
      schemaVersion: 1,
      isDefault: isDefault || false,
    });

    res.status(201).json(template);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create template' });
  }
});

// GET /templates/:id
templatesRouter.get('/:id', async (req, res) => {
  try {
    const template = await TemplateModel.findById(req.params.id);
    if (!template) return res.status(404).json({ error: 'Not found' });
    res.json(template);
  } catch (err) {
    res.status(500).json({ error: 'Failed to get template' });
  }
});

// PUT /templates/:id – update template
templatesRouter.put('/:id', async (req, res) => {
  try {
    const { name, renderModel, lexicalState, locale, isDefault } = req.body;

    if (isDefault) {
      await TemplateModel.updateMany(
        { orgId: ORG_ID },
        { $set: { isDefault: false } }
      );
    }

    const template = await TemplateModel.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          ...(name !== undefined && { name }),
          ...(renderModel !== undefined && { renderModel }),
          ...(lexicalState !== undefined && { lexicalState }),
          ...(locale !== undefined && { locale }),
          ...(isDefault !== undefined && { isDefault }),
        },
      },
      { new: true }
    );

    if (!template) return res.status(404).json({ error: 'Not found' });
    res.json(template);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update template' });
  }
});

// DELETE /templates/:id – soft delete
templatesRouter.delete('/:id', async (req, res) => {
  try {
    const template = await TemplateModel.findByIdAndUpdate(
      req.params.id,
      { $set: { deletedAt: new Date().toISOString() } },
      { new: true }
    );
    if (!template) return res.status(404).json({ error: 'Not found' });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete template' });
  }
});
