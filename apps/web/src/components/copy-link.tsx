'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { CheckIcon, LinkIcon } from './icons';

export function CopyLink() {
  const t = useTranslations('fish');
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(location.href.split('#')[0]!);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard access can be denied. The address bar still has the link.
    }
  };
  return (
    <button type="button" onClick={copy} className="button-quiet">
      {copied ? <CheckIcon /> : <LinkIcon />}
      <span aria-live="polite">{t(copied ? 'copied' : 'share')}</span>
    </button>
  );
}
