"use client";

import { faChevronDown, faDownload, faFileCsv, faFileExcel } from "@fortawesome/free-solid-svg-icons";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu";

export function ExportMenu({ formId }: { formId: string }) {
  const base = `/forms/${formId}/results/export`;
  const download = (href: string) => {
    window.location.href = href;
  };
  return (
    <Menu>
      <MenuTrigger asChild>
        <Button>
          <Icon icon={faDownload} />
          Export
          <Icon icon={faChevronDown} className="text-[11px] text-muted" />
        </Button>
      </MenuTrigger>
      <MenuContent align="end" className="w-72">
        <MenuItem icon={<Icon icon={faFileCsv} />} onSelect={() => download(base)}>
          <span>
            <span className="block">CSV</span>
            <span className="block text-[12px] text-muted">Google Sheets, Numbers, Excel in English</span>
          </span>
        </MenuItem>
        <MenuItem icon={<Icon icon={faFileExcel} />} onSelect={() => download(`${base}?format=excel`)}>
          <span>
            <span className="block">CSV for Excel</span>
            <span className="block text-[12px] text-muted">Semicolons, for French, German and other locales</span>
          </span>
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}
