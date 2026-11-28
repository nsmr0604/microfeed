import {useState} from "react";
import {CheckIcon, CopyIcon, ExternalLinkIcon} from "lucide-react";

import {Button, buttonVariants} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {cn} from "@/lib/utils";

interface Props {
  label: string;
  url: string;
}

export default function AdminCopyableUrl({label, url}: Props) {
  const [copied, setCopied] = useState(false);

  async function copyUrl() {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  return (
    <div aria-label={`${label} のアドレス操作`} className="flex min-w-0" role="group">
      <Input
        aria-label={`${label} のアドレス`}
        className="rounded-r-none font-mono text-xs disabled:text-foreground disabled:opacity-100"
        disabled
        type="url"
        value={url}
      />
      <Button
        aria-label={copied ? `${label} のアドレスをコピーしました` : `${label} のアドレスをコピー`}
        className="-ml-px rounded-none"
        onClick={() => void copyUrl()}
        size="icon"
        title={`${label} のアドレスをコピー`}
        type="button"
        variant="outline"
      >
        {copied ? <CheckIcon aria-hidden="true" /> : <CopyIcon aria-hidden="true" />}
      </Button>
      <a
        aria-label={`${label} を新しいタブで開く`}
        className={cn(
          buttonVariants({size: "icon", variant: "outline"}),
          "-ml-px rounded-l-none",
        )}
        href={url}
        rel="noopener noreferrer"
        target="_blank"
        title={`${label} を新しいタブで開く`}
      >
        <ExternalLinkIcon aria-hidden="true" />
      </a>
    </div>
  );
}
