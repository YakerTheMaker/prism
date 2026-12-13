'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  applyDarkStyleTemplate,
  DEFAULT_DARK_STYLE_TEMPLATE,
  DARK_STYLE_TEMPLATE_CHANGE_EVENT,
  DARK_STYLE_TEMPLATE_STORAGE_KEY,
  DARK_STYLE_TEMPLATES,
  isDarkStyleTemplate,
  type DarkStyleTemplateId,
} from '@/lib/themes/darkStyleTemplates';

function subscribeToTemplateChanges(onChange: () => void): () => void {
  window.addEventListener('storage', onChange);
  window.addEventListener(DARK_STYLE_TEMPLATE_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(DARK_STYLE_TEMPLATE_CHANGE_EVENT, onChange);
  };
}

function getStoredTemplate(): DarkStyleTemplateId {
  try {
    const stored = localStorage.getItem(DARK_STYLE_TEMPLATE_STORAGE_KEY);
    return isDarkStyleTemplate(stored) ? stored : DEFAULT_DARK_STYLE_TEMPLATE;
  } catch {
    return DEFAULT_DARK_STYLE_TEMPLATE;
  }
}

export function DarkStyleTemplateSelector() {
  const storedTemplate = useSyncExternalStore(
    subscribeToTemplateChanges,
    getStoredTemplate,
    () => DEFAULT_DARK_STYLE_TEMPLATE,
  );
  const [temporaryTemplate, setTemporaryTemplate] = useState<DarkStyleTemplateId | null>(null);
  const [storageWarning, setStorageWarning] = useState(false);
  const selected = temporaryTemplate ?? storedTemplate;

  useEffect(() => {
    applyDarkStyleTemplate(selected);
  }, [selected]);

  function chooseTemplate(id: DarkStyleTemplateId) {
    applyDarkStyleTemplate(id);
    try {
      localStorage.setItem(DARK_STYLE_TEMPLATE_STORAGE_KEY, id);
      setTemporaryTemplate(null);
      setStorageWarning(false);
      window.dispatchEvent(new Event(DARK_STYLE_TEMPLATE_CHANGE_EVENT));
    } catch {
      setTemporaryTemplate(id);
      setStorageWarning(true);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Dark style template</CardTitle>
        <CardDescription>
          Choose a low-glare dark appearance for this browser. It changes dark mode only.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" role="group" aria-label="Dark style template">
          {DARK_STYLE_TEMPLATES.map((template) => (
            <button
              key={template.id}
              type="button"
              onClick={() => chooseTemplate(template.id)}
              aria-pressed={selected === template.id}
              data-dark-template-choice={template.id}
              className={`min-h-[76px] rounded-xl border p-3 text-left transition-colors ${
                selected === template.id
                  ? 'border-primary ring-2 ring-primary/40'
                  : 'border-border hover:border-primary/50'
              }`}
            >
              <span className="mb-2 flex gap-2" aria-hidden="true">
                {template.swatches.map((color) => (
                  <span
                    key={color}
                    className="h-5 w-5 rounded-full border border-white/15"
                    style={{ backgroundColor: color }}
                  />
                ))}
              </span>
              <span className="block font-medium">{template.name}</span>
              <span className="mt-1 block text-sm text-muted-foreground">{template.description}</span>
            </button>
          ))}
        </div>
        {storageWarning && (
          <p role="status" className="text-sm text-warning">
            This browser blocks local storage, so the template will not be remembered after reload.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
